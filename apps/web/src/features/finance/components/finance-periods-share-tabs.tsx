"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import type { z } from "zod";
import { Check, Copy, ExternalLink, FileText, Lock, Newspaper, Share2, Trash2 } from "lucide-react";
import { Badge, Button, Input, Textarea } from "@/components/ui";
import { FormBottomSheet } from "@/components/patterns";
import { FINANCE_PERIOD_STATUS_META } from "@/lib/status";
import type { ActionResult } from "@/server/contracts/result";
import type {
  FinancePeriodDTO,
  FinanceShareLinkDTO,
} from "../types/finance-types";
import {
  createFinancePeriodSchema,
  createFinanceShareLinkSchema,
  type CreateFinancePeriodInput,
  type CreateFinanceShareLinkInput,
} from "../validators/finance-validator";

type PeriodFormValues = z.input<typeof createFinancePeriodSchema>;
type ShareFormValues = z.input<typeof createFinanceShareLinkSchema>;

function formatIdr(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function FinancePeriodDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (
    values: CreateFinancePeriodInput
  ) => Promise<ActionResult<FinancePeriodDTO>>;
}) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PeriodFormValues>({
    resolver: zodResolver(createFinancePeriodSchema),
    defaultValues: {
      code: "",
      title: "",
      periodStart: "",
      periodEnd: "",
      notes: "",
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({ code: "", title: "", periodStart: "", periodEnd: "", notes: "" });
    }
  }, [open, reset]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setServerError(null);
    onOpenChange(nextOpen);
  }

  async function handleFormSubmit(values: PeriodFormValues) {
    setServerError(null);
    const parsed = createFinancePeriodSchema.safeParse(values);
    if (!parsed.success) {
      setServerError(parsed.error.issues[0]?.message ?? "Periksa data periode.");
      return;
    }
    const res = await onSubmit(parsed.data);
    if (!res.success) {
      setServerError(res.error.message);
      return;
    }
    onOpenChange(false);
  }

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={handleOpenChange}
      title="Buat periode keuangan"
      description="Kelompokkan transaksi dalam rentang tanggal tertentu untuk tutup buku dan pelaporan."
      footer={(formId, isMobile) => (
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
            fullWidth={isMobile}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isSubmitting}
            fullWidth={isMobile}
          >
            {isSubmitting ? "Menyimpan..." : "Buat periode"}
          </Button>
        </>
      )}
    >
      {(formId) => (
        <form
          id={formId}
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4"
        >
          {serverError && (
            <p
              role="alert"
              className="rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger-foreground"
            >
              {serverError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="per-code" className="block text-xs font-medium">
                Kode periode *
              </label>
              <Input
                id="per-code"
                placeholder="Contoh: 2026-11"
                {...register("code")}
              />
              {errors.code && (
                <p className="text-xs text-danger">{errors.code.message}</p>
              )}
            </div>
            <div className="space-y-1">
              <label htmlFor="per-title" className="block text-xs font-medium">
                Judul periode *
              </label>
              <Input
                id="per-title"
                placeholder="Contoh: November 2026"
                {...register("title")}
              />
              {errors.title && (
                <p className="text-xs text-danger">{errors.title.message}</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="per-start" className="block text-xs font-medium">
                Tanggal mulai *
              </label>
              <Input id="per-start" type="date" {...register("periodStart")} />
              {errors.periodStart && (
                <p className="text-xs text-danger">
                  {errors.periodStart.message}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label htmlFor="per-end" className="block text-xs font-medium">
                Tanggal selesai *
              </label>
              <Input id="per-end" type="date" {...register("periodEnd")} />
              {errors.periodEnd && (
                <p className="text-xs text-danger">{errors.periodEnd.message}</p>
              )}
            </div>
          </div>
          <div className="space-y-1">
            <label htmlFor="per-notes" className="block text-xs font-medium">
              Catatan periode
            </label>
            <Textarea
              id="per-notes"
              rows={2}
              placeholder="Opsional"
              {...register("notes")}
            />
          </div>
        </form>
      )}
    </FormBottomSheet>
  );
}

export function FinanceShareLinkDialog({
  open,
  onOpenChange,
  closedPeriods,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  closedPeriods: FinancePeriodDTO[];
  onSubmit: (
    values: CreateFinanceShareLinkInput
  ) => Promise<ActionResult<{ link: FinanceShareLinkDTO; rawToken: string }>>;
}) {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ShareFormValues>({
    resolver: zodResolver(createFinanceShareLinkSchema),
    defaultValues: {
      periodId: closedPeriods[0]?.id ?? "",
      title: "",
      recipientLabel: "",
      expiresInDays: 30,
    },
  });

  React.useEffect(() => {
    if (open) {
      reset({
        periodId: closedPeriods[0]?.id ?? "",
        title: "",
        recipientLabel: "",
        expiresInDays: 30,
      });
    }
  }, [open, closedPeriods, reset]);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) setServerError(null);
    onOpenChange(nextOpen);
  }

  async function handleFormSubmit(values: ShareFormValues) {
    setServerError(null);
    const parsed = createFinanceShareLinkSchema.safeParse(values);
    if (!parsed.success) {
      setServerError(parsed.error.issues[0]?.message ?? "Periksa data tautan.");
      return;
    }
    const res = await onSubmit(parsed.data);
    if (!res.success) {
      setServerError(res.error.message);
      return;
    }
    onOpenChange(false);
  }

  return (
    <FormBottomSheet
      open={open}
      onOpenChange={handleOpenChange}
      title="Buat tautan berbagi keuangan"
      description="Bagikan ringkasan keuangan periode tutup buku kepada donatur atau pemangku kepentingan secara terkendali."
      footer={(formId, isMobile) => (
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={() => handleOpenChange(false)}
            disabled={isSubmitting}
            fullWidth={isMobile}
          >
            Batal
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isSubmitting || closedPeriods.length === 0}
            fullWidth={isMobile}
          >
            {isSubmitting ? "Membuat..." : "Buat tautan berbagi"}
          </Button>
        </>
      )}
    >
      {(formId) => (
        <form
          id={formId}
          onSubmit={handleSubmit(handleFormSubmit)}
          noValidate
          className="space-y-4"
        >
          {serverError && (
            <p
              role="alert"
              className="rounded-md border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger-foreground"
            >
              {serverError}
            </p>
          )}
          <div className="space-y-1">
            <label htmlFor="share-period" className="block text-xs font-medium">
              Periode tutup buku *
            </label>
            <select
              id="share-period"
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus-ring"
              {...register("periodId")}
            >
              {closedPeriods.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title} ({p.periodStart} s.d. {p.periodEnd})
                </option>
              ))}
            </select>
            {errors.periodId && (
              <p className="text-xs text-danger">{errors.periodId.message}</p>
            )}
          </div>
          <div className="space-y-1">
            <label htmlFor="share-title" className="block text-xs font-medium">
              Judul tautan berbagi *
            </label>
            <Input
              id="share-title"
              placeholder="Contoh: Laporan Donatur November 2026"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-xs text-danger">{errors.title.message}</p>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="share-recipient"
                className="block text-xs font-medium"
              >
                Label penerima (opsional)
              </label>
              <Input
                id="share-recipient"
                placeholder="Contoh: Donatur Mitra"
                {...register("recipientLabel")}
              />
            </div>
            <div className="space-y-1">
              <label
                htmlFor="share-expires"
                className="block text-xs font-medium"
              >
                Masa berlaku (hari)
              </label>
              <Input
                id="share-expires"
                type="number"
                min={1}
                max={365}
                {...register("expiresInDays", { valueAsNumber: true })}
              />
            </div>
          </div>
        </form>
      )}
    </FormBottomSheet>
  );
}

export function FinancePeriodsTab({
  periods,
  canClosePeriod,
  onOpenCreateDialog,
  onClosePeriod,
  onSubmitToGovernance,
  onCreatePublicationDraft,
}: {
  periods: FinancePeriodDTO[];
  canClosePeriod: boolean;
  onOpenCreateDialog: () => void;
  onClosePeriod: (periodId: string) => Promise<void>;
  onSubmitToGovernance: (periodId: string) => Promise<void>;
  onCreatePublicationDraft: (periodId: string) => Promise<void>;
}) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Tutup periode untuk mengunci ringkasan angka sebelum diajukan ke Tata
          Kelola atau dibagikan ke pemangku kepentingan.
        </p>
        {canClosePeriod && (
          <Button size="sm" variant="secondary" onClick={onOpenCreateDialog}>
            Buat periode
          </Button>
        )}
      </div>

      {periods.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface p-8 text-center space-y-2">
          <p className="text-sm font-medium text-foreground">
            Belum ada periode keuangan yang dibuat.
          </p>
          <p className="text-xs text-muted-foreground">
            Buat periode bulanan atau triwulanan untuk menyusun laporan resmi
            dan ringkasan transparansi publik.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {periods.map((p) => {
            const meta = FINANCE_PERIOD_STATUS_META[p.status];
            return (
              <div
                key={p.id}
                className="rounded-lg border border-border bg-surface p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {p.code} · {p.periodStart} s.d. {p.periodEnd}
                    </p>
                    <h3 className="text-sm font-semibold text-foreground">
                      {p.title}
                    </h3>
                  </div>
                  <Badge variant={meta.tone}>{meta.label}</Badge>
                </div>

                {p.status === "CLOSED" && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-border text-xs">
                    <div>
                      <span className="text-muted-foreground">Pemasukan: </span>
                      <span className="font-semibold text-foreground">
                        {formatIdr(p.totalIncome)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Pengeluaran: </span>
                      <span className="font-semibold text-foreground">
                        {formatIdr(p.totalExpense)}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Saldo akhir: </span>
                      <span className="font-semibold text-foreground">
                        {formatIdr(p.closingBalance)}
                      </span>
                    </div>
                  </div>
                )}

                {canClosePeriod && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {p.status === "OPEN" && (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => onClosePeriod(p.id)}
                      >
                        <Lock className="h-3.5 w-3.5 mr-1" />
                        Tutup buku periode
                      </Button>
                    )}
                    {p.status === "CLOSED" && !p.reportId && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => onSubmitToGovernance(p.id)}
                      >
                        <FileText className="h-3.5 w-3.5 mr-1" />
                        Ajukan ke Tata Kelola
                      </Button>
                    )}
                    {p.reportId && (
                      <Badge variant="info">Terhubung ke Laporan</Badge>
                    )}
                    {p.status === "CLOSED" && !p.publicationId && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => onCreatePublicationDraft(p.id)}
                      >
                        <Newspaper className="h-3.5 w-3.5 mr-1" />
                        Buat draf kabar
                      </Button>
                    )}
                    {p.publicationId && (
                      <Badge variant="info">Draf publikasi dibuat</Badge>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FinanceShareLinksTab({
  shareLinks,
  closedPeriods,
  createdTokenUrl,
  canManageShare,
  onOpenCreateDialog,
  onRevokeLink,
}: {
  shareLinks: FinanceShareLinkDTO[];
  closedPeriods: FinancePeriodDTO[];
  createdTokenUrl: string | null;
  canManageShare: boolean;
  onOpenCreateDialog: () => void;
  onRevokeLink: (id: string) => Promise<void>;
}) {
  const [copied, setCopied] = React.useState(false);
  const [nowMs] = React.useState(() => Date.now());

  async function copyUrl() {
    if (!createdTokenUrl) return;
    await navigator.clipboard.writeText(createdTokenUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Tautan berbagi hanya menampilkan ringkasan periode tutup buku dan
          transaksi berklasifikasi pemangku kepentingan/publik.
        </p>
        {canManageShare && (
          <Button
            size="sm"
            variant="secondary"
            onClick={onOpenCreateDialog}
            disabled={closedPeriods.length === 0}
          >
            <Share2 className="h-3.5 w-3.5 mr-1" />
            Buat tautan berbagi
          </Button>
        )}
      </div>

      {createdTokenUrl && (
        <div className="rounded-lg border border-success-border bg-success-soft p-4 space-y-2">
          <p className="text-xs font-semibold text-success-foreground">
            Tautan berbagi siap disalin (hanya ditampilkan sekali):
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <code className="text-xs bg-background px-2 py-1 rounded border border-border break-all">
              {createdTokenUrl}
            </code>
            <Button size="sm" variant="secondary" onClick={copyUrl}>
              {copied ? (
                <Check className="h-3.5 w-3.5 mr-1" />
              ) : (
                <Copy className="h-3.5 w-3.5 mr-1" />
              )}
              {copied ? "Tersalin" : "Salin tautan"}
            </Button>
            <a
              href={createdTokenUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center text-xs font-medium text-primary hover:underline"
            >
              <ExternalLink className="h-3.5 w-3.5 mr-1" />
              Pratinjau
            </a>
          </div>
        </div>
      )}

      {shareLinks.length === 0 ? (
        <div className="rounded-lg border border-border bg-surface p-8 text-center space-y-2">
          <p className="text-sm font-medium text-foreground">
            Belum ada tautan berbagi yang dibuat.
          </p>
          <p className="text-xs text-muted-foreground">
            {closedPeriods.length === 0
              ? "Tutup buku minimal satu periode keuangan terlebih dahulu sebelum membuat tautan berbagi."
              : "Gunakan tombol Buat tautan berbagi untuk mengirim ringkasan laporan ke donatur."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {shareLinks.map((link) => {
            const isRevoked = Boolean(link.revokedAt);
            const isExpired =
              !isRevoked &&
              link.expiresAt !== null &&
              new Date(link.expiresAt).getTime() < nowMs;
            return (
              <div
                key={link.id}
                className="rounded-lg border border-border bg-surface p-4 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-foreground">
                    {link.title}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Periode: {link.periodTitle}
                    {link.recipientLabel ? ` · Untuk: ${link.recipientLabel}` : ""}
                    {` · Diakses ${link.accessCount} kali`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      isRevoked ? "danger" : isExpired ? "warning" : "success"
                    }
                  >
                    {isRevoked
                      ? "Dicabut"
                      : isExpired
                        ? "Kedaluwarsa"
                        : "Aktif"}
                  </Badge>
                  {canManageShare && !isRevoked && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => onRevokeLink(link.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 mr-1" />
                      Cabut akses
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

