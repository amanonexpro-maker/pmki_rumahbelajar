"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ICON_MAP } from "@/config/icons";
import { cn } from "@/lib/cn";

interface BottomNavItem {
  readonly label: string;
  readonly href: string;
  readonly iconKey: "beranda" | "program" | "kabar" | "kontak";
}

const BOTTOM_NAV_ITEMS: readonly BottomNavItem[] = [
  { label: "Beranda", href: "/", iconKey: "beranda" },
  { label: "Program", href: "/program", iconKey: "program" },
  { label: "Kabar", href: "/kabar", iconKey: "kabar" },
  { label: "Kontak", href: "/kontak", iconKey: "kontak" },
] as const;

/**
 * Public Bottom Navigation Bar (Clean Native Editorial, UI-UX §30–31, 03 §9).
 * - Docked solid bar di tepi bawah (tanpa floating gimmick), menghormati safe-area.
 * - Active indicator: kapsul lembut `bg-primary-soft` hanya di belakang ikon aktif.
 * - 4 item kanonik setara: [Beranda] [Program] [Kabar] [Kontak].
 * - Touch target >= 44px, menggunakan ICON_MAP (anti-drift).
 */
export function PublicBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi cepat situs publik"
      className="fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-border-subtle pb-[max(env(safe-area-inset-bottom,0px),12px)] md:hidden"
    >
      <ul className="flex h-16 items-stretch justify-around px-2">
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
                  "flex h-full min-h-[44px] w-full flex-col items-center justify-center gap-0.5 py-1.5 text-[11px] transition-colors duration-150 focus-ring rounded-xs",
                  isActive
                    ? "font-semibold text-foreground"
                    : "font-normal text-muted-foreground hover:text-foreground"
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-pill transition-colors duration-150",
                    isActive
                      ? "bg-primary-soft text-primary"
                      : "bg-transparent text-muted-foreground"
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className="w-5 h-5 shrink-0"
                    strokeWidth={isActive ? 2.2 : 1.9}
                  />
                </span>
                <span className="truncate max-w-full px-1 leading-tight">
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
