"use client";

import * as React from "react";
import Image from "next/image";
import { ShieldCheck, Trash2 } from "lucide-react";
import { FormBottomSheet } from "@/components/patterns";
import { Button, Icon } from "@/components/ui";
import { ICON_MAP } from "@/config/icons";
import { formatDateID } from "@/utils/date-formatter";
import type {
  MediaAssetDTO,
  MediaStudentOptionDTO,
} from "../types/media-types";
import { MediaStatusBadges } from "./media-card-parts";

export interface MediaDetailSheetProps {
  asset: MediaAssetDTO | null;
  studentOptions?: MediaStudentOptionDTO[];
  currentUserId: string;
  canCreate: boolean;
  canReview: boolean;
  pending: boolean;
  onClose: () => void;
  onStartReview: (asset: MediaAssetDTO) => void;
  onArchive: (asset: MediaAssetDTO) => Promise<void>;
}

function MediaDetailMetadata({
  asset,
  linkedStudentNames,
}: {
  asset: MediaAssetDTO;
  linkedStudentNames: string[];
}) {
  return (
    <div className="space-y-3 text-xs">
      <div className="rounded-control bg-surface-subtle/60 px-3.5 py-2.5 space-y-1">
        {asset.uploadedByName && (
          <p className="text-secondary-foreground">
            Diunggah oleh{" "}
            <strong className="text-foreground">{asset.uploadedByName}</strong>{" "}
            · {formatDateID(asset.createdAt)}
          </p>
        )}
        {asset.reviewedByName && (
          <p className="text-secondary-foreground">
            Ditinjau oleh{" "}
            <strong className="text-foreground">{asset.reviewedByName}</strong>
            {asset.reviewedAt ? ` · ${formatDateID(asset.reviewedAt)}` : ""}
          </p>
        )}
        {asset.capturedDate && (
          <p className="text-muted-foreground">
            Tanggal kegiatan: {formatDateID(asset.capturedDate)}
          </p>
        )}
      </div>

      {asset.description && (
        <div className="space-y-1">
          <p className="font-medium text-foreground">Keterangan dokumentasi</p>
          <p className="text-sm text-secondary-foreground leading-relaxed whitespace-pre-line">
            {asset.description}
          </p>
        </div>
      )}

      {linkedStudentNames.length > 0 && (
        <div className="space-y-1.5">
          <p className="font-medium text-foreground">
            Peserta didik tertaut ({linkedStudentNames.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {linkedStudentNames.map((name) => (
              <span
                key={name}
                className="rounded-pill border border-border bg-surface-subtle px-2.5 py-0.5 text-xs text-foreground"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function MediaDetailSheet({
  asset,
  studentOptions = [],
  currentUserId,
  canCreate,
  canReview,
  pending,
  onClose,
  onStartReview,
  onArchive,
}: MediaDetailSheetProps) {
  const [confirmArchive, setConfirmArchive] = React.useState(false);

  if (!asset) return null;

  const isOwnUpload = asset.uploadedBy === currentUserId;
  const canArchiveHere =
    (isOwnUpload && canCreate) || (canReview && !isOwnUpload);
  const studentNameMap = new Map(
    studentOptions.map((s) => [s.id, s.fullName])
  );
  const linkedStudentNames = (asset.subjectStudentIds ?? []).map(
    (id) => studentNameMap.get(id) ?? "Peserta didik"
  );

  return (
    <FormBottomSheet
      open={Boolean(asset)}
      onOpenChange={(open) => {
        if (!open) {
          setConfirmArchive(false);
          onClose();
        }
      }}
      title={asset.title}
      description={`${asset.categoryLabel} · Penyimpanan privat`}
      dialogClassName="max-w-2xl"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          {canArchiveHere ? (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() => setConfirmArchive((prev) => !prev)}
              leftIcon={<Icon icon={Trash2} size="xs" />}
              className="text-danger hover:text-danger hover:bg-danger-soft/50"
            >
              Arsipkan
            </Button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={onClose}
            >
              Tutup
            </Button>
            {canReview && !isOwnUpload && (
              <Button
                type="button"
                variant="primary"
                disabled={pending}
                onClick={() => {
                  setConfirmArchive(false);
                  onClose();
                  onStartReview(asset);
                }}
                leftIcon={<Icon icon={ShieldCheck} size="xs" />}
              >
                Tinjau &amp; ubah detail
              </Button>
            )}
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <MediaStatusBadges
          categoryLabel={asset.categoryLabel}
          isOwnUpload={isOwnUpload}
          privacyReviewed={asset.privacyReviewed}
          eligibleForPublic={asset.eligibleForPublic}
          publicScope={asset.publicScope}
        />

        {confirmArchive && (
          <div className="rounded-control border border-danger/30 bg-danger-soft p-3 text-xs text-danger space-y-2">
            <p className="font-medium">
              Arsipkan dokumentasi ini? Berkas akan disembunyikan dari daftar
              dan ditarik dari kanal publik.
            </p>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={pending}
                onClick={() => {
                  setConfirmArchive(false);
                  void onArchive(asset);
                }}
              >
                Ya, arsipkan
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() => setConfirmArchive(false)}
              >
                Batal
              </Button>
            </div>
          </div>
        )}

        <div className="relative h-64 sm:h-80 w-full overflow-hidden rounded-control border border-border bg-surface-subtle flex items-center justify-center">
          {asset.signedReadUrl ? (
            <Image
              src={asset.signedReadUrl}
              alt={asset.title}
              fill
              sizes="(max-width: 768px) 100vw, 640px"
              className="object-contain"
            />
          ) : (
            <Icon
              icon={ICON_MAP.image}
              size="lg"
              className="text-muted-foreground"
            />
          )}
        </div>

        {isOwnUpload && !asset.privacyReviewed && (
          <p className="rounded-control border border-border bg-surface-subtle px-3.5 py-2.5 text-xs text-secondary-foreground">
            Anda adalah pengunggah berkas ini. Tinjauan privasi dilakukan oleh
            peninjau lain sesuai prinsip pemisahan tugas.
          </p>
        )}

        <MediaDetailMetadata
          asset={asset}
          linkedStudentNames={linkedStudentNames}
        />
      </div>
    </FormBottomSheet>
  );
}

