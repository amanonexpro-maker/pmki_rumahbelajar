"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ICON_MAP } from "@/config/icons";
import { UNIT } from "@/config/site";
import { cn } from "@/lib/cn";

export interface PublicNavbarProps {
  activeSection?: string;
}

const DESKTOP_NAV_ITEMS = [
  { label: "Beranda", href: "/" },
  { label: "Program", href: "/program" },
  { label: "Kabar", href: "/kabar" },
  { label: "Transparansi", href: "/transparansi" },
  { label: "Kontak", href: "/kontak" },
] as const;

/**
 * UI-12 Public Header (Timeless Editorial Header, 07 §13–14, UI-UX §31).
 * - Mobile (< md): [Logo Mark "P"] + [Teks UNIT] + [Ikon Lock Portal Pengurus diskrit].
 * - Desktop (>= md): Logo & teks UNIT + Nav editorial beraksen garis bawah presisi 2px
 *   + 1 tombol ringkas "Daftar" + Ikon Lock diskrit.
 */
export function PublicNavbar({}: PublicNavbarProps = {}) {
  const pathname = usePathname();
  const LockIcon = ICON_MAP.portal;

  return (
    <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur-xs border-b border-border-subtle pt-[env(safe-area-inset-top,0px)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          {/* Left Cluster: [Logo Mark "P"] + [Teks HTML UNIT dari config] */}
          <Link
            href="/"
            aria-label={`Kembali ke beranda ${UNIT.name} ${UNIT.location}`}
            className="group flex min-w-0 shrink-0 items-center gap-3 text-left focus-ring rounded-control p-1 min-h-11"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-surface border border-border-subtle overflow-hidden">
              <picture className="flex items-center justify-center">
                <source srcSet="/pmki_app_icon.svg" type="image/svg+xml" />
                <img
                  src="/pmki_app_icon.png"
                  alt={`Logo Mark ${UNIT.name}`}
                  width={36}
                  height={36}
                  className="h-7 w-7 object-contain"
                  loading="eager"
                />
              </picture>
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="whitespace-nowrap text-sm font-bold leading-none text-foreground group-hover:text-primary transition-colors">
                  {UNIT.name}
                  <span className="text-muted-foreground font-normal text-xs ml-1.5 whitespace-nowrap">
                    • {UNIT.location}
                  </span>
                </span>
              </div>
              <p className="hidden sm:block whitespace-nowrap text-xs font-normal text-muted-foreground pt-1 leading-none">
                Ayo belajar dan tumbuh bersama.
              </p>
            </div>
          </Link>

          {/* Right Cluster: Desktop Editorial Nav (>= md) + Tombol Daftar + Ikon Lock Diskrit */}
          <div className="flex items-center gap-3 lg:gap-5">
            <nav
              aria-label="Navigasi desktop situs publik"
              className="hidden md:flex h-16 items-stretch gap-1"
            >
              {DESKTOP_NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === "/"
                    ? pathname === "/"
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "relative inline-flex items-center px-3.5 text-sm transition-colors duration-150 focus-ring",
                      isActive
                        ? "text-foreground font-semibold"
                        : "text-muted-foreground hover:text-foreground font-normal"
                    )}
                  >
                    <span>{item.label}</span>
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-3 bottom-0 h-0.5 rounded-t-full bg-primary"
                      />
                    )}
                  </Link>
                );
              })}
            </nav>

            <Link
              href="/kontak?tab=siswa"
              className="hidden md:inline-flex min-h-9 items-center justify-center rounded-control bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary-hover transition-colors duration-150 focus-ring"
            >
              Daftar
            </Link>

            {/* Portal Pengurus Lock Icon (Mobile & Desktop) */}
            <Link
              href="/auth/login"
              aria-label="Masuk ke Ruang Kerja pengurus dan pengajar"
              title="Masuk ke Ruang Kerja"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control text-muted-foreground hover:text-primary hover:bg-surface-subtle transition-colors duration-150 focus-ring"
            >
              <LockIcon aria-hidden="true" className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
