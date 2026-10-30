import { z } from "zod";

const hhmm = z
  .string()
  .regex(/^\d{2}:\d{2}(:\d{2})?$/)
  .transform((t) => t.slice(0, 5));

const weekday = z.number().int().min(0).max(6);

export const transferAccountSchema = z.object({
  provider: z.string(),
  number: z.string(),
  holder: z.string(),
});

export const settingsRowSchema = z.object({
  business_name: z.string(),
  whatsapp: z.string(),
  instagram: z.string(),
  address: z.string(),
  transfer_accounts: z.array(transferAccountSchema),
  prep_minutes: z.number().int().positive(),
  ordering_enabled: z.boolean(),
});

export const businessHoursRowSchema = z.object({
  weekday,
  opens: hhmm,
  closes: hhmm,
});

export const closureRowSchema = z.object({ date: z.string() });

export const deliveryZoneRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  neighborhoods: z.array(z.string()),
  fee: z.number().int().nonnegative(),
  min_order: z.number().int().nonnegative(),
  eta_minutes: z.number().int().positive(),
  active: z.boolean(),
  sort: z.number().int(),
});

export const promotionRowSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  description: z.string().nullable(),
  type: z.literal("bogo"),
  weekdays: z.array(weekday),
  category_ids: z.array(z.uuid()),
  variant_ids: z.array(z.uuid()).nullable(),
  starts_on: z.string().nullable(),
  ends_on: z.string().nullable(),
});

export type TransferAccount = z.infer<typeof transferAccountSchema>;
