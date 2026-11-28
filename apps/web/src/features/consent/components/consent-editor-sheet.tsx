"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Lock } from "lucide-react";
import { StatusBadge } from "@/components/compositions";
import { FormBottomSheet } from "@/components/patterns";
import {
  Button,
  Icon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@/components/ui";
import { PRIVACY_MESSAGES } from "@/lib/messages";
import { CONSENT_STATUS_META, type ConsentStatus } from "@/lib/status";
import { formatDateID } from "@/utils/date-formatter";
import type { StudentConsentRecordDTO } from "../types/consent-types";
import { ConsentStatusInfoPopover } from "./consent-status-info-popover";

export interface ConsentEditorSheetProps {
  consent: StudentConsentRecordDTO | null;
  canUpdate: boolean;
  draftPersonal: ConsentStatus;
  onDraftPersonalChange: (val: ConsentStatus) => void;
  draftPhoto: ConsentStatus;
  onDraftPhotoChange: (val: ConsentStatus) => void;
  draftNotes: string;
  onDraftNotesChange: (val: string) => void;
  pending: boolean;
  isOffline: boolean;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

function ConsentMetadataStrip({
  consent,
}: {
  consent: StudentConsentRecordDTO;
}) {
  return (
    <div className="rounded-control bg-surface-subtle/60 px-3.5 py-2.5 space-y-1.5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-secondary-foreground">
          {consent.studentRegistrationNumber} ·{" "}
          {consent.studentEducationLevelLabel}
        </span>
        <Link
          href={`/workspace/students/${consent.studentId}`}
          aria-label={`Buka profil peserta didik ${consent.studentFullName}`}
          className="inline-flex items-center gap-1 font-medium text-primary hover:underline focus-ring rounded-xs"
        >
          <span>Buka profil peserta didik</span>
          <Icon icon={ArrowUpRight} size="xs" />
        </Link>
      </div>
      <p className="text-[11px] text-muted-foreground font-mono">
        Efektif: {formatDateID(consent.effectiveAt)} · Diperbarui:{" "}
        {formatDateID(consent.updatedAt)}
        {consent.revokedAt ? ` · Dicabut: ${formatDateID(consent.revokedAt)}` : ""}
      </p>
    </div>
  );
}

function ConsentReadOnlyView({
  consent,
}: {
  consent: StudentConsentRecordDTO;
}) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-control border border-border-subtle bg-surface p-3 space-y-1.5">
          <p className="text-xs text-muted-foreground">Persetujuan Data</p>
          <StatusBadge domain="consent" status={consent.personalDataConsent} />
        </div>
        <div className="rounded-control border border-border-subtle bg-surface p-3 space-y-1.5">
          <p className="text-xs text-muted-foreground">
            Persetujuan Foto &amp; Video
          </p>
          <StatusBadge domain="consent" status={consent.photoVideoConsent} />
        </div>
      </div>

      <div className="space-y-1.5">
        <p className="text-xs font-medium text-foreground">
          Catatan bukti persetujuan
        </p>
        <div className="rounded-control border border-border-subtle bg-surface-subtle/40 px-3.5 py-2.5 text-xs text-foreground">
          {consent.notes ? (
            <p className="leading-relaxed whitespace-pre-wrap">
              {consent.notes}
            </p>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              <Icon icon={Lock} size="xs" />
              <span>Catatan bukti terlindungi atau belum diisi.</span>
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

function ConsentStatusSelectField({
  id,
  label,
  value,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: ConsentStatus;
  disabled: boolean;
  onChange: (val: ConsentStatus) => void;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-foreground">
        {label}
      </label>
      <Select
        value={value}
        disabled={disabled}
        onValueChange={(v) => onChange(v as ConsentStatus)}
      >
        <SelectTrigger id={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent className="min-w-[var(--radix-select-trigger-width)] max-w-[calc(100vw-2rem)]">
          <SelectItem value="GRANTED">
            {CONSENT_STATUS_META.GRANTED.label}
          </SelectItem>
          <SelectItem value="DENIED">
            {CONSENT_STATUS_META.DENIED.label}
          </SelectItem>
          <SelectItem value="REVOKED">
            {CONSENT_STATUS_META.REVOKED.label}
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}

export function ConsentEditorSheet({
  consent,
  canUpdate,
  draftPersonal,
  onDraftPersonalChange,
  draftPhoto,
  onDraftPhotoChange,
  draftNotes,
  onDraftNotesChange,
  pending,
  isOffline,
  onClose,
  onSubmit,
}: ConsentEditorSheetProps) {
  const isRevoking = draftPersonal === "REVOKED" || draftPhoto === "REVOKED";
  const newlyRevoked =
    Boolean(consent) &&
    ((draftPersonal === "REVOKED" &&
      consent?.personalDataConsent !== "REVOKED") ||
      (draftPhoto === "REVOKED" && consent?.photoVideoConsent !== "REVOKED"));

  const hasChanges = Boolean(
    consent &&
      (draftPersonal !== consent.personalDataConsent ||
        draftPhoto !== consent.photoVideoConsent ||
        draftNotes.trim() !== (consent.notes ?? "").trim())
  );
  const reasonTooShort = isRevoking && draftNotes.trim().length < 5;

  function handlePersonalChange(nextVal: ConsentStatus) {
    if (
      nextVal === "REVOKED" &&
      consent?.personalDataConsent !== "REVOKED" &&
      draftNotes.trim() === (consent?.notes ?? "").trim()
    ) {
      onDraftNotesChange("");
    }
    onDraftPersonalChange(nextVal);
  }

  function handlePhotoChange(nextVal: ConsentStatus) {
    if (
      nextVal === "REVOKED" &&
      consent?.photoVideoConsent !== "REVOKED" &&
      draftNotes.trim() === (consent?.notes ?? "").trim()
    ) {
      onDraftNotesChange("");
    }
    onDraftPhotoChange(nextVal);
  }

  return (
    <FormBottomSheet
      open={Boolean(consent)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={consent?.studentFullName ?? "Tinjau persetujuan"}
      description={
        canUpdate
          ? `Tinjau atau perbarui status persetujuan secara terpisah. ${PRIVACY_MESSAGES.auditLogged}`
          : "Mode tinjau baca-saja. Riwayat perubahan lengkap tersimpan di Jejak Audit."
      }
      footer={(formId, isMobile) =>
        canUpdate ? (
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              disabled={pending}
              fullWidth={isMobile}
            >
              Tutup
            </Button>
            <Button
              type="submit"
              form={formId}
              variant={isRevoking ? "destructive" : "primary"}
              disabled={pending || isOffline || !hasChanges || reasonTooShort}
              fullWidth={isMobile}
            >
              {pending
                ? "Menyimpan..."
                : isRevoking
                  ? "Simpan pencabutan"
                  : "Simpan keputusan"}
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            fullWidth={isMobile}
          >
            Tutup
          </Button>
        )
      }
    >
      {(formId) =>
        consent ? (
          <div className="space-y-4">
            <ConsentMetadataStrip consent={consent} />

            {!canUpdate ? (
              <ConsentReadOnlyView consent={consent} />
            ) : (
              <form
                id={formId}
                onSubmit={(e) => void onSubmit(e)}
                className="space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      Status persetujuan
                    </span>
                    <ConsentStatusInfoPopover align="end" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <ConsentStatusSelectField
                      id="edit-personal-consent"
                      label="Persetujuan Data"
                      value={draftPersonal}
                      disabled={isOffline}
                      onChange={handlePersonalChange}
                    />
                    <ConsentStatusSelectField
                      id="edit-photo-consent"
                      label="Persetujuan Foto & Video"
                      value={draftPhoto}
                      disabled={isOffline}
                      onChange={handlePhotoChange}
                    />
                  </div>
                </div>

                {isRevoking && (
                  <div
                    role="status"
                    className="rounded-control border border-danger/30 bg-danger-soft/40 px-3.5 py-2.5 flex items-start gap-2 text-xs text-foreground leading-relaxed"
                  >
                    <Icon
                      icon={AlertTriangle}
                      size="xs"
                      className="text-danger shrink-0 mt-0.5"
                    />
                    <span>
                      {draftPersonal === "REVOKED" && draftPhoto === "REVOKED"
                        ? "Pencabutan Persetujuan Data dan Foto & Video menghentikan pemrosesan data serta memblokir seluruh dokumentasi dan publikasi."
                        : draftPersonal === "REVOKED"
                          ? "Pencabutan Persetujuan Data menandai bahwa pemrosesan data pribadi peserta didik dihentikan sesuai permintaan wali."
                          : "Pencabutan Persetujuan Foto & Video langsung memblokir dokumentasi dan penayangan publikasi yang menandai peserta didik ini."}
                    </span>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label
                    htmlFor="edit-consent-notes"
                    className="block text-xs font-medium text-foreground"
                  >
                    {isRevoking
                      ? "Alasan pencabutan persetujuan (minimal 5 karakter) *"
                      : "Catatan bukti atau keterangan perubahan"}
                  </label>
                  <Textarea
                    id="edit-consent-notes"
                    rows={3}
                    disabled={isOffline}
                    value={draftNotes}
                    onChange={(e) => onDraftNotesChange(e.target.value)}
                    placeholder={
                      isRevoking
                        ? "Contoh: Orang tua/wali meminta foto peserta didik ditarik dari publikasi umum..."
                        : "Tuliskan keterangan bukti persetujuan (mis. formulir fisik ditandatangani wali)..."
                    }
                  />
                  {newlyRevoked && consent.notes && (
                    <p className="text-[11px] text-muted-foreground">
                      Catatan sebelumnya: {consent.notes}
                    </p>
                  )}
                  {isOffline && (
                    <p className="text-[11px] text-warning">
                      Perubahan membutuhkan koneksi internet aktif (mode baca).
                    </p>
                  )}
                </div>
              </form>
            )}
          </div>
        ) : null
      }
    </FormBottomSheet>
  );
}
