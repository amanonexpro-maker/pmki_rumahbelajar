"use client";

import * as React from "react";
import { ICON_MAP } from "@/config/icons";
import { CONTACTS } from "@/config/site";
import { PublicRegistrationWizard } from "@/features/students/client";

export function StudentRegistrationTab() {
  const [registeredResult, setRegisteredResult] = React.useState<{
    registrationNumber: string;
    fullName: string;
  } | null>(null);

  const KontakIcon = ICON_MAP.kontak;
  const coordinator = CONTACTS[0] ?? {
    name: "Ms. Evi",
    waNumber: "628123235318",
  };

  const whatsappConfirmUrl = registeredResult
    ? `https://wa.me/${coordinator.waNumber}?text=${encodeURIComponent(
        `Halo ${coordinator.name}, saya telah mendaftarkan calon peserta didik melalui portal Rumah Belajar Griya Asih.\n\n- Nomor Pendaftaran: ${registeredResult.registrationNumber}\n- Nama Peserta Didik: ${registeredResult.fullName}\n\nMohon informasi langkah verifikasi selanjutnya.`
      )}`
    : null;

  return (
    <div
      role="tabpanel"
      id="panel-siswa"
      aria-labelledby="tab-siswa"
      className="max-w-3xl mx-auto space-y-6"
    >
      <div className="space-y-1.5">
        <h2 className="text-lg sm:text-xl font-bold text-foreground">
          Pendaftaran peserta didik baru
        </h2>
        <p className="text-xs sm:text-sm text-secondary-foreground leading-relaxed">
          Data pendaftaran langsung masuk ke sistem verifikasi pengurus Rumah
          Belajar Griya Asih tanpa pungutan biaya. Formulir ini juga mendukung
          penyimpanan draf lokal apabila koneksi sedang tidak stabil.
        </p>
      </div>

      <PublicRegistrationWizard
        embedded
        onSuccess={(result) => setRegisteredResult(result)}
      />

      {registeredResult && whatsappConfirmUrl && (
        <div className="rounded-card border border-primary/25 bg-primary-soft/40 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-foreground">
              Ingin langsung memberi kabar ke pengurus?
            </p>
            <p className="text-xs text-secondary-foreground">
              Kirim nomor pendaftaran{" "}
              <span className="font-mono font-semibold text-foreground">
                {registeredResult.registrationNumber}
              </span>{" "}
              ke WhatsApp {coordinator.name}.
            </p>
          </div>
          <a
            href={whatsappConfirmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-control bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover transition-colors focus-ring"
          >
            <KontakIcon aria-hidden="true" className="w-4 h-4" />
            <span>Konfirmasi via WhatsApp</span>
          </a>
        </div>
      )}
    </div>
  );
}
