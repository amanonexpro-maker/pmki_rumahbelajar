"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";
import {
  PeriodSelector,
  VoiceDictationButton,
  VoiceDictationStatus,
} from "@/components/compositions";
import { FormBottomSheet } from "@/components/patterns";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import {
  appendDictationText,
  useVoiceDictation,
} from "@/hooks/use-voice-dictation";
import { PRIVACY_MESSAGES } from "@/lib/messages";
import {
  getDefaultPeriodForPreset,
  type PeriodAcademicYearOption,
  type PeriodPreset,
  type PeriodSelection,
} from "@/lib/period";
import { getGovernanceMetricsForPeriodAction } from "../actions/governance-actions";
import {
  REPORT_TYPE_LABELS,
  type ReportAggregateMetricsDTO,
  type ReportDTO,
  type ReportTypeCode,
} from "../types/governance-types";
import {
  createReportFormSchema,
  REPORT_TYPE_VALUES,
  type CreateReportFormValues,
} from "../validators/governance-validator";

export interface GovernanceCreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingReport?: ReportDTO | null;
  metrics: ReportAggregateMetricsDTO;
  academicYears?: PeriodAcademicYearOption[];
  onSubmit: (values: CreateReportFormValues) => Promise<boolean>;
  pending: boolean;
}

function getSmartPresetForReportType(
  reportType: ReportTypeCode,
  hasAcademicYears: boolean
): PeriodPreset {
  if (reportType === "ATTENDANCE") return "MONTHLY";
  if (reportType === "STUDENT_DEVELOPMENT" && hasAcademicYears) {
    return "SEMESTER";
  }
  return "QUARTERLY";
}

function getInitialValues(
  editingReport: ReportDTO | null | undefined,
  academicYears: PeriodAcademicYearOption[]
): CreateReportFormValues {
  if (editingReport) {
    return {
      title: editingReport.title,
      reportType: editingReport.reportType,
      period: editingReport.period,
      periodStart: editingReport.periodStart,
      periodEnd: editingReport.periodEnd,
      summary: editingReport.summary,
    };
  }
  const initialPeriod = getDefaultPeriodForPreset("QUARTERLY", academicYears);
  return {
    title: "",
    reportType: "ACTIVITY",
    period: initialPeriod.label,
    periodStart: initialPeriod.startDate,
    periodEnd: initialPeriod.endDate,
    summary: "",
  };
}

function GovernanceCreateFooter({
  formId,
  isMobile,
  isEditing,
  pending,
  onCancel,
}: {
  formId: string;
  isMobile: boolean;
  isEditing: boolean;
  pending: boolean;
  onCancel: () => void;
}) {
  return (
    <div
      className={
        isMobile
          ? "flex flex-col-reverse gap-2 w-full"
          : "flex items-center justify-end gap-2 w-full"
      }
    >
      <Button
        type="button"
        variant="ghost"
        fullWidth={isMobile}
        onClick={onCancel}
        disabled={pending}
      >
        Batal
      </Button>
      <Button
        type="submit"
        form={formId}
        variant="primary"
        fullWidth={isMobile}
        disabled={pending}
      >
        {pending
          ? "Menyimpan..."
          : isEditing
            ? "Simpan perubahan"
            : "Simpan draft laporan"}
      </Button>
    </div>
  );
}

function buildOperationalSummaryText(
  prev: string,
  periodLabel: string | undefined,
  hasRange: boolean,
  resolvedMetrics: ReportAggregateMetricsDTO
): string {
  const scopeSuffix =
    hasRange && periodLabel ? ` pada periode ${periodLabel}` : "";
  return `${prev ? prev + " " : ""}Ringkasan operasional${scopeSuffix}: ${resolvedMetrics.activeStudentsCount} peserta didik aktif mengikuti ${resolvedMetrics.recordedAttendanceSessionsCount} sesi belajar dengan ${resolvedMetrics.developmentNotesCount} catatan perkembangan tercatat.`;
}

function ReportSummaryField({
  fieldId,
  loadingMetrics,
  pending,
  error,
  onInsertMetrics,
  onAppendDictation,
  textareaProps,
}: {
  fieldId: string;
  loadingMetrics: boolean;
  pending: boolean;
  error?: string;
  onInsertMetrics: () => void;
  onAppendDictation: (transcript: string) => void;
  textareaProps: React.TextareaHTMLAttributes<HTMLTextAreaElement>;
}) {
  const dictation = useVoiceDictation({
    lang: "id-ID",
    onFinalTranscript: onAppendDictation,
  });

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={fieldId}
          className="block text-xs font-medium text-foreground"
        >
          Ringkasan capaian & evaluasi *
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <VoiceDictationButton
            isSupported={dictation.isSupported}
            isListening={dictation.isListening}
            disabled={pending}
            onToggle={dictation.toggle}
          />
          <button
            type="button"
            disabled={loadingMetrics || pending}
            onClick={onInsertMetrics}
            className="text-xs text-primary hover:underline focus-ring rounded-xs px-1 disabled:opacity-50"
          >
            {loadingMetrics
              ? "Menghitung metrik..."
              : "Sisipkan metrik agregat unit"}
          </button>
        </div>
      </div>

      <VoiceDictationStatus
        isListening={dictation.isListening}
        interimTranscript={dictation.interimTranscript}
        error={dictation.error}
      />

      <Textarea
        id={fieldId}
        rows={5}
        placeholder="Tuliskan atau diktekan ringkasan kegiatan, capaian kehadiran, serta rekomendasi tindak lanjut tanpa mencantumkan data rahasia anak..."
        {...textareaProps}
      />
      {error && <p className="text-xs text-danger">{error}</p>}
    </div>
  );
}

export function GovernanceCreateDialog({
  open,
  onOpenChange,
  editingReport,
  metrics,
  academicYears = [],
  onSubmit,
  pending,
}: GovernanceCreateDialogProps) {
  const isEditing = Boolean(editingReport);
  const [periodManuallyEdited, setPeriodManuallyEdited] =
    React.useState(isEditing);
  const [periodSelectorKey, setPeriodSelectorKey] = React.useState(0);
  const [loadingMetrics, setLoadingMetrics] = React.useState(false);

  const {
    control,
    register,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors },
  } = useForm<CreateReportFormValues>({
    resolver: zodResolver(createReportFormSchema),
    defaultValues: getInitialValues(editingReport, academicYears),
  });

  const periodLabel = useWatch({ control, name: "period" });
  const periodStart = useWatch({ control, name: "periodStart" });
  const periodEnd = useWatch({ control, name: "periodEnd" });

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      reset(getInitialValues(null, academicYears));
      setPeriodManuallyEdited(false);
    }
    onOpenChange(nextOpen);
  }

  function handleReportTypeChange(
    nextType: ReportTypeCode,
    onFieldChange: (value: ReportTypeCode) => void
  ) {
    onFieldChange(nextType);
    if (!isEditing && !periodManuallyEdited) {
      const smartPreset = getSmartPresetForReportType(
        nextType,
        academicYears.length > 0
      );
      const nextPeriod = getDefaultPeriodForPreset(smartPreset, academicYears);
      setValue("period", nextPeriod.label, { shouldValidate: true });
      setValue("periodStart", nextPeriod.startDate);
      setValue("periodEnd", nextPeriod.endDate);
      setPeriodSelectorKey((prev) => prev + 1);
    }
  }

  function handlePeriodChange(next: PeriodSelection) {
    setPeriodManuallyEdited(true);
    setValue("period", next.label, { shouldValidate: true });
    setValue("periodStart", next.startDate);
    setValue("periodEnd", next.endDate);
  }

  async function handleInsertMetrics() {
    if (loadingMetrics) return;
    const currentPeriod = getValues("period");
    const startDate = getValues("periodStart") ?? null;
    const endDate = getValues("periodEnd") ?? null;

    let resolvedMetrics = metrics;
    if (startDate || endDate) {
      setLoadingMetrics(true);
      try {
        const res = await getGovernanceMetricsForPeriodAction({
          startDate,
          endDate,
        });
        if (res.success) {
          resolvedMetrics = res.data;
        }
      } catch {
        // Fallback gracefully to initial server-rendered metrics if network drops mid-form
      } finally {
        setLoadingMetrics(false);
      }
    }

    const prev = getValues("summary") ?? "";
    setValue(
      "summary",
      buildOperationalSummaryText(
        prev,
        currentPeriod,
        Boolean(startDate && endDate),
        resolvedMetrics
      ),
      { shouldValidate: true }
    );
  }

  async function handleFormSubmit(values: CreateReportFormValues) {
    if (pending) return;
    const succeeded = await onSubmit(values);
    if (succeeded) {
      reset(getInitialValues(null, academicYears));
    }
  }

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={handleDialogOpenChange}
      title={isEditing ? "Ubah draft laporan" : "Susun laporan baru"}
      description={
        isEditing
          ? `Perbarui isi draft laporan sebelum diajukan ke tinjauan program. ${PRIVACY_MESSAGES.auditLogged}`
          : `Susun draft laporan pelayanan untuk ditinjau secara berjenjang. ${PRIVACY_MESSAGES.auditLogged}`
      }
      dialogClassName="max-w-lg"
      footer={(formId, isMobile) => (
        <GovernanceCreateFooter
          formId={formId}
          isMobile={isMobile}
          isEditing={isEditing}
          pending={pending}
          onCancel={() => handleDialogOpenChange(false)}
        />
      )}
    >
      {(formId) => (
        <form id={formId} onSubmit={handleSubmit(handleFormSubmit)} noValidate className="space-y-4">
          <div className="space-y-1">
            <label htmlFor={`${formId}-title`} className="block text-xs font-medium text-foreground">
              Judul laporan *
            </label>
            <Input
              id={`${formId}-title`}
              placeholder="Contoh: Laporan Capaian Bimbingan Belajar & Literasi"
              {...register("title")}
            />
            {errors.title && <p className="text-xs text-danger">{errors.title.message}</p>}
          </div>

          <div className="space-y-1">
            <label htmlFor={`${formId}-type`} className="block text-xs font-medium text-foreground">
              Jenis laporan *
            </label>
            <Controller
              control={control}
              name="reportType"
              render={({ field }) => (
                <Select
                  value={field.value}
                  onValueChange={(v) => handleReportTypeChange(v as ReportTypeCode, field.onChange)}
                >
                  <SelectTrigger id={`${formId}-type`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)]">
                    {REPORT_TYPE_VALUES.map((code) => (
                      <SelectItem key={code} value={code}>
                        {REPORT_TYPE_LABELS[code]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
            {errors.reportType && <p className="text-xs text-danger">{errors.reportType.message}</p>}
          </div>

          <PeriodSelector
            key={`${editingReport?.id ?? "new"}-${periodSelectorKey}`}
            idPrefix={`${formId}-period`}
            label="Periode laporan *"
            value={{
              label: periodLabel ?? "",
              startDate: periodStart ?? null,
              endDate: periodEnd ?? null,
            }}
            academicYears={academicYears}
            onChange={handlePeriodChange}
            disabled={pending}
            error={errors.period?.message}
          />

          <ReportSummaryField
            fieldId={`${formId}-summary`}
            loadingMetrics={loadingMetrics}
            pending={pending}
            error={errors.summary?.message}
            onInsertMetrics={() => void handleInsertMetrics()}
            onAppendDictation={(transcript) => {
              const prev = getValues("summary") ?? "";
              setValue("summary", appendDictationText(prev, transcript), {
                shouldValidate: true,
              });
            }}
            textareaProps={register("summary")}
          />
        </form>
      )}
    </FormBottomSheet>
  );
}
