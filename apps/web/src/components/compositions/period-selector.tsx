"use client";

import * as React from "react";
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui";
import {
  buildAcademicYearPeriod,
  buildAnnualPeriod,
  buildMonthlyPeriod,
  buildQuarterlyPeriod,
  buildSemesterPeriod,
  formatPeriodRangeID,
  getDefaultPeriodForPreset,
  INDONESIAN_MONTHS,
  inferPeriodState,
  PERIOD_PRESET_LABELS,
  QUARTER_OPTIONS,
  SEMESTER_OPTIONS,
  type ParsedPeriodState,
  type PeriodAcademicYearOption,
  type PeriodPreset,
  type PeriodSelection,
} from "@/lib/period";

export interface PeriodSelectorProps {
  idPrefix?: string;
  label?: string;
  value: {
    label: string;
    startDate: string | null;
    endDate: string | null;
  };
  academicYears?: PeriodAcademicYearOption[];
  onChange: (next: PeriodSelection) => void;
  disabled?: boolean;
  error?: string;
}

const SELECT_CONTENT_CLASS =
  "min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)]";

function buildYearOptions(centerYear: number): number[] {
  const base = Math.max(2023, centerYear - 2);
  return Array.from({ length: 6 }, (_, idx) => base + idx);
}

function YearSelect({
  year,
  yearOptions,
  disabled,
  prefix = "",
  onYearChange,
}: {
  year: number;
  yearOptions: number[];
  disabled: boolean;
  prefix?: string;
  onYearChange: (year: number) => void;
}) {
  return (
    <Select
      value={String(year)}
      onValueChange={(v) => onYearChange(Number(v))}
      disabled={disabled}
    >
      <SelectTrigger aria-label="Pilih tahun">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className={SELECT_CONTENT_CLASS}>
        {yearOptions.map((y) => (
          <SelectItem key={y} value={String(y)}>
            {prefix}
            {y}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function PeriodPresetControls({
  idPrefix,
  state,
  value,
  academicYears,
  yearOptions,
  disabled,
  onMonthChange,
  onQuarterChange,
  onYearChange,
  onSemesterChange,
  onAcademicYearChange,
  onCustomChange,
}: {
  idPrefix: string;
  state: ParsedPeriodState;
  value: { label: string; startDate: string | null; endDate: string | null };
  academicYears: PeriodAcademicYearOption[];
  yearOptions: number[];
  disabled: boolean;
  onMonthChange: (monthIndex: number) => void;
  onQuarterChange: (quarter: 1 | 2 | 3 | 4) => void;
  onYearChange: (year: number) => void;
  onSemesterChange: (semester: "GANJIL" | "GENAP") => void;
  onAcademicYearChange: (academicYearId: string) => void;
  onCustomChange: (next: PeriodSelection) => void;
}) {
  if (state.preset === "MONTHLY") {
    return (
      <>
        <Select
          value={String(state.monthIndex)}
          onValueChange={(v) => onMonthChange(Number(v))}
          disabled={disabled}
        >
          <SelectTrigger aria-label="Pilih bulan">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SELECT_CONTENT_CLASS}>
            {INDONESIAN_MONTHS.map((month, idx) => (
              <SelectItem key={month} value={String(idx)}>
                {month}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <YearSelect
          year={state.year}
          yearOptions={yearOptions}
          disabled={disabled}
          onYearChange={onYearChange}
        />
      </>
    );
  }

  if (state.preset === "QUARTERLY") {
    return (
      <>
        <Select
          value={String(state.quarter)}
          onValueChange={(v) => onQuarterChange(Number(v) as 1 | 2 | 3 | 4)}
          disabled={disabled}
        >
          <SelectTrigger aria-label="Pilih triwulan">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SELECT_CONTENT_CLASS}>
            {QUARTER_OPTIONS.map((q) => (
              <SelectItem key={q.value} value={String(q.value)}>
                {q.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <YearSelect
          year={state.year}
          yearOptions={yearOptions}
          disabled={disabled}
          onYearChange={onYearChange}
        />
      </>
    );
  }

  if (state.preset === "SEMESTER" && academicYears.length > 0) {
    return (
      <>
        <Select
          value={state.semester}
          onValueChange={(v) => onSemesterChange(v as "GANJIL" | "GENAP")}
          disabled={disabled}
        >
          <SelectTrigger aria-label="Pilih semester">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SELECT_CONTENT_CLASS}>
            {SEMESTER_OPTIONS.map((s) => (
              <SelectItem key={s.value} value={s.value}>
                {s.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={state.academicYearId}
          onValueChange={onAcademicYearChange}
          disabled={disabled}
        >
          <SelectTrigger aria-label="Pilih tahun ajaran">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SELECT_CONTENT_CLASS}>
            {academicYears.map((ay) => (
              <SelectItem key={ay.id} value={ay.id}>
                {ay.name}
                {ay.active ? " (Aktif)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </>
    );
  }

  if (state.preset === "ACADEMIC_YEAR" && academicYears.length > 0) {
    return (
      <div className="sm:col-span-2">
        <Select
          value={state.academicYearId}
          onValueChange={onAcademicYearChange}
          disabled={disabled}
        >
          <SelectTrigger aria-label="Pilih tahun ajaran">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SELECT_CONTENT_CLASS}>
            {academicYears.map((ay) => (
              <SelectItem key={ay.id} value={ay.id}>
                {ay.name}
                {ay.active ? " (Aktif)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (state.preset === "ANNUAL") {
    return (
      <div className="sm:col-span-2">
        <YearSelect
          year={state.year}
          yearOptions={yearOptions}
          disabled={disabled}
          prefix="Tahun "
          onYearChange={onYearChange}
        />
      </div>
    );
  }

  return (
    <div className="sm:col-span-2">
      <Input
        id={`${idPrefix}-custom-label`}
        placeholder="Contoh: Kegiatan Ramadhan 2026"
        value={value.label}
        disabled={disabled}
        onChange={(e) =>
          onCustomChange({
            preset: "CUSTOM",
            label: e.target.value,
            startDate: value.startDate,
            endDate: value.endDate,
          })
        }
      />
    </div>
  );
}

export function PeriodSelector({
  idPrefix = "period",
  label = "Periode *",
  value,
  academicYears = [],
  onChange,
  disabled = false,
  error,
}: PeriodSelectorProps) {
  const [state, setState] = React.useState(() =>
    inferPeriodState(value.label, academicYears)
  );

  const hasAcademicYears = academicYears.length > 0;
  const availablePresets: PeriodPreset[] = hasAcademicYears
    ? ["MONTHLY", "QUARTERLY", "SEMESTER", "ACADEMIC_YEAR", "ANNUAL", "CUSTOM"]
    : ["MONTHLY", "QUARTERLY", "ANNUAL", "CUSTOM"];

  const yearOptions = React.useMemo(
    () => buildYearOptions(state.year),
    [state.year]
  );

  const rangePreview = formatPeriodRangeID(value.startDate, value.endDate);

  function handlePresetChange(nextPreset: PeriodPreset) {
    const next = getDefaultPeriodForPreset(nextPreset, academicYears);
    const parsed = inferPeriodState(next.label, academicYears);
    setState({ ...parsed, preset: nextPreset });
    onChange(next);
  }

  function handleMonthChange(nextMonth: number) {
    setState((prev) => ({ ...prev, monthIndex: nextMonth }));
    onChange(buildMonthlyPeriod(state.year, nextMonth));
  }

  function handleQuarterChange(nextQuarter: 1 | 2 | 3 | 4) {
    setState((prev) => ({ ...prev, quarter: nextQuarter }));
    onChange(buildQuarterlyPeriod(state.year, nextQuarter));
  }

  function handleYearChange(nextYear: number) {
    setState((prev) => ({ ...prev, year: nextYear }));
    if (state.preset === "MONTHLY") {
      onChange(buildMonthlyPeriod(nextYear, state.monthIndex));
    } else if (state.preset === "QUARTERLY") {
      onChange(buildQuarterlyPeriod(nextYear, state.quarter));
    } else if (state.preset === "ANNUAL") {
      onChange(buildAnnualPeriod(nextYear));
    }
  }

  function handleSemesterChange(nextSemester: "GANJIL" | "GENAP") {
    setState((prev) => ({ ...prev, semester: nextSemester }));
    const ay =
      academicYears.find((y) => y.id === state.academicYearId) ??
      academicYears[0];
    if (ay) onChange(buildSemesterPeriod(ay, nextSemester));
  }

  function handleAcademicYearChange(nextAcademicYearId: string) {
    setState((prev) => ({ ...prev, academicYearId: nextAcademicYearId }));
    const ay = academicYears.find((y) => y.id === nextAcademicYearId);
    if (!ay) return;
    if (state.preset === "SEMESTER") {
      onChange(buildSemesterPeriod(ay, state.semester));
    } else if (state.preset === "ACADEMIC_YEAR") {
      onChange(buildAcademicYearPeriod(ay));
    }
  }

  return (
    <div className="space-y-2">
      <label
        htmlFor={`${idPrefix}-preset`}
        className="block text-xs font-medium text-foreground"
      >
        {label}
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <Select
          value={state.preset}
          onValueChange={(v) => handlePresetChange(v as PeriodPreset)}
          disabled={disabled}
        >
          <SelectTrigger id={`${idPrefix}-preset`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className={SELECT_CONTENT_CLASS}>
            {availablePresets.map((preset) => (
              <SelectItem key={preset} value={preset}>
                {PERIOD_PRESET_LABELS[preset]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <PeriodPresetControls
          idPrefix={idPrefix}
          state={state}
          value={value}
          academicYears={academicYears}
          yearOptions={yearOptions}
          disabled={disabled}
          onMonthChange={handleMonthChange}
          onQuarterChange={handleQuarterChange}
          onYearChange={handleYearChange}
          onSemesterChange={handleSemesterChange}
          onAcademicYearChange={handleAcademicYearChange}
          onCustomChange={onChange}
        />
      </div>

      {state.preset === "CUSTOM" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1">
            <label
              htmlFor={`${idPrefix}-start`}
              className="block text-[11px] text-muted-foreground"
            >
              Tanggal mulai (opsional)
            </label>
            <Input
              id={`${idPrefix}-start`}
              type="date"
              value={value.startDate ?? ""}
              disabled={disabled}
              onChange={(e) =>
                onChange({
                  preset: "CUSTOM",
                  label: value.label,
                  startDate: e.target.value || null,
                  endDate: value.endDate,
                })
              }
            />
          </div>
          <div className="space-y-1">
            <label
              htmlFor={`${idPrefix}-end`}
              className="block text-[11px] text-muted-foreground"
            >
              Tanggal selesai (opsional)
            </label>
            <Input
              id={`${idPrefix}-end`}
              type="date"
              value={value.endDate ?? ""}
              disabled={disabled}
              onChange={(e) =>
                onChange({
                  preset: "CUSTOM",
                  label: value.label,
                  startDate: value.startDate,
                  endDate: e.target.value || null,
                })
              }
            />
          </div>
        </div>
      )}

      {value.label && (
        <p className="text-[11px] text-muted-foreground">
          Label baku:{" "}
          <span className="font-medium text-foreground">{value.label}</span>
          {rangePreview ? ` (${rangePreview})` : ""}
        </p>
      )}

      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}
