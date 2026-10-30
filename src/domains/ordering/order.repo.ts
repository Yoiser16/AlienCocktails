import "server-only";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/server";
import { ORDER_STATUSES } from "./order-status.logic";

export interface NewOrderRow {
  mode: "delivery" | "pickup" | "table";
  table_id: string | null;
  customer_name: string | null;
  phone: string | null;
  address: string | null;
  neighborhood: string | null;
  address_reference: string | null;
  zone_id: string | null;
  pickup_at: string | null;
  notes: string | null;
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  payment_method: "cash" | "transfer";
  cash_tendered: number | null;
  ip_hash: string;
  items: {
    product_id: string;
    variant_id: string;
    category_id: string;
    product_name: string;
    variant_name: string;
    quantity: number;
    base_price: number;
    unit_price: number;
    line_total: number;
    options: {
      option_id: string;
      group_name: string;
      option_name: string;
      quantity: number;
      charge: number;
    }[];
  }[];
  promotions: { promotion_id: string; name: string; discount: number }[];
}

const createdSchema = z.array(
  z.object({ order_id: z.uuid(), order_number: z.coerce.number(), public_token: z.string() }),
);

/** Inserta el pedido completo en una sola transacción (función `create_order`). */
export async function insertOrder(row: NewOrderRow) {
  const { data, error } = await supabaseAdmin().rpc("create_order", { p: row });
  if (error) throw new Error(`No se pudo crear el pedido: ${error.message}`);
  const [created] = createdSchema.parse(data);
  if (!created) throw new Error("create_order no devolvió el pedido");
  return { id: created.order_id, number: created.order_number, token: created.public_token };
}

const trackedSchema = z.object({
  number: z.coerce.number(),
  mode: z.enum(["delivery", "pickup", "table"]),
  status: z.enum(ORDER_STATUSES),
  status_reason: z.string().nullable(),
  customer_name: z.string().nullable(),
  total: z.number(),
  subtotal: z.number(),
  discount: z.number(),
  delivery_fee: z.number(),
  payment_method: z.enum(["cash", "transfer", "wompi"]),
  payment_status: z.string(),
  pickup_at: z.string().nullable(),
  created_at: z.string(),
  dining_tables: z.object({ number: z.number() }).nullable(),
  order_items: z.array(
    z.object({
      product_name: z.string(),
      variant_name: z.string(),
      quantity: z.number(),
      line_total: z.number(),
      sort: z.number(),
      order_item_options: z.array(z.object({ option_name: z.string(), quantity: z.number() })),
    }),
  ),
});

export type TrackedOrder = z.infer<typeof trackedSchema>;

/** Pedido para la página de seguimiento. El token público (128 bits) es la única llave. */
export async function findOrderByToken(token: string): Promise<TrackedOrder | null> {
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const { data, error } = await supabaseAdmin()
    .from("orders")
    .select(
      `number, mode, status, status_reason, customer_name, total, subtotal, discount, delivery_fee,
       payment_method, payment_status, pickup_at, created_at,
       dining_tables ( number ),
       order_items ( product_name, variant_name, quantity, line_total, sort,
         order_item_options ( option_name, quantity ) )`,
    )
    .eq("public_token", token)
    .maybeSingle();
  if (error) throw new Error(`No se pudo leer el pedido: ${error.message}`);
  return data ? trackedSchema.parse(data) : null;
}
