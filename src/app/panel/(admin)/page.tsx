import Link from "next/link";
import { z } from "zod";
import { requireAdmin } from "@/domains/staff/staff.service";
import { formatCOP } from "@/lib/money";
import { supabaseAdmin } from "@/lib/supabase/server";
import { toLocalClock } from "@/lib/time";

/** Inicio del día de hoy en Bogotá (UTC-5, sin horario de verano), como ISO. */
function startOfTodayBogota(): string {
  return new Date(`${toLocalClock(new Date()).date}T00:00:00-05:00`).toISOString();
}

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
  const active = orders.filter((o) =>
    ["received", "preparing", "ready", "on_the_way"].includes(o.status),
  );
  const stats = [
    ["Pedidos hoy", String(valid.length)],
    ["Ventas hoy", formatCOP(valid.reduce((s, o) => s + o.total, 0))],
    ["En curso ahora", String(active.length)],
    ["Rechazados o cancelados", String(orders.length - valid.length)],
  ];
  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-black uppercase">Resumen de hoy</h1>
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl bg-surface/80 p-5 ring-1 ring-ink/10">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="mt-1 font-display text-3xl font-black tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-3">
        <Link
          href="/barra/pedidos"
          className="rounded-full bg-neon px-5 py-3 font-extrabold text-void"
        >
          Abrir la barra
        </Link>
        <Link
          href="/panel/menu"
          className="rounded-full px-5 py-3 font-extrabold ring-1 ring-ink/20"
        >
          Editar el menú
        </Link>
        <Link
          href="/panel/mesas/imprimir"
          className="rounded-full px-5 py-3 font-extrabold ring-1 ring-ink/20"
        >
          Imprimir QR de mesas
        </Link>
      </div>
    </div>
  );
}
