/**
 * Canonical Indonesian Audit Action Labels (10-CONTENT-MICROCOPY-GUIDE.md §19).
 */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  StudentRegistered: "Pendaftaran peserta didik diterima",
  StudentVerified: "Status pendaftaran diperbarui",
  StudentPlaced: "Peserta didik ditempatkan ke kelas",
  StudentProfileUpdated: "Profil peserta didik diperbarui",
  AttendanceRecorded: "Presensi sesi belajar dicatat",
  StaffAttendanceCheckedIn: "Presensi tim pelayanan dicatat",
  StaffAttendanceRecordedManually: "Presensi tim pelayanan dicatat pengurus",
  TeacherCreated: "Data pengajar ditambahkan",
  TeacherUpdated: "Data pengajar diperbarui",
  AcademicYearCreated: "Tahun ajaran baru ditambahkan",
  AcademicYearUpdated: "Tahun ajaran diperbarui",
  AcademicYearActivated: "Tahun ajaran aktif diubah",
  AcademicYearArchived: "Tahun ajaran diarsipkan",
  ClassCreated: "Kelas baru ditambahkan",
  ClassUpdated: "Data kelas diperbarui",
  ClassArchived: "Kelas diarsipkan",
  DevelopmentNoteCreated: "Catatan perkembangan disimpan",
  ConsentUpdated: "Persetujuan diperbarui / dicabut",
  MediaUploaded: "Dokumentasi diunggah ke bucket privat",
  MediaPrivacyReviewed: "Tinjauan privasi dokumentasi disimpan",
  MediaArchived: "Dokumentasi diarsipkan",
  PublicationDraftCreated: "Draft konten publikasi dibuat",
  PublicationDraftUpdated: "Draft konten publikasi diperbarui",
  PublicationStatusChanged: "Status konten publikasi diperbarui",
  PublicationPublished: "Publikasi ditayangkan",
  ReportDraftCreated: "Draft laporan pelayanan disusun",
  ReportDraftUpdated: "Draft laporan pelayanan diperbarui",
  ReportDraftArchived: "Draft laporan pelayanan diarsipkan",
  ReportWorkflowTransitioned: "Tahap laporan pelayanan diperbarui",
  ReportApproved: "Laporan pelayanan disetujui resmi",
  UserProvisioned: "Pengguna baru dibuat",
  UserDeactivated: "Pengguna dinonaktifkan",
  UserActivated: "Pengguna diaktifkan kembali",
  UserRolesUpdated: "Peran diperbarui",
  UserPasswordReset: "Kata sandi pengguna disetel ulang",
  CustomRoleCreated: "Peran kustom baru dibuat",
  CustomRoleUpdated: "Peran kustom diperbarui",
  CustomRoleArchived: "Peran kustom diarsipkan",
  PermissionOverrideGranted: "Hak akses khusus diberikan",
  PermissionOverrideRevoked: "Hak akses khusus dicabut",
  PermissionOverrideRemoved: "Izin khusus dihapus",
  UserScopeUpdated: "Lingkup penugasan diperbarui",
  FinanceAccountCreated: "Kas/rekening baru ditambahkan",
  FinanceTransactionRecorded: "Transaksi keuangan dicatat",
  FinanceTransactionVerified: "Transaksi keuangan diverifikasi",
  FinanceTransactionVoided: "Transaksi keuangan dibatalkan",
  FinancePeriodClosed: "Periode keuangan ditutup",
  FinanceShareLinkCreated: "Tautan berbagi keuangan dibuat",
};

export type AuditSortBy = "createdAt" | "action" | "entityType" | "actor";
export type AuditSortDir = "asc" | "desc";

const VALID_SORT_BY = new Set<AuditSortBy>([
  "createdAt",
  "action",
  "entityType",
  "actor",
]);

export function parseAuditSortBy(value?: string | null): AuditSortBy {
  if (value && VALID_SORT_BY.has(value as AuditSortBy)) {
    return value as AuditSortBy;
  }
  return "createdAt";
}

export function parseAuditSortDir(value?: string | null): AuditSortDir {
  return value === "asc" ? "asc" : "desc";
}

export function getAuditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action;
}

const AUDIT_METADATA_LABELS: Record<string, string> = {
  previousStatus: "Status sebelumnya",
  newStatus: "Status baru",
  reason: "Alasan",
  className: "Kelas",
  sessionDate: "Tanggal sesi",
  period: "Periode",
  periodStart: "Awal periode",
  periodEnd: "Akhir periode",
  reportType: "Jenis laporan",
  roleCode: "Peran",
  roleCodes: "Daftar peran",
  permissionCode: "Hak akses",
  permissionCodes: "Daftar hak akses",
  mode: "Mode hak akses",
  active: "Status aktif",
  email: "Email",
  name: "Nama",
  code: "Kode",
  personalDataConsent: "Persetujuan data pribadi",
  photoVideoConsent: "Persetujuan foto & video",
  previousPersonalDataConsent: "Persetujuan data sebelumnya",
  newPersonalDataConsent: "Persetujuan data baru",
  previousPhotoVideoConsent: "Persetujuan foto & video sebelumnya",
  newPhotoVideoConsent: "Persetujuan foto & video baru",
  confidential: "Bersifat rahasia",
  version: "Versi catatan",
  noteCount: "Jumlah catatan",
  workflowLogId: "ID log alur",
  studentId: "ID peserta didik",
  classId: "ID kelas",
  targetUserId: "ID pengguna terkait",
  organizationId: "ID organisasi",
  serviceUnitId: "ID unit layanan",
};

function humanizeMetadataKey(key: string): string {
  if (AUDIT_METADATA_LABELS[key]) {
    return AUDIT_METADATA_LABELS[key];
  }
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim()
    .toLowerCase();
  return spaced ? spaced.charAt(0).toUpperCase() + spaced.slice(1) : key;
}

function formatMetadataValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  if (typeof value === "number") return String(value);
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (Array.isArray(value)) {
    const items = value
      .map((item) => formatMetadataValue(item))
      .filter((item): item is string => item !== null);
    return items.length > 0 ? items.join(", ") : null;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return null;
    return JSON.stringify(value);
  }
  return String(value);
}

export interface AuditMetadataEntry {
  key: string;
  label: string;
  value: string;
}

export function formatAuditMetadataEntries(
  metadata: Record<string, unknown> | null | undefined
): AuditMetadataEntry[] {
  if (!metadata) return [];

  const result: AuditMetadataEntry[] = [];
  for (const [key, rawValue] of Object.entries(metadata)) {
    const formatted = formatMetadataValue(rawValue);
    if (formatted === null) continue;
    result.push({
      key,
      label: humanizeMetadataKey(key),
      value: formatted,
    });
  }
  return result;
}

export interface AuditLogItemDTO {
  id: string;
  organizationId: string | null;
  serviceUnitId: string | null;
  actorId: string | null;
  actorName: string;
  action: string;
  actionLabel: string;
  entityType: string;
  entityId: string;
  description: string;
  metadata: Record<string, unknown>;
  originalTimestamp: string | null;
  syncedAt: string | null;
  createdAt: string;
}

export interface AuditLogFilterParams {
  search?: string;
  action?: string;
  entityType?: string;
  actorId?: string;
  sortBy?: AuditSortBy;
  sortDir?: AuditSortDir;
  page?: number;
  pageSize?: number;
}

export interface AuditLogListResultDTO {
  items: AuditLogItemDTO[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

