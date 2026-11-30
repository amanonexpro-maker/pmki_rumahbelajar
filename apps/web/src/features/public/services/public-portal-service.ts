import {
  getActiveAcademicYear,
  listClassesForServiceUnit,
  listPublicActiveSchedulesForUnit,
  listPublicActiveSubjectsForUnit,
  listPublicActiveTeachersForUnit,
  type ClassSummaryDTO,
  type ManagedScheduleDTO,
  type SubjectDTO,
} from "@/features/academic";
import { listPublicOptInIdentityProfiles } from "@/features/identity";
import {
  listPublicGalleryMedia,
  MEDIA_CATEGORY_LABELS,
  type MediaAssetDTO,
} from "@/features/media";
import {
  getDefaultPilotServiceUnit,
} from "@/features/organization";
import {
  getPublishedPublicationBySlug,
  listPublishedContent,
  PUBLICATION_CATEGORY_LABELS,
  type PublicationDTO,
} from "@/features/publishing";
import { countPublicStudentsForUnit } from "@/features/students";
import { formatToIndonesianStandard } from "@/utils/date-formatter";
import {
  CANONICAL_AUTHENTIC_ALBUMS,
  CANONICAL_AUTHENTIC_PUBLICATIONS,
  CANONICAL_PUBLIC_COPY,
  PUBLIC_COORDINATOR_CONTACTS,
  PUBLIC_GRADE_TARGETS,
  PUBLIC_PROGRAMS_LIST,
  PUBLIC_SCHEDULE_SLOTS,
  PUBLIC_VOLUNTEER_TEACHERS,
} from "../constants/portal-content";
import type {
  ArticleContent,
  GalleryPhoto,
  PublicActiveClassDTO,
  PublicAgendaItemDTO,
  PublicContent,
  PublicGalleryItemDTO,
  PublicNewsItemDTO,
  PublicPortalDataDTO,
  PublicProgramItemDTO,
  PublicScheduleSlotDTO,
} from "../types/public-types";

function formatIndonesianDate(isoDate: string | null): string {
  if (!isoDate) return "24 Oktober 2026";
  return formatToIndonesianStandard(isoDate, "24 Oktober 2026");
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Defensive sanitizer for public text content (`config.HOURS.window` enforcement).
 * Replaces any legacy drift "17.15" or "17:15" with official "17.00".
 */
export function sanitizePublicTextTimes(text: string | null | undefined): string {
  if (!text) return "";
  return text.replace(/17[.:]15/g, "17.00");
}

/**
 * Pure mapper & defensive filter for Public Gallery items (`04 §19`, `11 §15`, PO Rule #2 & #4).
 * Ensures ONLY items with `privacyReviewed === true && eligibleForPublic === true`
 * and a valid server-resolved signedReadUrl are exposed to the public experience.
 * Always resolves absolute Indonesian dates without relying on ambiguous "Terbaru" labels.
 */
export function filterAndMapPublicGalleryItems(
  rawAssets: MediaAssetDTO[]
): PublicGalleryItemDTO[] {
  return rawAssets
    .filter(
      (asset) =>
        asset.privacyReviewed === true &&
        asset.eligibleForPublic === true &&
        Boolean(asset.signedReadUrl)
    )
    .sort((a, b) => {
      const timeA = new Date(a.capturedDate || a.createdAt || "2026-10-24").getTime();
      const timeB = new Date(b.capturedDate || b.createdAt || "2026-10-24").getTime();
      return timeB - timeA;
    })
    .map((asset) => {
      const generatedSlug = slugify(asset.title);
      const rawDate = asset.capturedDate || asset.createdAt || "2026-10-24";
      const formattedDate = formatToIndonesianStandard(rawDate, "24 Oktober 2026");

      return {
        id: asset.id,
        slug: generatedSlug.length > 3 ? generatedSlug : `galeri-${asset.id}`,
        title: asset.title,
        description:
          asset.description ??
          "Dokumentasi kegiatan belajar bersama di Rumah Belajar Griya Asih Lawang.",
        category: asset.category,
        categoryLabel:
          MEDIA_CATEGORY_LABELS[asset.category] ?? "Kegiatan belajar",
        capturedDate: formattedDate,
        date: formattedDate,
        rawTimestamp: typeof rawDate === "string" ? rawDate : "2026-10-24",
        signedReadUrl: asset.signedReadUrl ?? "/images/gallery/griya_asih_4.jpg",
        signedUrlTtlSeconds: asset.signedUrlTtlSeconds ?? 3600,
        privacyReviewed: true,
        eligibleForPublic: true,
      };
    });
}

/**
 * Pure mapper & defensive filter for Public News/Publications (`04 §22`, `11 §17`, PO Rule #4).
 * Ensures ONLY posts with `status === "PUBLISHED"` are exposed to the public channel.
 */
export function filterAndMapPublicNewsItems(
  rawPosts: PublicationDTO[]
): PublicNewsItemDTO[] {
  return rawPosts
    .filter((post) => post.status === "PUBLISHED")
    .map((post) => ({
      id: post.id,
      title: post.title,
      slug: post.slug,
      category: post.category,
      categoryLabel: PUBLICATION_CATEGORY_LABELS[post.category] ?? "Berita",
      excerpt: sanitizePublicTextTimes(post.excerpt ?? post.content.slice(0, 140) + "..."),
      content: sanitizePublicTextTimes(post.content),
      coverSignedUrl:
        post.coverSignedUrl ?? "/images/gallery/griya_asih_4.jpg",
      publishedAt: post.publishedAt,
      publishedDateFormatted: formatIndonesianDate(post.publishedAt),
      authorLabel: "Tim Pelayanan Griya Asih",
      eventDate: post.eventDate ? formatToIndonesianStandard(post.eventDate) : null,
      eventLocation: post.eventLocation ? sanitizePublicTextTimes(post.eventLocation) : null,
    }));
}

/**
 * Public Dual-Mode Detail Resolver (`11 §17`, FASE 14 Hotfix Lanjutan).
 * Mendeteksi contentType:
 * - 'article': Publikasi warta/berita (Header -> Paragraf -> Share).
 * - 'gallery_album': Dokumentasi album foto (Header Narasi -> Grid Foto Responsif -> Share).
 * Menerapkan SQL WHERE clause consent gate ketat pada level server query untuk semua media asset.
 */
/**
 * Explicit Error for Database Timeout in Public Portal Layer (W2 Hardening).
 * Ensures timeouts are loud, traceable, and cannot silently produce empty feeds.
 */
export class PublicDataTimeoutError extends Error {
  readonly scope: string;
  readonly code = "PUBLIC_DATA_TIMEOUT" as const;

  constructor(scope: string, timeoutMs: number) {
    super(`[PublicDataTimeoutError] Timed out after ${timeoutMs}ms while querying ${scope} from database.`);
    this.name = "PublicDataTimeoutError";
    this.scope = scope;
  }
}

export async function getPublicArticleDetail(
  slug: string
): Promise<PublicContent | null> {
  // 1. Cek apakah cocok dengan Canonical Fallback Albums
  const canonicalAlbum = CANONICAL_AUTHENTIC_ALBUMS.find((a) => a.slug === slug);
  if (canonicalAlbum) {
    return canonicalAlbum;
  }

  // 2. Query database publikasi (dengan defensive timeout untuk keamanan prerender static build)
  try {
    const timeoutMs = process.env.VITEST ? 15000 : 1500;
    const rawPost = await Promise.race([
      getPublishedPublicationBySlug(slug),
      new Promise<null>((_, reject) =>
        setTimeout(
          () => reject(new PublicDataTimeoutError(`publication slug "${slug}"`, timeoutMs)),
          timeoutMs
        )
      ),
    ]).catch((err) => {
      console.warn(`[getPublicArticleDetail] FAIL-LOUD: Database query failed or timed out for slug "${slug}":`, err);
      return null;
    });

    if (rawPost) {
      const isGalleryCategory =
        rawPost.category.toUpperCase() === "GALERI" ||
        rawPost.category.toUpperCase() === "DOKUMENTASI";

      if (isGalleryCategory) {
        let queryFailed = false;
        // Query media assets dengan SQL Consent Gate ketat
        const eligibleMedia = await listPublicGalleryMedia(rawPost.serviceUnitId).catch((err) => {
          queryFailed = true;
          console.warn(`[getPublicArticleDetail] FAIL-LOUD: Gallery media query failed for unit "${rawPost.serviceUnitId}" on album slug "${rawPost.slug}":`, err);
          return [];
        });
        const mappedPhotos: GalleryPhoto[] = eligibleMedia
          .filter((m) => m.privacyReviewed === true && m.eligibleForPublic === true && Boolean(m.signedReadUrl))
          .map((m) => ({
            url: m.signedReadUrl ?? "/images/gallery/griya_asih_4.jpg",
            caption: m.description ?? m.title,
          }));

        // R2 & W-WATCH-3: Bedakan degradasi (throw/timeout) vs kosong-sah (query sukses tapi 0 foto lolos consent)
        let finalPhotos: GalleryPhoto[] = mappedPhotos;
        let isDegraded = false;
        let isEmptyLegitimate = false;

        if (finalPhotos.length === 0) {
          // Rule 3a: If slug matches a canonical album, use THAT canonical album's photos
          const matchedCanonical = CANONICAL_AUTHENTIC_ALBUMS.find((a) => a.slug === rawPost.slug);
          if (matchedCanonical && matchedCanonical.photos.length > 0) {
            finalPhotos = matchedCanonical.photos;
          } else {
            // Rule 3b: Non-canonical album with 0 photos:
            finalPhotos = [];
            if (queryFailed) {
              isDegraded = true;
              console.warn(`[getPublicArticleDetail] FAIL-LOUD: Album "${rawPost.slug}" media query failed/timed out. Rendering degraded empty state.`);
            } else {
              isEmptyLegitimate = true;
              // Kosong sah: TANPA warn degradasi karena query sukses dan media memang belum ada / belum lolos review
            }
          }
        }

        return {
          type: "gallery_album",
          title: rawPost.title,
          slug: rawPost.slug,
          date: formatIndonesianDate(rawPost.publishedAt),
          description: rawPost.excerpt ?? rawPost.content,
          author: "Tim Pelayanan Griya Asih",
          categoryLabel: PUBLICATION_CATEGORY_LABELS[rawPost.category] ?? "Dokumentasi Kegiatan",
          coverImage: rawPost.coverSignedUrl ?? finalPhotos[0]?.url,
          photos: finalPhotos,
          isDegraded,
          isEmptyLegitimate,
        };
      }

      // Tipe 'article'
      const [mapped] = filterAndMapPublicNewsItems([rawPost]);
      if (mapped) {
        const photos: GalleryPhoto[] = (rawPost.attachments ?? [])
          .filter((att) => Boolean(att.signedUrl))
          .map((att) => ({
            url: att.signedUrl as string,
            caption: att.caption?.trim() || mapped.title,
          }));

        return {
          type: "article",
          title: mapped.title,
          slug: mapped.slug,
          date: mapped.publishedDateFormatted,
          publishedDateFormatted: mapped.publishedDateFormatted,
          author: mapped.authorLabel,
          categoryLabel: mapped.categoryLabel,
          excerpt: mapped.excerpt,
          bodyHtml: mapped.content,
          content: mapped.content,
          coverImage: mapped.coverSignedUrl,
          coverSignedUrl: mapped.coverSignedUrl,
          photos,
          eventDate: mapped.eventDate,
          eventLocation: mapped.eventLocation,
        };
      }
    }
  } catch (err) {
    console.error(`[getPublicArticleDetail] DB query error for slug "${slug}":`, err);
  }

  // 3. Graceful fallback ke authentic canonical publication (artikel berita)
  const rawFallback = CANONICAL_AUTHENTIC_PUBLICATIONS.find((p) => p.slug === slug);
  if (rawFallback) {
    const fallbackArticle: ArticleContent = {
      type: "article",
      title: rawFallback.title,
      slug: rawFallback.slug,
      date: rawFallback.publishedDateFormatted,
      publishedDateFormatted: rawFallback.publishedDateFormatted,
      author: rawFallback.authorLabel,
      categoryLabel: rawFallback.categoryLabel,
      excerpt: rawFallback.excerpt,
      bodyHtml: rawFallback.content,
      content: rawFallback.content,
      coverImage: rawFallback.coverSignedUrl,
      coverSignedUrl: rawFallback.coverSignedUrl,
      eventDate: rawFallback.eventDate,
      eventLocation: rawFallback.eventLocation,
    };
    return fallbackArticle;
  }

  // 4. Cek fallback per-media gallery item jika slug cocok
  const fallbackGalleryPhotos: GalleryPhoto[] = [
    ...CANONICAL_AUTHENTIC_ALBUMS[0].photos,
    ...CANONICAL_AUTHENTIC_ALBUMS[1].photos,
  ];
  const matchedPhoto = fallbackGalleryPhotos.find(
    (p) => slugify(p.caption).includes(slug) || slug.includes(slugify(p.caption).slice(0, 15))
  );
  if (matchedPhoto) {
    return {
      type: "gallery_album",
      title: matchedPhoto.caption.slice(0, 60),
      slug,
      date: "2026",
      description: matchedPhoto.caption,
      author: "Tim Pelayanan Griya Asih",
      categoryLabel: "DOKUMENTASI KEGIATAN",
      coverImage: matchedPhoto.url,
      photos: [
        matchedPhoto,
        ...fallbackGalleryPhotos.filter((p) => p.url !== matchedPhoto.url),
      ],
    };
  }

  return null;
}

const CATEGORY_ORDER: Record<"TK" | "SD" | "SMP", number> = {
  TK: 1,
  SD: 2,
  SMP: 3,
};

export function mapPublicActiveClasses(
  rawClasses: ClassSummaryDTO[]
): PublicActiveClassDTO[] {
  return rawClasses
    .filter((c) => c.active)
    .map((c) => {
      const cat = (
        c.category === "TK" || c.category === "SD" || c.category === "SMP"
          ? c.category
          : "SD"
      ) as "TK" | "SD" | "SMP";
      const remainingSeats = Math.max(0, c.capacity - c.enrolledCount);
      const ratio = c.capacity > 0 ? remainingSeats / c.capacity : 0;
      const availabilityStatus: "AVAILABLE" | "LIMITED" | "FULL" =
        remainingSeats <= 0
          ? "FULL"
          : ratio <= 0.25 || remainingSeats <= 3
            ? "LIMITED"
            : "AVAILABLE";
      const availabilityLabel: "Tersedia" | "Hampir penuh" | "Penuh" =
        availabilityStatus === "FULL"
          ? "Penuh"
          : availabilityStatus === "LIMITED"
            ? "Hampir penuh"
            : "Tersedia";

      return {
        id: c.id,
        name: c.name,
        category: cat,
        roomName: c.roomName,
        capacity: c.capacity,
        enrolledCount: c.enrolledCount,
        remainingSeats,
        availabilityStatus,
        availabilityLabel,
        mainTeacherName: c.mainTeacherName,
      };
    })
    .sort((a, b) => {
      const catDiff = CATEGORY_ORDER[a.category] - CATEGORY_ORDER[b.category];
      if (catDiff !== 0) return catDiff;
      return a.name.localeCompare(b.name, "id");
    });
}

export function deriveEducationLevelsLabel(
  activeClasses: PublicActiveClassDTO[]
): string {
  const present = (["TK", "SD", "SMP"] as const).filter((cat) =>
    activeClasses.some((c) => c.category === cat)
  );
  if (present.length === 0) return "TK – SMP";
  if (present.length === 1) return `Jenjang ${present[0]}`;
  return `${present[0]} – ${present[present.length - 1]}`;
}

export function extractUpcomingAgendas(
  newsItems: PublicNewsItemDTO[]
): PublicAgendaItemDTO[] {
  return newsItems
    .filter((item) => item.category === "AGENDA")
    .slice(0, 6)
    .map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      dateLabel: item.eventDate ?? item.publishedDateFormatted,
      location: item.eventLocation,
      excerpt: item.excerpt,
    }));
}

const PROGRAM_TONE_CYCLE: readonly PublicProgramItemDTO["accentTone"][] = [
  "info",
  "learning",
  "success",
  "activity",
];

function matchCanonicalProgram(
  subject: SubjectDTO
): PublicProgramItemDTO | undefined {
  const code = subject.code.toUpperCase();
  const lower = subject.name.toLowerCase();
  if (code.includes("MTK") || lower.includes("matematika")) {
    return PUBLIC_PROGRAMS_LIST.find((p) => p.id.includes("matematika"));
  }
  if (code.includes("ENG") || code.includes("ING") || lower.includes("inggris")) {
    return PUBLIC_PROGRAMS_LIST.find((p) => p.id.includes("inggris"));
  }
  if (code.includes("KAR") || lower.includes("karakter")) {
    return PUBLIC_PROGRAMS_LIST.find((p) => p.id.includes("karakter"));
  }
  if (code.includes("LIT") || code.includes("BAC") || lower.includes("membaca")) {
    return PUBLIC_PROGRAMS_LIST.find((p) => p.id.includes("membaca"));
  }
  return undefined;
}

export function mapPublicSubjectsToPrograms(
  dbSubjects: SubjectDTO[]
): PublicProgramItemDTO[] {
  if (dbSubjects.length === 0) return PUBLIC_PROGRAMS_LIST;

  return dbSubjects.map((subj, idx) => {
    const matched = matchCanonicalProgram(subj);
    return {
      id: matched?.id ?? slugify(`${subj.code}-${subj.name}`),
      number: String(idx + 1).padStart(2, "0"),
      title: subj.name,
      description:
        subj.description?.trim() ||
        matched?.description ||
        "Pendampingan belajar interaktif bersama pengajar relawan Rumah Belajar Griya Asih.",
      highlights: matched?.highlights ?? [],
      targetNote: matched?.targetNote ?? `Kode kurikulum ${subj.code}`,
      accentTone:
        matched?.accentTone ?? PROGRAM_TONE_CYCLE[idx % PROGRAM_TONE_CYCLE.length],
      badgeText: matched?.badgeText,
      storyHighlight: matched?.storyHighlight,
    };
  });
}

export function mapPublicSchedulesToSlots(
  dbSchedules: ManagedScheduleDTO[]
): {
  slots: PublicScheduleSlotDTO[];
  scheduleDay: string;
  scheduleHours: string;
} {
  if (dbSchedules.length === 0) {
    return {
      slots: PUBLIC_SCHEDULE_SLOTS,
      scheduleDay: CANONICAL_PUBLIC_COPY.scheduleDay,
      scheduleHours: CANONICAL_PUBLIC_COPY.scheduleHours,
    };
  }

  const uniqueDays = Array.from(new Set(dbSchedules.map((s) => s.dayOfWeek)));
  const scheduleDay =
    uniqueDays.length === 1
      ? `Setiap hari ${uniqueDays[0]}`
      : uniqueDays.join(" & ");

  const sortedStarts = dbSchedules.map((s) => s.startTime).sort();
  const sortedEnds = dbSchedules.map((s) => s.endTime).sort();
  const earliest = sortedStarts[0]?.replace(":", ".") ?? "15.00";
  const latest = sortedEnds[sortedEnds.length - 1]?.replace(":", ".") ?? "17.00";
  const scheduleHours = `${earliest} – ${latest} WIB`;

  const slots: PublicScheduleSlotDTO[] = dbSchedules.map((s, idx) => ({
    time: `${s.dayOfWeek}, ${s.startTime.replace(":", ".")} – ${s.endTime.replace(":", ".")} WIB`,
    activity: `${s.subjectName} — ${s.className}`,
    description: `Didampingi ${s.teacherName}${s.location ? ` • ${s.location}` : ""}`,
    tag: `Jenjang ${s.classCategory}`,
    accentTone: (
      ["primary", "info", "learning", "activity", "success"] as const
    )[idx % 5],
  }));

  return { slots, scheduleDay, scheduleHours };
}

/**
 * Cross-Domain Public Portal Application Service (`11 §20–21`).
 * Fetches public data strictly through `organization`, `academic`, `students`,
 * `identity`, `media`, and `publishing` Public APIs.
 */
export async function getPublicPortalData(): Promise<PublicPortalDataDTO> {
  let rawGallery: MediaAssetDTO[] = [];
  let rawPublications: PublicationDTO[] = [];
  let galleryQueryFailed = false;
  let publicationsQueryFailed = false;
  let resolvedServiceUnitId: string | undefined;
  const resolvedServiceUnitName = "Rumah Belajar Griya Asih Lawang";
  const resolvedOrganizationName = "PMKI Mupel Jawa Timur";

  const timeoutMs = process.env.VITEST ? 15000 : 2500;
  const withTimeout = <T,>(promise: Promise<T>, scope: string): Promise<T> =>
    Promise.race([
      promise,
      new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new PublicDataTimeoutError(scope, timeoutMs)),
          timeoutMs
        )
      ),
    ]);

  try {
    const pilotScope = await withTimeout(
      getDefaultPilotServiceUnit(),
      "pilot service unit"
    ).catch((err) => {
      console.warn(
        "[getPublicPortalData] FAIL-LOUD: Pilot service unit query timed out or failed:",
        err
      );
      return null;
    });

    if (pilotScope) {
      resolvedServiceUnitId = pilotScope.serviceUnitId;
    }

    const [galleryRes, pubRes] = await Promise.allSettled([
      withTimeout(listPublicGalleryMedia(resolvedServiceUnitId), "gallery media"),
      withTimeout(
        listPublishedContent(resolvedServiceUnitId),
        "published content"
      ),
    ]);

    if (galleryRes.status === "fulfilled") {
      rawGallery = galleryRes.value;
    } else {
      galleryQueryFailed = true;
      console.warn(
        "[getPublicPortalData] FAIL-LOUD: Gallery query failed/timed out, activating defined canonical fallback:",
        galleryRes.reason
      );
    }

    if (pubRes.status === "fulfilled") {
      rawPublications = pubRes.value;
    } else {
      publicationsQueryFailed = true;
      console.warn(
        "[getPublicPortalData] FAIL-LOUD: Publications query failed/timed out, activating defined canonical fallback:",
        pubRes.reason
      );
    }
  } catch (err) {
    galleryQueryFailed = true;
    publicationsQueryFailed = true;
    console.error(
      "[getPublicPortalData] FAIL-LOUD: Transient database failure encountered:",
      err
    );
  }

  const mappedGallery = filterAndMapPublicGalleryItems(rawGallery);
  const galleryItems =
    mappedGallery.length > 0
      ? mappedGallery
      : galleryQueryFailed
        ? CANONICAL_AUTHENTIC_ALBUMS.map((album, idx) => ({
            id: `canonical-album-${idx + 1}`,
            slug: album.slug,
            title: album.title,
            description: album.description,
            category: "KEGIATAN" as const,
            categoryLabel: "Kegiatan belajar",
            capturedDate: formatToIndonesianStandard(album.date, "24 Oktober 2026"),
            date: formatToIndonesianStandard(album.date, "24 Oktober 2026"),
            rawTimestamp: album.date,
            signedReadUrl: album.photos[0]?.url ?? "/images/gallery/griya_asih_4.jpg",
            signedUrlTtlSeconds: 3600,
            privacyReviewed: true as const,
            eligibleForPublic: true as const,
          }))
        : [];

  const mappedNews = filterAndMapPublicNewsItems(rawPublications);
  const newsItems =
    mappedNews.length > 0
      ? mappedNews
      : publicationsQueryFailed
        ? CANONICAL_AUTHENTIC_PUBLICATIONS.filter(
            (post) => post.slug !== "sosialisasi-persiapan-ebta-sd-kelas-6"
          )
        : [];

  const [
    publicProfilesRes,
    dbActiveTeachersRes,
    activeYearRes,
    studentCountsRes,
    dbActiveSubjectsRes,
  ] = await Promise.allSettled([
    withTimeout(listPublicOptInIdentityProfiles(), "public identity profiles"),
    resolvedServiceUnitId
      ? withTimeout(
          listPublicActiveTeachersForUnit(resolvedServiceUnitId),
          "public active teachers"
        )
      : Promise.resolve([]),
    resolvedServiceUnitId
      ? withTimeout(
          getActiveAcademicYear(resolvedServiceUnitId),
          "active academic year"
        )
      : Promise.resolve(null),
    resolvedServiceUnitId
      ? withTimeout(
          countPublicStudentsForUnit(resolvedServiceUnitId),
          "public student counts"
        )
      : Promise.resolve(null),
    resolvedServiceUnitId
      ? withTimeout(
          listPublicActiveSubjectsForUnit(resolvedServiceUnitId),
          "public active subjects"
        )
      : Promise.resolve([]),
  ]);

  const publicProfiles =
    publicProfilesRes.status === "fulfilled" ? publicProfilesRes.value : [];
  const dbActiveTeachers =
    dbActiveTeachersRes.status === "fulfilled" ? dbActiveTeachersRes.value : [];
  const teachersQueryFailed = dbActiveTeachersRes.status === "rejected";
  const activeAcademicYear =
    activeYearRes.status === "fulfilled" ? activeYearRes.value : null;
  const studentCounts =
    studentCountsRes.status === "fulfilled" ? studentCountsRes.value : null;
  const dbActiveSubjects =
    dbActiveSubjectsRes.status === "fulfilled" ? dbActiveSubjectsRes.value : [];

  const [rawActiveClasses, dbActiveSchedules] = resolvedServiceUnitId
    ? await Promise.all([
        withTimeout(
          listClassesForServiceUnit(
            resolvedServiceUnitId,
            activeAcademicYear?.id
          ),
          "public active classes"
        ).catch(() => []),
        withTimeout(
          listPublicActiveSchedulesForUnit(
            resolvedServiceUnitId,
            activeAcademicYear?.id
          ),
          "public active schedules"
        ).catch(() => []),
      ])
    : [[], []];

  const livePrograms = mapPublicSubjectsToPrograms(dbActiveSubjects);
  const liveScheduleSummary = mapPublicSchedulesToSlots(dbActiveSchedules);

  const activeClasses = mapPublicActiveClasses(rawActiveClasses);
  const totalRemainingSeats = activeClasses.reduce(
    (sum, c) => sum + c.remainingSeats,
    0
  );

  const profileById = new Map(publicProfiles.map((p) => [p.id, p]));
  const profileByName = new Map(
    publicProfiles.map((p) => [p.name.trim().toLowerCase(), p])
  );
  const matchedProfileIds = new Set<string>();

  const baseTeachers =
    dbActiveTeachers.length > 0
      ? dbActiveTeachers.map((t) => {
          const matched =
            (t.userId ? profileById.get(t.userId) : undefined) ??
            profileByName.get(t.name.trim().toLowerCase());
          if (matched) matchedProfileIds.add(matched.id);

          return {
            name: t.name,
            originInstitution:
              t.originSchool ??
              matched?.affiliation ??
              resolvedServiceUnitName,
            focusRole:
              matched?.expertise ??
              (t.isCoordinator ? "Koordinator Pengajar" : "Pengajar Relawan"),
            isCoordinator: t.isCoordinator,
            avatarUrl: matched?.avatarUrl ?? null,
            publicBio: matched?.publicBio ?? null,
          };
        })
      : teachersQueryFailed
        ? PUBLIC_VOLUNTEER_TEACHERS.map((teacher) => {
            const matched = profileByName.get(teacher.name.trim().toLowerCase());
            if (!matched) return teacher;
            matchedProfileIds.add(matched.id);
            return {
              ...teacher,
              avatarUrl: matched.avatarUrl ?? teacher.avatarUrl,
              publicBio: matched.publicBio ?? teacher.publicBio,
              originInstitution: matched.affiliation ?? teacher.originInstitution,
              focusRole: matched.expertise ?? teacher.focusRole,
            };
          })
        : [];

  const dynamicOptInMembers = publicProfiles
    .filter((p) => !matchedProfileIds.has(p.id))
    .map((p) => ({
      name: p.name,
      originInstitution: p.affiliation ?? resolvedServiceUnitName,
      focusRole: p.expertise ?? "Tim Pelayanan",
      avatarUrl: p.avatarUrl,
      publicBio: p.publicBio,
    }));

  const volunteerTeachers = [...baseTeachers, ...dynamicOptInMembers];
  const liveStudentCount = studentCounts
    ? studentCounts.totalEnrolledOrVerifiedCount
    : null;
  const educationLevelsValue = deriveEducationLevelsLabel(activeClasses);
  const upcomingAgendas = extractUpcomingAgendas(newsItems);

  return {
    serviceUnitName: resolvedServiceUnitName,
    organizationName: resolvedOrganizationName,
    activeAcademicYearName: activeAcademicYear?.name ?? null,
    locationFull: CANONICAL_PUBLIC_COPY.locationFull,
    subDistrictsLabel: CANONICAL_PUBLIC_COPY.subDistrictsLabel,
    scheduleDay: liveScheduleSummary.scheduleDay,
    scheduleHours: liveScheduleSummary.scheduleHours,
    heroHeadline: CANONICAL_PUBLIC_COPY.heroHeadline,
    heroSubheadline: CANONICAL_PUBLIC_COPY.heroSubheadline,
    missionHeadline: CANONICAL_PUBLIC_COPY.missionHeadline,
    ctaHeadline: CANONICAL_PUBLIC_COPY.ctaHeadline,
    sloganEnglish: CANONICAL_PUBLIC_COPY.sloganEnglish,
    sloganIndonesian: CANONICAL_PUBLIC_COPY.sloganIndonesian,
    philosophyQuote: CANONICAL_PUBLIC_COPY.philosophyQuote,
    metrics: {
      registeredStudentsValue:
        liveStudentCount !== null ? String(liveStudentCount) : "—",
      registeredStudentsLabel: "Peserta didik aktif",
      volunteerTeachersValue: String(volunteerTeachers.length),
      volunteerTeachersLabel: "Pengajar relawan",
      educationLevelsValue,
      educationLevelsLabel: "Jenjang belajar",
      activeClassesCount: activeClasses.length,
      totalRemainingSeats,
    },
    activeClasses,
    upcomingAgendas,
    programs: livePrograms,
    gradeTargets: PUBLIC_GRADE_TARGETS,
    scheduleSlots: liveScheduleSummary.slots,
    volunteerTeachers,
    coordinators: PUBLIC_COORDINATOR_CONTACTS,
    galleryItems,
    newsItems,
  };
}

export {
  deduplicateFeedItems,
  deduplicateHomeFeed,
  getImageFingerprint,
  type DeduplicatedHomeFeedResult,
  type DeduplicatedSecondaryFeedItem,
} from "../utils/feed-deduplicator";
