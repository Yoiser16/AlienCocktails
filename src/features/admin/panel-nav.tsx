"use client";

import {
  Bike,
  CalendarClock,
  ChefHat,
  LayoutDashboard,
  QrCode,
  Settings,
  UtensilsCrossed,
  Users,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { EASE } from "@/ui/form-styles";

const NAV: [href: string, label: string, icon: LucideIcon][] = [
  ["/panel", "Resumen", LayoutDashboard],
  ["/barra/pedidos", "Barra en vivo", ChefHat],
  ["/panel/menu", "Menú", UtensilsCrossed],
  ["/panel/horario", "Horario", CalendarClock],
  ["/panel/zonas", "Domicilios", Bike],
  ["/panel/mesas", "Mesas y QR", QrCode],
  ["/panel/personal", "Personal", Users],
  ["/panel/ajustes", "Ajustes", Settings],
];

const isActive = (pathname: string, href: string) =>
  href === "/panel" ? pathname === "/panel" : pathname.startsWith(href);

/** Navegación del panel: lista vertical en la barra lateral, cápsulas con scroll en celular. */
export function PanelNav({ layout }: { layout: "sidebar" | "bar" }) {
  return <NavList layout={layout} pathname={usePathname()} />;
}

/** La lista en sí; sin pathname (mientras se resuelve la ruta) no marca ninguna activa. */
export function NavList({ layout, pathname }: { layout: "sidebar" | "bar"; pathname: string }) {
  if (layout === "bar") {
    return (
      <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 pb-3">
        {NAV.map(([href, label, Icon]) => {
          const active = isActive(pathname, href);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold whitespace-nowrap ring-1 transition-colors",
                  active
                    ? "bg-neon/10 text-ink ring-neon/40"
                    : "text-ink-muted ring-ink/10 hover:text-ink",
                )}
              >
                <Icon className="size-4" strokeWidth={1.5} aria-hidden="true" />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="space-y-1">
      {NAV.map(([href, label, Icon]) => {
        const active = isActive(pathname, href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-[background-color,color] duration-500",
                EASE,
                active
                  ? "bg-neon/[0.08] text-ink"
                  : "text-ink-muted hover:bg-ink/[0.04] hover:text-ink",
              )}
            >
              {/* Tubo de neón que marca la sección activa. */}
              <span
                aria-hidden="true"
                className={cn(
                  "absolute inset-y-2 left-0 w-[3px] rounded-full bg-neon shadow-[0_0_10px_var(--color-neon)] transition-opacity duration-500",
                  active ? "opacity-100" : "opacity-0",
                )}
              />
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-xl ring-1 transition-colors",
                  active ? "bg-neon/10 ring-neon/40" : "bg-ink/[0.03] ring-ink/10",
                )}
              >
                <Icon
                  className={cn(
                    "size-4",
                    active ? "text-neon" : "text-ink-muted group-hover:text-ink",
                  )}
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
              </span>
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
