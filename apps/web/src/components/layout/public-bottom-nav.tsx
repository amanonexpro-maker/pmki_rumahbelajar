"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ICON_MAP } from "@/config/icons";
import { cn } from "@/lib/cn";

interface BottomNavItem {
  readonly label: string;
  readonly href: string;
  readonly iconKey: "beranda" | "program" | "kabar" | "tataKelola" | "kontak";
}

const BOTTOM_NAV_ITEMS: readonly BottomNavItem[] = [
  { label: "Beranda", href: "/", iconKey: "beranda" },
  { label: "Program", href: "/program", iconKey: "program" },
  { label: "Kabar", href: "/kabar", iconKey: "kabar" },
  { label: "Transparansi", href: "/transparansi", iconKey: "tataKelola" },
  { label: "Kontak", href: "/kontak", iconKey: "kontak" },
] as const;

/**
 * Public Bottom Navigation Bar — Floating Island + Morphing Label (Opsi 4+5).
 *
 * - Floating island: `rounded-2xl bg-surface border border-border shadow-sm`
 *   terapung di atas konten dengan `px-3 pb-[...]` sebagai ruang udara
 *   (depth tanpa dekorasi berlebih — shadow-sm satu-satunya, struktural).
 * - Morphing label: item tidak aktif → ikon saja (w-6 h-6, centered, lapang);
 *   item aktif → ikon w-5 h-5 dalam kapsul solid `bg-primary text-primary-foreground`
 *   + label teks muncul di bawah via CSS transition opacity+max-height 120ms
 *   (--motion-fast compliant, tanpa JS state tambahan).
 * - Touch target >= 44px terjaga. Safe-area iOS dihormati.
 * - 5 item kanonik: Beranda · Program · Kabar · Transparansi · Kontak.
 */
export function PublicBottomNav() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 md:hidden px-3 pb-[max(env(safe-area-inset-bottom,0px),10px)]">
      <nav
        aria-label="Navigasi cepat situs publik"
        className="rounded-2xl bg-surface border border-border shadow-sm overflow-hidden"
      >
        <ul className="flex h-[60px] items-stretch px-1">
          {BOTTOM_NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/kontak"
                  ? pathname.startsWith("/kontak") ||
                    pathname.startsWith("/pendaftaran") ||
                    pathname.startsWith("/registration")
                  : pathname.startsWith(item.href);
            const Icon = ICON_MAP[item.iconKey];

            return (
              <li key={item.label} className="flex-1 min-w-0">
                <Link
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex h-full min-h-[44px] w-full flex-col items-center justify-center gap-0.5 py-1 transition-colors duration-[120ms] focus-ring rounded-xl",
                    isActive
                      ? "text-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {/* Icon — kapsul solid saat aktif, telanjang saat tidak aktif */}
                  <span
                    className={cn(
                      "flex items-center justify-center rounded-xl transition-all duration-[120ms]",
                      isActive
                        ? "h-8 w-11 bg-primary text-primary-foreground"
                        : "h-8 w-8 bg-transparent"
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      className={cn(
                        "shrink-0 transition-all duration-[120ms]",
                        isActive ? "w-5 h-5" : "w-6 h-6"
                      )}
                      strokeWidth={isActive ? 2.2 : 1.9}
                    />
                  </span>

                  {/* Label — muncul hanya saat aktif via CSS transition */}
                  <span
                    className={cn(
                      "font-semibold leading-none truncate max-w-full px-0.5 transition-all duration-[120ms] overflow-hidden text-[10px]",
                      isActive ? "opacity-100 max-h-4" : "opacity-0 max-h-0"
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
