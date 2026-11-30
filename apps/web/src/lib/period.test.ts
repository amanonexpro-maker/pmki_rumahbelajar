import { describe, expect, it } from "vitest";
import {
  buildAcademicYearPeriod,
  buildAnnualPeriod,
  buildMonthlyPeriod,
  buildQuarterlyPeriod,
  buildSemesterPeriod,
  formatPeriodRangeID,
  inferPeriodState,
  type PeriodAcademicYearOption,
} from "./period";

const ACADEMIC_YEARS: PeriodAcademicYearOption[] = [
  {
    id: "ay-2026",
    name: "2026/2027",
    startDate: "2026-07-01",
    endDate: "2027-06-30",
    active: true,
  },
];

describe("period utility", () => {
  it("builds monthly period accurately including leap year February", () => {
    expect(buildMonthlyPeriod(2024, 1)).toEqual({
      preset: "MONTHLY",
      label: "Februari 2024",
      startDate: "2024-02-01",
      endDate: "2024-02-29",
    });
    expect(buildMonthlyPeriod(2026, 10)).toEqual({
      preset: "MONTHLY",
      label: "November 2026",
      startDate: "2026-11-01",
      endDate: "2026-11-30",
    });
  });

  it("builds quarterly, semester, academic year, and annual periods with canonical labels", () => {
    expect(buildQuarterlyPeriod(2026, 4)).toEqual({
      preset: "QUARTERLY",
      label: "Triwulan IV 2026",
      startDate: "2026-10-01",
      endDate: "2026-12-31",
    });

    expect(buildSemesterPeriod(ACADEMIC_YEARS[0], "GANJIL")).toEqual({
      preset: "SEMESTER",
      label: "Semester Ganjil TA 2026/2027",
      startDate: "2026-07-01",
      endDate: "2026-12-31",
    });

    expect(buildSemesterPeriod(ACADEMIC_YEARS[0], "GENAP")).toEqual({
      preset: "SEMESTER",
      label: "Semester Genap TA 2026/2027",
      startDate: "2027-01-01",
      endDate: "2027-06-30",
    });

    expect(buildAcademicYearPeriod(ACADEMIC_YEARS[0])).toEqual({
      preset: "ACADEMIC_YEAR",
      label: "TA 2026/2027",
      startDate: "2026-07-01",
      endDate: "2027-06-30",
    });

    expect(buildAnnualPeriod(2026)).toEqual({
      preset: "ANNUAL",
      label: "Tahun 2026",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
    });
  });

  it("infers presets from existing canonical and custom labels", () => {
    expect(inferPeriodState("Triwulan IV 2026", ACADEMIC_YEARS)).toMatchObject({
      preset: "QUARTERLY",
      quarter: 4,
      year: 2026,
    });
    expect(
      inferPeriodState("Semester Ganjil TA 2026/2027", ACADEMIC_YEARS)
    ).toMatchObject({
      preset: "SEMESTER",
      semester: "GANJIL",
      academicYearId: "ay-2026",
    });
    expect(inferPeriodState("Kegiatan Ramadhan 2026", ACADEMIC_YEARS).preset).toBe(
      "CUSTOM"
    );
  });

  it("formats Indonesian date range cleanly", () => {
    expect(formatPeriodRangeID("2026-10-01", "2026-12-31")).toBe(
      "1 Okt 2026 – 31 Des 2026"
    );
    expect(formatPeriodRangeID(null, null)).toBeNull();
  });
});

