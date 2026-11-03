import {
  ArrowUpRight,
  Bike,
  ChefHat,
  CircleSlash,
  Flame,
  QrCode,
  Receipt,
  Store,
  UtensilsCrossed,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { z } from "zod";
import { requireAdmin } from "@/domains/staff/staff.service";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { supabaseAdmin } from "@/lib/supabase/server";
import { toLocalClock } from "@/lib/time";
import { EASE } from "@/ui/form-styles";

/** Inicio del día de hoy en Bogotá (UTC-5, sin horario de verano), como ISO. */
function startOfTodayBogota(): string {
  return new Date(`${toLocalClock(new Date()).date}T00:00:00-05:00`).toISOString();
}

const ACTIVE = ["received", "preparing", "ready", "on_the_way"];

const MODES: [mode: string, label: string, icon: LucideIcon][] = [
  ["delivery", "Domicilio", Bike],
  ["pickup", "Recoger", Store],
  ["table", "Mesa", QrCode],
];

const SHORTCUTS: [href: string, title: string, text: string, icon: LucideIcon][] = [
  [
    "/panel/menu",
    "Menú y agotados",
    "Precios, sabores, toppings y lo que se acabó.",
    UtensilsCrossed,
  ],
  ["/panel/mesas/imprimir", "Imprimir QR", "La hoja con el QR de cada mesa.", QrCode],
  ["/panel/zonas", "Domicilios", "Barrios, costo de envío y pedido mínimo.", Bike],
];

const rise = (i: number): CSSProperties => ({ ["--delay" as string]: `${i * 70}ms` });

export default async function PanelHome() {
  await requireAdmin();
  const { data } = await supabaseAdmin()
    .from("orders")
    .select("status, total, mode")
    .gte("created_at", startOfTodayBogota());
  const orders = z
    .array(z.object({ status: z.string(), total: z.number(), mode: z.string() }))
    .parse(data ?? []);
  const valid = orders.filter((o) => o.status !== "rejected" && o.status !== "cancelled");
  const active = orders.filter((o) => ACTIVE.includes(o.status));
  const sales = valid.reduce((s, o) => s + o.total, 0);
  const stats: [label: string, value: string, icon: LucideIcon, accent?: boolean][] = [
    ["Ventas hoy", formatCOP(sales), Wallet, true],
    ["Pedidos hoy", String(valid.length), Receipt],
    ["Ticket promedio", valid.length ? formatCOP(Math.round(sales / valid.length)) : "—", Flame],
    ["Rechazados o cancelados", String(orders.length - valid.length), CircleSlash],
  ];
  const today = new Intl.DateTimeFormat("es-CO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "America/Bogota",
  }).format(new Date());

  return (
    <div className="space-y-10">
      <header className="rise-in">
        <p className="text-[0.7rem] font-semibold tracking-[0.2em] text-ink-muted uppercase">
          {today}
        </p>
        <h1 className="mt-3 font-display text-4xl leading-none font-black tracking-tight uppercase sm:text-5xl">
          Resumen de hoy
        </h1>
      </header>

      <dl className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([label, value, Icon, accent], i) => (
          <div
            key={label}
            className="panel-card rise-in relative overflow-hidden rounded-[1.75rem] p-6"
            style={rise(i)}
          >
            {accent && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-16 size-48 rounded-full bg-[radial-gradient(closest-side,rgb(0_230_0/0.18),transparent)]"
              />
            )}
            <span className="relative flex items-center justify-between">
              <dt className="text-[0.7rem] font-semibold tracking-[0.18em] text-ink-muted uppercase">
                {label}
              </dt>
              <Icon
                className={cn("size-4", accent ? "text-neon" : "text-ink-muted")}
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </span>
            <dd
              className={cn(
                "relative mt-5 font-display text-3xl leading-none font-black tabular-nums",
                accent && "neon-sign",
              )}
            >
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        {/* Bloque principal: lo que está pasando en la barra ahora mismo. */}
        <section
          aria-labelledby="en-curso"
          className="panel-card rise-in relative overflow-hidden rounded-[1.75rem] p-7 md:p-9"
          style={rise(4)}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-32 -left-24 size-[28rem] rounded-full bg-[radial-gradient(closest-side,rgb(0_230_0/0.1),transparent)]"
          />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <h2
                id="en-curso"
                className="font-display text-sm font-bold tracking-[0.18em] uppercase"
              >
                En curso ahora
              </h2>
              <p className="mt-1 text-sm text-ink-muted">
                Pedidos que la barra todavía no entrega.
              </p>
            </div>
            <span className="flex items-center gap-2 rounded-full px-3 py-1 text-[0.65rem] font-semibold tracking-[0.18em] text-neon uppercase ring-1 ring-neon/30">
              <span className="size-1.5 animate-pulse rounded-full bg-neon" aria-hidden="true" />
              Hoy
            </span>
          </div>
          <p className="relative mt-8 font-display text-7xl leading-none font-black tabular-nums">
            {active.length}
          </p>
          <ul className="relative mt-8 grid grid-cols-3 gap-3">
            {MODES.map(([mode, label, Icon]) => (
              <li key={mode} className="panel-row rounded-2xl p-4">
                <Icon className="size-4 text-neon" strokeWidth={1.5} aria-hidden="true" />
                <span className="mt-3 block font-display text-2xl font-black tabular-nums">
                  {active.filter((o) => o.mode === mode).length}
                </span>
                <span className="text-xs text-ink-muted">{label}</span>
              </li>
            ))}
          </ul>
          <Link
            href="/barra/pedidos"
            className={cn(
              "group relative mt-8 inline-flex items-center gap-4 rounded-full bg-neon py-2 pr-2 pl-6 font-extrabold text-void shadow-neon transition-[transform,background-color] duration-500 hover:bg-alien active:scale-[0.98]",
              EASE,
            )}
          >
            <ChefHat className="size-5" strokeWidth={1.75} aria-hidden="true" />
            Abrir la barra en vivo
            <span
              aria-hidden="true"
              className={cn(
                "flex size-10 items-center justify-center rounded-full bg-void/15 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-px",
                EASE,
              )}
            >
              <ArrowUpRight className="size-5" />
            </span>
          </Link>
        </section>

        <nav aria-label="Accesos rápidos" className="grid gap-5">
          {SHORTCUTS.map(([href, title, text, Icon], i) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "panel-card group rise-in flex items-center gap-5 rounded-[1.75rem] p-6 transition-transform duration-500 hover:-translate-y-0.5",
                EASE,
              )}
              style={rise(5 + i)}
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-neon/[0.06] ring-1 ring-neon/25">
                <Icon className="size-5 text-neon" strokeWidth={1.5} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{title}</span>
                <span className="mt-1 block text-sm text-ink-muted">{text}</span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-full bg-ink/[0.05] ring-1 ring-ink/10 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5",
                  EASE,
                )}
              >
                <ArrowUpRight className="size-4" strokeWidth={1.5} />
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
