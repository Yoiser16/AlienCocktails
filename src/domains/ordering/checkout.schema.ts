import { z } from "zod";
import { normalizeMobile } from "@/lib/phone";
import { MAX_LINE_QUANTITY } from "@/domains/pricing/pricing.logic";
import { MAX_ORDER_LINES } from "./order-totals.logic";

export const cartLineSchema = z.object({
  productId: z.uuid(),
  variantId: z.uuid(),
  quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY),
  selections: z
    .array(
      z.object({ optionId: z.uuid(), quantity: z.number().int().min(1).max(MAX_LINE_QUANTITY) }),
    )
    .max(20),
});

const lines = z
  .array(cartLineSchema)
  .min(1, "Tu pedido está vacío")
  .max(MAX_ORDER_LINES, "Son demasiados productos para un solo pedido");

const name = z.string().trim().min(2, "Escribe tu nombre").max(60, "El nombre es muy largo");

const phone = z
  .string()
  .trim()
  .transform((v, ctx) => {
    const normalized = normalizeMobile(v);
    if (!normalized) {
      ctx.addIssue({
        code: "custom",
        message: "Escribe un celular de 10 dígitos que empiece por 3",
      });
      return z.NEVER;
    }
    return normalized;
  });

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

const common = {
  lines,
  notes: optionalText(280),
  consent: z.literal(true, "Debes aceptar el tratamiento de datos para hacer el pedido"),
  turnstileToken: z.string().max(4096).optional(),
};

export const PAYMENT_METHODS = ["cash", "transfer"] as const;
export type CheckoutPaymentMethod = (typeof PAYMENT_METHODS)[number];

export const checkoutSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("delivery"),
    ...common,
    name,
    phone,
    zoneId: z.uuid("Elige tu barrio"),
    neighborhood: z.string().trim().min(2, "Escribe tu barrio").max(60),
    address: z.string().trim().min(5, "Escribe la dirección completa").max(120),
    reference: optionalText(120),
    payment: z.enum(PAYMENT_METHODS),
    /** Con cuánto paga en efectivo, para llevar el cambio. */
    cashTendered: z.number().int().min(0).max(1_000_000).optional(),
  }),
  z.object({
    mode: z.literal("pickup"),
    ...common,
    name,
    phone,
    payment: z.enum(PAYMENT_METHODS),
  }),
  z.object({
    mode: z.literal("table"),
    ...common,
    name: optionalText(60),
    tableToken: z.string().min(1).max(200),
    payment: z.enum(PAYMENT_METHODS),
  }),
]);

export type CheckoutInput = z.input<typeof checkoutSchema>;
export type CheckoutData = z.output<typeof checkoutSchema>;

export const quoteRequestSchema = z.object({
  mode: z.enum(["delivery", "pickup", "table"]),
  lines,
  zoneId: z.uuid().optional(),
});

export type QuoteRequest = z.input<typeof quoteRequestSchema>;
