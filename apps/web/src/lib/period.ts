export type PeriodPreset =
  | "MONTHLY"
  | "QUARTERLY"
  | "SEMESTER"
  | "ACADEMIC_YEAR"
  | "ANNUAL"
  | "CUSTOM";

export interface PeriodAcademicYearOption {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface PeriodSelection {
  preset: PeriodPreset;
  label: string;
  startDate: string | null;
  endDate: string | null;
}

export const PERIOD_PRESET_LABELS: Record<PeriodPreset, string> = {
  MONTHLY: "Bulanan",
  QUARTERLY: "Triwulan",
  SEMESTER: "Semester (TA)",
  ACADEMIC_YEAR: "Tahun Ajaran",
  ANNUAL: "Tahunan",
  CUSTOM: "Kustom",
};

export const INDONESIAN_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const SHORT_MONTHS_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export const QUARTER_OPTIONS = [
  { value: 1 as const, roman: "I", label: "Triwulan I (Jan–Mar)" },
  { value: 2 as const, roman: "II", label: "Triwulan II (Apr–Jun)" },
  { value: 3 as const, roman: "III", label: "Triwulan III (Jul–Sep)" },
  { value: 4 as const, roman: "IV", label: "Triwulan IV (Okt–Des)" },
] as const;

export const SEMESTER_OPTIONS = [
  { value: "GANJIL" as const, label: "Semester Ganjil" },
  { value: "GENAP" as const, label: "Semester Genap" },
] as const;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function lastDayOfMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

function normalizeAcademicYearLabel(name: string): string {
  const trimmed = name.trim();
  return /^TA\s+/i.test(trimmed) ? trimmed : `TA ${trimmed}`;
}

export function buildMonthlyPeriod(
  year: number,
  monthIndex: number
): PeriodSelection {
  const safeMonth = Math.min(11, Math.max(0, monthIndex));
  const lastDay = lastDayOfMonth(year, safeMonth);
  const mm = pad2(safeMonth + 1);
  return {
    preset: "MONTHLY",
    label: `${INDONESIAN_MONTHS[safeMonth]} ${year}`,
    startDate: `${year}-${mm}-01`,
    endDate: `${year}-${mm}-${pad2(lastDay)}`,
  };
}

export function buildQuarterlyPeriod(
  year: number,
  quarter: 1 | 2 | 3 | 4
): PeriodSelection {
  const startMonth = (quarter - 1) * 3;
  const endMonth = startMonth + 2;
  const lastDay = lastDayOfMonth(year, endMonth);
  const roman = QUARTER_OPTIONS[quarter - 1]?.roman ?? "I";
  return {
    preset: "QUARTERLY",
    label: `Triwulan ${roman} ${year}`,
    startDate: `${year}-${pad2(startMonth + 1)}-01`,
    endDate: `${year}-${pad2(endMonth + 1)}-${pad2(lastDay)}`,
  };
}

export function buildSemesterPeriod(
  academicYear: PeriodAcademicYearOption,
  semester: "GANJIL" | "GENAP"
): PeriodSelection {
  const startYear = Number.parseInt(academicYear.startDate.slice(0, 4), 10);
  const endYear = Number.parseInt(academicYear.endDate.slice(0, 4), 10);
  const taLabel = normalizeAcademicYearLabel(academicYear.name);

  if (semester === "GANJIL") {
    const ganjilEnd =
      Number.isFinite(startYear) && `${startYear}-12-31` <= academicYear.endDate
        ? `${startYear}-12-31`
        : academicYear.endDate;
    return {
      preset: "SEMESTER",
      label: `Semester Ganjil ${taLabel}`,
      startDate: academicYear.startDate,
      endDate: ganjilEnd,
    };
  }

  const genapStart =
    Number.isFinite(endYear) && `${endYear}-01-01` >= academicYear.startDate
      ? `${endYear}-01-01`
      : academicYear.startDate;
  return {
    preset: "SEMESTER",
    label: `Semester Genap ${taLabel}`,
    startDate: genapStart,
    endDate: academicYear.endDate,
  };
}

export function buildAcademicYearPeriod(
  academicYear: PeriodAcademicYearOption
): PeriodSelection {
  return {
    preset: "ACADEMIC_YEAR",
    label: normalizeAcademicYearLabel(academicYear.name),
    startDate: academicYear.startDate,
    endDate: academicYear.endDate,
  };
}

export function buildAnnualPeriod(year: number): PeriodSelection {
  return {
    preset: "ANNUAL",
    label: `Tahun ${year}`,
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
  };
}

export function getActiveAcademicYearOption(
  academicYears: PeriodAcademicYearOption[]
): PeriodAcademicYearOption | null {
  return academicYears.find((y) => y.active) ?? academicYears[0] ?? null;
}

export function getDefaultPeriodForPreset(
  preset: PeriodPreset,
  academicYears: PeriodAcademicYearOption[],
  now: Date = new Date()
): PeriodSelection {
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const quarter = (Math.floor(monthIndex / 3) + 1) as 1 | 2 | 3 | 4;
  const activeAy = getActiveAcademicYearOption(academicYears);

  if (preset === "MONTHLY") {
    return buildMonthlyPeriod(year, monthIndex);
  }
  if (preset === "QUARTERLY") {
    return buildQuarterlyPeriod(year, quarter);
  }
  if (preset === "SEMESTER" && activeAy) {
    const semester: "GANJIL" | "GENAP" = monthIndex >= 6 ? "GANJIL" : "GENAP";
    return buildSemesterPeriod(activeAy, semester);
  }
  if (preset === "ACADEMIC_YEAR" && activeAy) {
    return buildAcademicYearPeriod(activeAy);
  }
  if (preset === "ANNUAL") {
    return buildAnnualPeriod(year);
  }
  return {
    preset: "CUSTOM",
    label: "",
    startDate: null,
    endDate: null,
  };
}

export interface ParsedPeriodState {
  preset: PeriodPreset;
  year: number;
  monthIndex: number;
  quarter: 1 | 2 | 3 | 4;
  semester: "GANJIL" | "GENAP";
  academicYearId: string;
}

export function inferPeriodState(
  label: string,
  academicYears: PeriodAcademicYearOption[],
  now: Date = new Date()
): ParsedPeriodState {
  const activeAy = getActiveAcademicYearOption(academicYears);
  const base: ParsedPeriodState = {
    preset: "CUSTOM",
    year: now.getFullYear(),
    monthIndex: now.getMonth(),
    quarter: (Math.floor(now.getMonth() / 3) + 1) as 1 | 2 | 3 | 4,
    semester: now.getMonth() >= 6 ? "GANJIL" : "GENAP",
    academicYearId: activeAy?.id ?? "",
  };

  const trimmed = label.trim();
  if (!trimmed) return { ...base, preset: "QUARTERLY" };

  const quarterMatch = /^Triwulan\s+(I|II|III|IV)\s+(\d{4})$/i.exec(trimmed);
  if (quarterMatch) {
    const roman = quarterMatch[1].toUpperCase();
    const q = QUARTER_OPTIONS.find((opt) => opt.roman === roman)?.value ?? 1;
    return {
      ...base,
      preset: "QUARTERLY",
      quarter: q,
      year: Number.parseInt(quarterMatch[2], 10),
    };
  }

  const monthMatch = /^([A-Za-z]+)\s+(\d{4})$/.exec(trimmed);
  if (monthMatch) {
    const mIdx = INDONESIAN_MONTHS.findIndex(
      (m) => m.toLowerCase() === monthMatch[1].toLowerCase()
    );
    if (mIdx >= 0) {
      return {
        ...base,
        preset: "MONTHLY",
        monthIndex: mIdx,
        year: Number.parseInt(monthMatch[2], 10),
      };
    }
  }

  const annualMatch = /^Tahun\s+(\d{4})$/i.exec(trimmed);
  if (annualMatch) {
    return {
      ...base,
      preset: "ANNUAL",
      year: Number.parseInt(annualMatch[1], 10),
    };
  }

  const semesterMatch = /^Semester\s+(Ganjil|Genap)\s+(.+)$/i.exec(trimmed);
  if (semesterMatch && academicYears.length > 0) {
    const sem = semesterMatch[1].toUpperCase() as "GANJIL" | "GENAP";
    const taText = semesterMatch[2].trim();
    const matchedAy = academicYears.find(
      (ay) =>
        normalizeAcademicYearLabel(ay.name).toLowerCase() ===
          taText.toLowerCase() ||
        ay.name.trim().toLowerCase() === taText.toLowerCase()
    );
    if (matchedAy) {
      return {
        ...base,
        preset: "SEMESTER",
        semester: sem,
        academicYearId: matchedAy.id,
      };
    }
  }

  const matchedAy = academicYears.find(
    (ay) =>
      normalizeAcademicYearLabel(ay.name).toLowerCase() ===
        trimmed.toLowerCase() ||
      ay.name.trim().toLowerCase() === trimmed.toLowerCase()
  );
  if (matchedAy) {
    return {
      ...base,
      preset: "ACADEMIC_YEAR",
      academicYearId: matchedAy.id,
    };
  }

  return base;
}

export function formatPeriodRangeID(
  startDate: string | null | undefined,
  endDate: string | null | undefined
): string | null {
  if (!startDate || !endDate) return null;
  const formatOne = (iso: string): string | null => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!match) return null;
    const day = Number.parseInt(match[3], 10);
    const monthIdx = Number.parseInt(match[2], 10) - 1;
    const monthName = SHORT_MONTHS_ID[monthIdx];
    if (!monthName) return null;
    return `${day} ${monthName} ${match[1]}`;
  };
  const startLabel = formatOne(startDate);
  const endLabel = formatOne(endDate);
  if (!startLabel || !endLabel) return null;
  return `${startLabel} – ${endLabel}`;
}

