"use client";

import {
  ArrowLeft,
  Bell,
  BellOff,
  Bike,
  LogOut,
  PackageX,
  QrCode,
  Store,
  Wifi,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import type {
  ActionResult,
  AvailabilityGroup,
  Board,
  BoardOrder,
} from "@/domains/ordering/kitchen.service";
import {
  nextStatus,
  REASON_REQUIRED,
  type OrderStatus,
} from "@/domains/ordering/order-status.logic";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { formatPhone } from "@/lib/phone";
import { supabaseBrowserSession } from "@/lib/supabase/browser-session";
import { Button } from "@/ui/button";
import { AvailabilityPanel } from "./availability-panel";
import { useAlertSound, useWakeLock } from "./use-alert-sound";

export interface BoardActions {
  load: () => Promise<Board>;
  change: (input: { orderId: string; to: OrderStatus; reason?: string }) => Promise<ActionResult>;
  markPaid: (orderId: string) => Promise<ActionResult>;
  proofUrl: (orderId: string) => Promise<string | null>;
  loadAvailability: () => Promise<AvailabilityGroup[]>;
  setAvailability: (input: {
    kind: string;
    id: string;
    available: boolean;
  }) => Promise<ActionResult>;
  logout: () => Promise<void>;
}

const COLUMNS: { status: OrderStatus; title: string }[] = [
  { status: "received", title: "Nuevos" },
  { status: "preparing", title: "Preparando" },
  { status: "ready", title: "Listos" },
  { status: "on_the_way", title: "En camino" },
];

const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  preparing: "Aceptar y preparar",
  ready: "Marcar listo",
  on_the_way: "Salió a domicilio",
  delivered: "Entregado",
};

const MODE = {
  delivery: { label: "Domicilio", Icon: Bike, tube: "#00e600" },
  pickup: { label: "Recoger", Icon: Store, tube: "#ffc83d" },
  table: { label: "Mesa", Icon: QrCode, tube: "#ff4fd8" },
} as const;

type Filter = "all" | BoardOrder["mode"];

const POLL_MS = 30_000;

export function KitchenBoard({
  initial,
  operatorName,
  canOpenPanel,
  actions,
}: {
  initial: Board;
  operatorName: string;
  /** El administrador ve un atajo para volver al panel. */
  canOpenPanel: boolean;
  actions: BoardActions;
}) {
  const [board, setBoard] = useState(initial);
  const [filter, setFilter] = useState<Filter>("all");
  const [tableFilter, setTableFilter] = useState<number | null>(null);
  const [live, setLive] = useState<"connecting" | "live" | "offline">("connecting");
  const [now, setNow] = useState(() => Date.now());
  const [showAvailability, setShowAvailability] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const refresh = useCallback(() => {
    actions.load().then(setBoard, () => setLive("offline"));
  }, [actions]);

  // Tiempo real (canal privado "kitchen") + consulta de respaldo + reloj de espera.
  useEffect(() => {
    const supabase = supabaseBrowserSession();
    let channel: ReturnType<typeof supabase.channel> | null = null;
    void supabase.realtime.setAuth().then(() => {
      channel = supabase
        .channel("kitchen", { config: { private: true } })
        .on("broadcast", { event: "*" }, refresh)
        .subscribe((status) => {
          setLive(
            status === "SUBSCRIBED" ? "live" : status === "CLOSED" ? "offline" : "connecting",
          );
          if (status === "SUBSCRIBED") refresh();
        });
    });
    const poll = setInterval(refresh, POLL_MS);
    const clock = setInterval(() => setNow(Date.now()), 30_000);
    const offline = () => setLive("offline");
    const online = () => refresh();
    window.addEventListener("offline", offline);
    window.addEventListener("online", online);
    return () => {
      clearInterval(poll);
      clearInterval(clock);
      window.removeEventListener("offline", offline);
      window.removeEventListener("online", online);
      if (channel) void supabase.removeChannel(channel);
    };
  }, [refresh]);

  useWakeLock();
  const pendingNew = board.orders.some((o) => o.status === "received");
  const sound = useAlertSound(pendingNew);

  const visible = useMemo(
    () =>
      board.orders.filter(
        (o) =>
          (filter === "all" || o.mode === filter) &&
          (tableFilter === null || o.dining_tables?.number === tableFilter),
      ),
    [board.orders, filter, tableFilter],
  );
  const tables = useMemo(
    () =>
      [
        ...new Set(
          board.orders.map((o) => o.dining_tables?.number).filter((n): n is number => !!n),
        ),
      ].sort((a, b) => a - b),
    [board.orders],
  );

  const run = async (promise: Promise<ActionResult>) => {
    const r = await promise;
    if (!r.ok) setToast(r.error);
    refresh();
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 bg-void/95 px-4 py-3 shadow-[0_1px_0_rgb(0_230_0/0.35)]">
        {canOpenPanel && (
          <Link
            href="/panel"
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-bold text-ink-muted ring-1 ring-ink/15 transition-colors hover:text-ink hover:ring-ink/35"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Panel
          </Link>
        )}
        <h1 className="font-display text-xl font-black uppercase">Barra</h1>
        <span className="text-sm text-ink-muted">{operatorName}</span>
        <span
          className={cn(
            "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold",
            live === "live"
              ? "text-neon"
              : live === "offline"
                ? "bg-danger/20 text-danger"
                : "text-warn",
          )}
          role="status"
        >
          {live === "offline" ? (
            <WifiOff className="size-4" aria-hidden="true" />
          ) : (
            <Wifi className="size-4" aria-hidden="true" />
          )}
          {live === "live" ? "En vivo" : live === "offline" ? "Sin conexión" : "Conectando…"}
        </span>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {(["all", "delivery", "pickup", "table"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              aria-pressed={filter === f}
              className={cn(
                "rounded-full px-3 py-2 text-sm font-bold ring-1 ring-ink/15",
                filter === f && "bg-neon text-void ring-neon",
              )}
            >
              {f === "all" ? "Todos" : MODE[f].label}
            </button>
          ))}
          {tables.length > 0 && (
            <select
              aria-label="Filtrar por mesa"
              className="rounded-full bg-surface px-3 py-2 text-sm font-bold ring-1 ring-ink/15"
              value={tableFilter ?? ""}
              onChange={(e) => setTableFilter(e.target.value ? Number(e.target.value) : null)}
            >
              <option value="">Todas las mesas</option>
              {tables.map((t) => (
                <option key={t} value={t}>
                  Mesa {t}
                </option>
              ))}
            </select>
          )}
          <Button size="sm" variant="secondary" onClick={() => setShowAvailability(true)}>
            <PackageX /> Agotados
          </Button>
          <Button
            size="sm"
            variant={sound.enabled ? "secondary" : "primary"}
            onClick={sound.enable}
          >
            {sound.enabled ? <Bell /> : <BellOff />}
            {sound.enabled ? "Sonido activo" : "Activar sonido"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void actions.logout()}
            aria-label="Salir"
          >
            <LogOut />
          </Button>
        </div>
      </header>

      {toast && (
        <p
          role="alert"
          className="mx-4 mt-3 rounded-xl bg-danger/15 px-4 py-2 text-sm font-semibold text-danger"
        >
          {toast}{" "}
          <button type="button" className="underline" onClick={() => setToast(null)}>
            Cerrar
          </button>
        </p>
      )}

      <div className="grid flex-1 gap-4 p-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const orders = visible.filter((o) => o.status === col.status);
          return (
            <section key={col.status} aria-labelledby={`col-${col.status}`} className="min-w-0">
              <h2 id={`col-${col.status}`} className="flex items-center gap-2 font-extrabold">
                {col.title}
                <span className="rounded-full bg-surface px-2 text-sm tabular-nums">
                  {orders.length}
                </span>
              </h2>
              <ul className="mt-3 space-y-3">
                {orders.map((o) => (
                  <OrderCard
                    key={o.id}
                    order={o}
                    now={now}
                    warn={board.warnAfterMinutes}
                    danger={board.dangerAfterMinutes}
                    actions={actions}
                    run={run}
                  />
                ))}
                {orders.length === 0 && <li className="text-sm text-ink-muted">Nada por aquí.</li>}
              </ul>
            </section>
          );
        })}
      </div>

      {showAvailability && (
        <AvailabilityPanel
          load={actions.loadAvailability}
          save={actions.setAvailability}
          onClose={() => setShowAvailability(false)}
        />
      )}
    </div>
  );
}

const REASONS = [
  "Se nos agotó un producto del pedido",
  "No llegamos a esa dirección",
  "No pudimos confirmar los datos",
  "Estamos cerrando por hoy",
];

function OrderCard({
  order,
  now,
  warn,
  danger,
  actions,
  run,
}: {
  order: BoardOrder;
  now: number;
  warn: number;
  danger: number;
  actions: BoardActions;
  run: (p: Promise<ActionResult>) => Promise<void>;
}) {
  const [pending, start] = useTransition();
  const [ending, setEnding] = useState<OrderStatus | null>(null);
  const [reason, setReason] = useState("");
  const minutes = Math.max(0, Math.floor((now - new Date(order.created_at).getTime()) / 60_000));
  const next = nextStatus(order.status, order.mode);
  const mode = MODE[order.mode];
  const endTo: OrderStatus = order.status === "received" ? "rejected" : "cancelled";
  const change = order.cash_tendered ? order.cash_tendered - order.total : null;

  return (
    <li
      className="rounded-2xl bg-surface/90 p-4 neon-tube"
      style={{ ["--tube" as string]: mode.tube }}
      data-order={order.number}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display text-2xl font-black">#{order.number}</p>
          <p className="flex items-center gap-1.5 text-sm font-bold" style={{ color: mode.tube }}>
            <mode.Icon className="size-4" aria-hidden="true" />
            {order.mode === "table" ? `Mesa ${order.dining_tables?.number ?? "?"}` : mode.label}
          </p>
        </div>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-sm font-extrabold tabular-nums",
            minutes >= danger
              ? "bg-danger text-void"
              : minutes >= warn
                ? "bg-warn text-void"
                : "bg-ink/10",
          )}
          title="Minutos desde que llegó"
        >
          {minutes} min
        </span>
      </div>

      {(order.customer_name || order.phone) && (
        <p className="mt-2 text-sm">
          <span className="font-bold">{order.customer_name}</span>
          {order.phone && (
            <a href={`tel:${order.phone}`} className="ml-2 text-ink-muted underline">
              {formatPhone(order.phone)}
            </a>
          )}
        </p>
      )}
      {order.mode === "delivery" && (
        <p className="mt-1 text-sm text-ink-muted">
          {order.address}, {order.neighborhood}
          {order.delivery_zones && ` (${order.delivery_zones.name})`}
          {order.address_reference && `. ${order.address_reference}`}
        </p>
      )}

      <ul className="mt-3 space-y-2 border-t border-ink/10 pt-3">
        {[...order.order_items]
          .sort((a, b) => a.sort - b.sort)
          .map((item, i) => (
            <li key={i}>
              <p className="text-lg leading-tight font-extrabold">
                {item.quantity}× {item.product_name}{" "}
                <span className="text-base font-bold text-ink-muted">{item.variant_name}</span>
              </p>
              {item.order_item_options.length > 0 && (
                <p className="text-sm text-lime">
                  {item.order_item_options
                    .map((x) =>
                      x.quantity > 1 ? `${x.option_name} ×${x.quantity}` : x.option_name,
                    )
                    .join(", ")}
                </p>
              )}
            </li>
          ))}
      </ul>
      {order.notes && (
        <p className="mt-3 rounded-lg bg-warn/15 px-3 py-2 text-sm font-semibold text-warn">
          “{order.notes}”
        </p>
      )}

      <PaymentLine order={order} change={change} actions={actions} run={run} />

      {ending ? (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-bold">
            {endTo === "rejected" ? "¿Por qué lo rechazas?" : "¿Por qué lo cancelas?"}
          </p>
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-ink/20",
                  reason === r && "bg-ink text-void",
                )}
              >
                {r}
              </button>
            ))}
          </div>
          <input
            aria-label="Motivo para el cliente"
            className="w-full rounded-xl bg-void px-3 py-2 text-sm ring-1 ring-ink/15"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={200}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              className="bg-danger text-void hover:bg-danger"
              disabled={pending || reason.trim().length < 3}
              onClick={() =>
                start(() => run(actions.change({ orderId: order.id, to: endTo, reason })))
              }
            >
              Confirmar
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEnding(null)}>
              Volver
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-stretch gap-1">
          {/* Columnas angostas en tablet: la acción principal ocupa todo el ancho y la secundaria va
              debajo, más discreta, para no partir los textos ni tocarla por error. */}
          {next && (
            <Button
              size="lg"
              className="w-full"
              disabled={pending}
              onClick={() => start(() => run(actions.change({ orderId: order.id, to: next })))}
            >
              {pending ? "…" : NEXT_LABEL[next]}
            </Button>
          )}
          {REASON_REQUIRED.has(endTo) && (
            <Button
              size="sm"
              variant="ghost"
              className="self-end text-ink-muted"
              disabled={pending}
              onClick={() => setEnding(endTo)}
            >
              {endTo === "rejected" ? "Rechazar" : "Cancelar"}
            </Button>
          )}
        </div>
      )}
    </li>
  );
}

function PaymentLine({
  order,
  change,
  actions,
  run,
}: {
  order: BoardOrder;
  change: number | null;
  actions: BoardActions;
  run: (p: Promise<ActionResult>) => Promise<void>;
}) {
  const [pending, start] = useTransition();
  if (order.payment_method === "cash") {
    return (
      <p className="mt-3 text-sm">
        <span className="font-bold">{formatCOP(order.total)}</span>{" "}
        <span className="text-ink-muted">
          en efectivo
          {order.cash_tendered && change !== null && change >= 0
            ? `: paga con ${formatCOP(order.cash_tendered)}, lleva cambio de ${formatCOP(change)}`
            : ""}
        </span>
      </p>
    );
  }
  const paid = order.payment_status === "paid";
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
      <span className="font-bold">{formatCOP(order.total)}</span>
      <span
        className={cn(
          "rounded-full px-2 py-0.5 text-xs font-bold",
          paid ? "bg-neon text-void" : "bg-warn/20 text-warn",
        )}
      >
        {paid
          ? "Transferencia verificada"
          : order.payment_status === "pending_verification"
            ? "Revisar comprobante"
            : "Transferencia sin comprobante"}
      </span>
      {order.payment_status === "pending_verification" && (
        <button
          type="button"
          className="font-bold underline"
          onClick={() =>
            actions.proofUrl(order.id).then((url) => url && window.open(url, "_blank", "noopener"))
          }
        >
          Ver comprobante
        </button>
      )}
      {!paid && (
        <button
          type="button"
          className="font-bold text-neon underline"
          disabled={pending}
          onClick={() => start(() => run(actions.markPaid(order.id)))}
        >
          Marcar pagado
        </button>
      )}
    </div>
  );
}
