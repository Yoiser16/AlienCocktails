import "server-only";
import type { z } from "zod";
import { indexCatalog } from "@/domains/catalog/catalog.logic";
import { getMenu } from "@/domains/catalog/catalog.repo";
import { PricingError } from "@/domains/pricing/pricing.logic";
import { isOpen } from "@/domains/schedule/schedule.logic";
import { promotionsInEffect } from "@/domains/store/store.logic";
import { getStoreConfig } from "@/domains/store/store.repo";
import { resolveTableToken } from "@/domains/tables/tables.repo";
import { serverEnv } from "@/lib/env";
import { allow } from "@/lib/rate-limit";
import { clientIp, hashIp } from "@/lib/request";
import { toLocalClock } from "@/lib/time";
import { verifyTurnstile } from "@/lib/turnstile";
import { checkoutSchema, quoteRequestSchema, type CheckoutData } from "./checkout.schema";
import { deliveryErrorMessage, pricingErrorMessage } from "./order-errors.logic";
import { EmptyOrderError, quoteOrder, type OrderQuote } from "./order-totals.logic";
import { insertOrder, type NewOrderRow } from "./order.repo";

export type QuoteResult =
  { ok: true; quote: OrderQuote; open: boolean } | { ok: false; error: string };

export type PlaceOrderResult =
  | { ok: true; token: string; number: number }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

// Límites por ventana de 10 minutos.
const WINDOW = 600;
const LIMITS = { ip: 6, phone: 4, table: 8 } as const;

async function quoteContext() {
  const [menu, store] = await Promise.all([getMenu(), getStoreConfig()]);
  const clock = toLocalClock(new Date());
  const env = serverEnv();
  return {
    store,
    open:
      store.orderingEnabled &&
      (env.ORDERING_FORCE_OPEN || isOpen(store.hours, store.closures, clock)),
    ctx: {
      catalog: indexCatalog(menu),
      promotions: promotionsInEffect(store.promotions, clock.date),
      zones: store.zones,
      clock,
    },
  };
}

function quoteOrError(
  input: Parameters<typeof quoteOrder>[0],
  ctx: Parameters<typeof quoteOrder>[1],
): { ok: true; quote: OrderQuote } | { ok: false; error: string } {
  try {
    return { ok: true, quote: quoteOrder(input, ctx) };
  } catch (e) {
    if (e instanceof PricingError)
      return { ok: false, error: pricingErrorMessage(e.code, e.detail) };
    if (e instanceof EmptyOrderError) return { ok: false, error: "Tu pedido está vacío." };
    throw e;
  }
}

/** Cotización para mostrar en el checkout. Mismo motor que la creación del pedido. */
export async function quoteCheckout(raw: unknown): Promise<QuoteResult> {
  const parsed = quoteRequestSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "No pudimos leer tu pedido. Recarga la página." };
  const { ctx, open } = await quoteContext();
  const result = quoteOrError(parsed.data, ctx);
  return result.ok ? { ok: true, quote: result.quote, open } : result;
}

function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

/** Crea un pedido: valida, frena bots y spam, revisa horario, recalcula precios y guarda. */
export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revisa los datos marcados.",
      fieldErrors: fieldErrors(parsed.error),
    };
  }
  const data: CheckoutData = parsed.data;
  const ip = await clientIp();
  const ipHash = hashIp(ip);

  // Desde la mesa el QR firmado ya prueba que la persona está en el local; afuera, Turnstile.
  const table = data.mode === "table" ? await resolveTableToken(data.tableToken) : null;
  if (data.mode === "table" && !table) {
    return {
      ok: false,
      error: "Este código QR ya no es válido. Pide al personal el de tu mesa o pide desde la web.",
    };
  }
  if (data.mode !== "table" && !(await verifyTurnstile(data.turnstileToken, ip))) {
    return { ok: false, error: "No pudimos verificar que no eres un robot. Intenta de nuevo." };
  }

  const limited =
    !(await allow(`order:ip:${ipHash}`, LIMITS.ip, WINDOW)) ||
    ("phone" in data && !(await allow(`order:phone:${data.phone}`, LIMITS.phone, WINDOW))) ||
    (table !== null && !(await allow(`order:table:${table.id}`, LIMITS.table, WINDOW)));
  if (limited) {
    return {
      ok: false,
      error:
        "Recibimos muchos pedidos seguidos desde aquí. Espera unos minutos o escríbenos por WhatsApp.",
    };
  }

  const { store, ctx, open } = await quoteContext();
  if (!open) {
    return {
      ok: false,
      error: "Ahora estamos cerrados. Mira el horario y aterriza cuando abramos.",
    };
  }

  const quoted = quoteOrError(
    {
      mode: data.mode,
      lines: data.lines,
      zoneId: data.mode === "delivery" ? data.zoneId : undefined,
    },
    ctx,
  );
  if (!quoted.ok) return quoted;
  const { quote } = quoted;
  if (quote.delivery && !quote.delivery.ok) {
    return { ok: false, error: deliveryErrorMessage(quote.delivery) };
  }
  if (data.mode === "delivery" && data.payment === "cash" && data.cashTendered !== undefined) {
    if (data.cashTendered > 0 && data.cashTendered < quote.total) {
      return {
        ok: false,
        error: "El valor con el que pagas es menor que el total.",
        fieldErrors: { cashTendered: "Debe ser igual o mayor que el total" },
      };
    }
  }

  const zone = data.mode === "delivery" ? store.zones.find((z) => z.id === data.zoneId) : undefined;
  const pickupAt =
    data.mode === "pickup" ? new Date(Date.now() + store.prepMinutes * 60_000).toISOString() : null;

  const row: NewOrderRow = {
    mode: data.mode,
    table_id: table?.id ?? null,
    customer_name: data.name ?? null,
    phone: "phone" in data ? data.phone : null,
    address: data.mode === "delivery" ? data.address : null,
    neighborhood: data.mode === "delivery" ? data.neighborhood : null,
    address_reference: data.mode === "delivery" ? (data.reference ?? null) : null,
    zone_id: zone?.id ?? null,
    pickup_at: pickupAt,
    notes: data.notes ?? null,
    subtotal: quote.subtotal,
    discount: quote.discount,
    delivery_fee: quote.deliveryFee,
    total: quote.total,
    payment_method: data.payment,
    cash_tendered:
      data.mode === "delivery" && data.payment === "cash" && data.cashTendered
        ? data.cashTendered
        : null,
    ip_hash: ipHash,
    items: quote.lines.map((l) => ({
      product_id: l.productId,
      variant_id: l.variantId,
      category_id: l.categoryId,
      product_name: l.productName,
      variant_name: l.variantName,
      quantity: l.quantity,
      base_price: l.basePrice,
      unit_price: l.unitPrice,
      line_total: l.lineTotal,
      options: l.options.map((o) => ({
        option_id: o.optionId,
        group_name:
          ctx.catalog.get(l.productId)?.optionGroups.find((g) => g.id === o.groupId)?.name ?? "",
        option_name: o.name,
        quantity: o.quantity,
        charge: o.charge,
      })),
    })),
    promotions: quote.promotions.map((p) => ({
      promotion_id: p.promotionId,
      name: p.name,
      discount: p.discount,
    })),
  };

  const created = await insertOrder(row);
  return { ok: true, token: created.token, number: created.number };
}
