import "server-only";
import { updateTag } from "next/cache";
import { z } from "zod";
import { CATALOG_TAG } from "@/domains/catalog/catalog.repo";
import { requireOperator } from "@/domains/staff/staff.service";
import { supabaseAdmin } from "@/lib/supabase/server";
import {
  canTransition,
  ORDER_STATUSES,
  REASON_REQUIRED,
  type OrderStatus,
} from "./order-status.logic";

const ACTIVE: OrderStatus[] = ["received", "preparing", "ready", "on_the_way"];

const boardOrderSchema = z.object({
  id: z.uuid(),
  number: z.coerce.number(),
  mode: z.enum(["delivery", "pickup", "table"]),
  status: z.enum(ORDER_STATUSES),
  customer_name: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  neighborhood: z.string().nullable(),
  address_reference: z.string().nullable(),
  notes: z.string().nullable(),
  total: z.number(),
  payment_method: z.enum(["cash", "transfer", "wompi"]),
  payment_status: z.string(),
  cash_tendered: z.number().nullable(),
  pickup_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  dining_tables: z.object({ number: z.number() }).nullable(),
  delivery_zones: z.object({ name: z.string() }).nullable(),
  order_items: z.array(
    z.object({
      product_name: z.string(),
      variant_name: z.string(),
      quantity: z.number(),
      sort: z.number(),
      order_item_options: z.array(
        z.object({ group_name: z.string(), option_name: z.string(), quantity: z.number() }),
      ),
    }),
  ),
});

export type BoardOrder = z.infer<typeof boardOrderSchema>;

export interface Board {
  orders: BoardOrder[];
  warnAfterMinutes: number;
  dangerAfterMinutes: number;
}

/** Pedidos activos para la pantalla de la barra. */
export async function loadBoard(): Promise<Board> {
  await requireOperator();
  const db = supabaseAdmin();
  const [orders, settings] = await Promise.all([
    db
      .from("orders")
      .select(
        `id, number, mode, status, customer_name, phone, address, neighborhood, address_reference,
         notes, total, payment_method, payment_status, cash_tendered, pickup_at, created_at, updated_at,
         dining_tables ( number ), delivery_zones ( name ),
         order_items ( product_name, variant_name, quantity, sort,
           order_item_options ( group_name, option_name, quantity ) )`,
      )
      .in("status", ACTIVE)
      .order("created_at", { ascending: true })
      .limit(200),
    db.from("settings").select("warn_after_minutes, danger_after_minutes").single(),
  ]);
  if (orders.error) throw new Error(`No se pudo leer el tablero: ${orders.error.message}`);
  return {
    orders: z.array(boardOrderSchema).parse(orders.data),
    warnAfterMinutes: settings.data?.warn_after_minutes ?? 10,
    dangerAfterMinutes: settings.data?.danger_after_minutes ?? 20,
  };
}

export type ActionResult = { ok: true } | { ok: false; error: string };

const changeSchema = z.object({
  orderId: z.uuid(),
  to: z.enum(ORDER_STATUSES),
  reason: z.string().trim().max(200).optional(),
});

/** Cambia el estado de un pedido. Si otra persona ya lo movió, no pisa su cambio. */
export async function changeOrderStatus(raw: unknown): Promise<ActionResult> {
  const op = await requireOperator();
  const parsed = changeSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };
  const { orderId, to, reason } = parsed.data;

  const db = supabaseAdmin();
  const { data: order } = await db
    .from("orders")
    .select("status, mode")
    .eq("id", orderId)
    .maybeSingle<{ status: OrderStatus; mode: "delivery" | "pickup" | "table" }>();
  if (!order) return { ok: false, error: "El pedido no existe." };
  if (!canTransition(order.status, to, order.mode)) {
    return { ok: false, error: "Ese cambio de estado no es posible." };
  }
  if (REASON_REQUIRED.has(to) && (!reason || reason.length < 3)) {
    return { ok: false, error: "Escribe el motivo para el cliente." };
  }

  const { data: updated, error } = await db
    .from("orders")
    .update({ status: to, status_reason: REASON_REQUIRED.has(to) ? reason : null })
    .eq("id", orderId)
    .eq("status", order.status)
    .select("id");
  if (error) throw new Error(`No se pudo actualizar el pedido: ${error.message}`);
  if (!updated?.length) return { ok: false, error: "Alguien más ya movió este pedido." };

  await db.from("order_events").insert({
    order_id: orderId,
    from_status: order.status,
    to_status: to,
    staff_id: op.id,
    reason: reason ?? null,
  });
  return { ok: true };
}

/** Marca como pagada una transferencia después de revisar el comprobante. */
export async function markOrderPaid(orderId: string): Promise<ActionResult> {
  await requireOperator();
  if (!z.uuid().safeParse(orderId).success) return { ok: false, error: "Datos inválidos." };
  const db = supabaseAdmin();
  const [a, b] = await Promise.all([
    db.from("payments").update({ status: "paid" }).eq("order_id", orderId),
    db.from("orders").update({ payment_status: "paid" }).eq("id", orderId),
  ]);
  if (a.error ?? b.error) return { ok: false, error: "No se pudo marcar el pago." };
  return { ok: true };
}

/** Enlace temporal (5 min) al comprobante de transferencia. */
export async function paymentProofUrl(orderId: string): Promise<string | null> {
  await requireOperator();
  if (!z.uuid().safeParse(orderId).success) return null;
  const db = supabaseAdmin();
  const { data } = await db
    .from("payments")
    .select("proof_path")
    .eq("order_id", orderId)
    .not("proof_path", "is", null)
    .maybeSingle<{ proof_path: string }>();
  if (!data) return null;
  const signed = await db.storage.from("payment-proofs").createSignedUrl(data.proof_path, 300);
  return signed.data?.signedUrl ?? null;
}

// ── Agotados ──

export interface AvailabilityItem {
  kind: "product" | "variant" | "option";
  id: string;
  name: string;
  available: boolean;
}

export interface AvailabilityGroup {
  product: AvailabilityItem;
  category: string;
  children: AvailabilityItem[];
}

const availabilitySchema = z.array(
  z.object({
    id: z.uuid(),
    name: z.string(),
    available: z.boolean(),
    sort: z.number(),
    categories: z.object({ name: z.string(), sort: z.number() }),
    product_variants: z.array(z.object({ id: z.uuid(), name: z.string(), available: z.boolean() })),
    option_groups: z.array(
      z.object({
        name: z.string(),
        options: z.array(z.object({ id: z.uuid(), name: z.string(), available: z.boolean() })),
      }),
    ),
  }),
);

/** Todo lo que se puede marcar agotado, agrupado por producto. */
export async function loadAvailability(): Promise<AvailabilityGroup[]> {
  await requireOperator();
  const { data, error } = await supabaseAdmin()
    .from("products")
    .select(
      `id, name, available, sort, categories ( name, sort ),
       product_variants ( id, name, available ),
       option_groups ( name, options ( id, name, available ) )`,
    )
    .eq("active", true);
  if (error) throw new Error(error.message);
  return availabilitySchema
    .parse(data)
    .sort((a, b) => a.categories.sort - b.categories.sort || a.sort - b.sort)
    .map((p) => ({
      product: { kind: "product", id: p.id, name: p.name, available: p.available },
      category: p.categories.name,
      children: [
        ...(p.product_variants.length > 1
          ? p.product_variants.map((v) => ({
              kind: "variant" as const,
              id: v.id,
              name: v.name,
              available: v.available,
            }))
          : []),
        ...p.option_groups.flatMap((g) =>
          g.options.map((o) => ({
            kind: "option" as const,
            id: o.id,
            name: `${o.name} (${g.name.toLowerCase()})`,
            available: o.available,
          })),
        ),
      ],
    }));
}

const TABLE_BY_KIND = {
  product: "products",
  variant: "product_variants",
  option: "options",
} as const;

const availabilityChange = z.object({
  kind: z.enum(["product", "variant", "option"]),
  id: z.uuid(),
  available: z.boolean(),
});

/** Marca algo como agotado / disponible. La carta pública se actualiza al instante. */
export async function setAvailability(raw: unknown): Promise<ActionResult> {
  await requireOperator();
  const parsed = availabilityChange.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Datos inválidos." };
  const { kind, id, available } = parsed.data;
  const { error } = await supabaseAdmin()
    .from(TABLE_BY_KIND[kind])
    .update({ available })
    .eq("id", id);
  if (error) return { ok: false, error: "No se pudo guardar." };
  updateTag(CATALOG_TAG);
  return { ok: true };
}
