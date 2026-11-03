import "server-only";
import { supabaseAdmin } from "@/lib/supabase/server";
import { allow } from "@/lib/rate-limit";
import { clientIp, hashIp } from "@/lib/request";
import type { OrderStatus } from "./order-status.logic";
import { findOrderByToken, type TrackedOrder } from "./order.repo";

export interface TrackingView {
  number: number;
  mode: TrackedOrder["mode"];
  status: OrderStatus;
  reason: string | null;
  tableNumber: number | null;
  customerName: string | null;
  pickupAt: string | null;
  createdAt: string;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  paymentMethod: TrackedOrder["payment_method"];
  paymentStatus: string;
  items: { name: string; detail: string; quantity: number; total: number }[];
}

export function toTrackingView(o: TrackedOrder): TrackingView {
  return {
    number: o.number,
    mode: o.mode,
    status: o.status,
    reason: o.status_reason,
    tableNumber: o.dining_tables?.number ?? null,
    customerName: o.customer_name,
    pickupAt: o.pickup_at,
    createdAt: o.created_at,
    subtotal: o.subtotal,
    discount: o.discount,
    deliveryFee: o.delivery_fee,
    total: o.total,
    paymentMethod: o.payment_method,
    paymentStatus: o.payment_status,
    items: [...o.order_items]
      .sort((a, b) => a.sort - b.sort)
      .map((i) => ({
        name: i.product_name,
        detail: [
          i.variant_name,
          ...i.order_item_options.map((x) =>
            x.quantity > 1 ? `${x.option_name} ×${x.quantity}` : x.option_name,
          ),
        ].join(", "),
        quantity: i.quantity,
        total: i.line_total,
      })),
  };
}

export async function getTracking(token: string): Promise<TrackingView | null> {
  const order = await findOrderByToken(token);
  return order ? toTrackingView(order) : null;
}

const PROOF_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/heic": "heic",
};
// El navegador la comprime antes; coincide con el límite de las acciones (next.config.ts).
const MAX_PROOF_BYTES = 4 * 1024 * 1024;

export type ProofResult = { ok: true } | { ok: false; error: string };

/** Sube el comprobante de transferencia al bucket privado y deja el pago "por verificar". */
export async function uploadPaymentProof(token: string, file: File | null): Promise<ProofResult> {
  if (!/^[0-9a-f]{32}$/.test(token)) return { ok: false, error: "Pedido no encontrado." };
  if (!file || file.size === 0) return { ok: false, error: "Elige la foto del comprobante." };
  const ext = PROOF_TYPES[file.type];
  if (!ext) return { ok: false, error: "Sube una imagen JPG, PNG, WEBP o HEIC." };
  if (file.size > MAX_PROOF_BYTES)
    return { ok: false, error: "La imagen pesa más de 4 MB. Toma una captura del comprobante." };
  if (!(await allow(`proof:${hashIp(await clientIp())}`, 6, 600))) {
    return { ok: false, error: "Demasiados intentos. Espera unos minutos." };
  }

  const db = supabaseAdmin();
  const { data: order, error } = await db
    .from("orders")
    .select("id, payment_method, payment_status")
    .eq("public_token", token)
    .maybeSingle<{ id: string; payment_method: string; payment_status: string }>();
  if (error) throw new Error(`No se pudo leer el pedido: ${error.message}`);
  if (!order || order.payment_method !== "transfer") {
    return { ok: false, error: "Este pedido no es por transferencia." };
  }
  if (order.payment_status === "paid") return { ok: false, error: "Este pago ya fue verificado." };

  const path = `${order.id}/${Date.now()}.${ext}`;
  const upload = await db.storage
    .from("payment-proofs")
    .upload(path, file, { contentType: file.type, upsert: false });
  if (upload.error) throw new Error(`No se pudo guardar el comprobante: ${upload.error.message}`);

  const [payments, orders] = await Promise.all([
    db
      .from("payments")
      .update({ proof_path: path, status: "pending_verification" })
      .eq("order_id", order.id),
    db.from("orders").update({ payment_status: "pending_verification" }).eq("id", order.id),
  ]);
  if (payments.error ?? orders.error) {
    throw new Error("No se pudo registrar el comprobante");
  }
  return { ok: true };
}
