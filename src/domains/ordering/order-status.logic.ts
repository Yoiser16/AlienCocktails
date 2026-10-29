import type { OrderMode } from "@/domains/catalog/catalog.types";

export const ORDER_STATUSES = [
  "received",
  "preparing",
  "ready",
  "on_the_way",
  "delivered",
  "rejected",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  received: "Recibido",
  preparing: "En preparación",
  ready: "Listo",
  on_the_way: "En camino",
  delivered: "Entregado",
  rejected: "Rechazado",
  cancelled: "Cancelado",
};

const TRANSITIONS: Record<OrderStatus, readonly OrderStatus[]> = {
  received: ["preparing", "rejected", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["on_the_way", "delivered", "cancelled"],
  on_the_way: ["delivered", "cancelled"],
  delivered: [],
  rejected: [],
  cancelled: [],
};

/** Transiciones que exigen un motivo visible para el cliente. */
export const REASON_REQUIRED: ReadonlySet<OrderStatus> = new Set(["rejected", "cancelled"]);

export function canTransition(from: OrderStatus, to: OrderStatus, mode: OrderMode): boolean {
  if (!TRANSITIONS[from].includes(to)) return false;
  // "En camino" solo existe en domicilio, y un domicilio listo no se entrega sin salir.
  if (to === "on_the_way") return mode === "delivery";
  if (from === "ready" && to === "delivered") return mode !== "delivery";
  return true;
}

/** Siguiente estado del flujo feliz (el "un toque" de la barra). */
export function nextStatus(from: OrderStatus, mode: OrderMode): OrderStatus | null {
  return (
    TRANSITIONS[from].find((to) => !REASON_REQUIRED.has(to) && canTransition(from, to, mode)) ??
    null
  );
}

export function isTerminal(status: OrderStatus): boolean {
  return TRANSITIONS[status].length === 0;
}

/** Pasos que ve el cliente en el seguimiento, según la modalidad. */
export function trackingSteps(mode: OrderMode): readonly OrderStatus[] {
  return mode === "delivery"
    ? ["received", "preparing", "ready", "on_the_way", "delivered"]
    : ["received", "preparing", "ready", "delivered"];
}
