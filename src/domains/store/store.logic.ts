import type { DeliveryZone } from "@/domains/delivery/delivery.logic";
import type { Promotion } from "@/domains/promotions/promotions.logic";
import type { BusinessHours, Closure } from "@/domains/schedule/schedule.logic";
import type { Weekday } from "@/lib/time";
import type { z } from "zod";
import type {
  businessHoursRowSchema,
  deliveryZoneRowSchema,
  promotionRowSchema,
  settingsRowSchema,
  TransferAccount,
} from "./store.schema";

export interface StoreZone extends DeliveryZone {
  neighborhoods: string[];
  etaMinutes: number;
}

export interface StorePromotion extends Promotion {
  description: string | null;
  startsOn: string | null;
  endsOn: string | null;
}

/** Configuración pública del negocio que usa toda la web. */
export interface StoreConfig {
  businessName: string;
  /** Número en formato internacional sin "+", p. ej. 573005728022. */
  whatsapp: string;
  instagram: string;
  address: string;
  transferAccounts: TransferAccount[];
  prepMinutes: number;
  orderingEnabled: boolean;
  hours: BusinessHours[];
  closures: Closure[];
  zones: StoreZone[];
  promotions: StorePromotion[];
}

interface StoreRows {
  settings: z.infer<typeof settingsRowSchema>;
  hours: z.infer<typeof businessHoursRowSchema>[];
  closures: Closure[];
  zones: z.infer<typeof deliveryZoneRowSchema>[];
  promotions: z.infer<typeof promotionRowSchema>[];
}

export function toStoreConfig(rows: StoreRows): StoreConfig {
  return {
    businessName: rows.settings.business_name,
    whatsapp: rows.settings.whatsapp,
    instagram: rows.settings.instagram,
    address: rows.settings.address,
    transferAccounts: rows.settings.transfer_accounts,
    prepMinutes: rows.settings.prep_minutes,
    orderingEnabled: rows.settings.ordering_enabled,
    hours: rows.hours.map((h) => ({
      weekday: h.weekday as Weekday,
      opens: h.opens,
      closes: h.closes,
    })),
    closures: rows.closures,
    zones: [...rows.zones]
      .sort((a, b) => a.sort - b.sort)
      .map((z) => ({
        id: z.id,
        name: z.name,
        fee: z.fee,
        minOrder: z.min_order,
        active: z.active,
        neighborhoods: z.neighborhoods,
        etaMinutes: z.eta_minutes,
      })),
    promotions: rows.promotions.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      description: p.description,
      weekdays: p.weekdays as Weekday[],
      categoryIds: p.category_ids,
      ...(p.variant_ids ? { variantIds: p.variant_ids } : {}),
      startsOn: p.starts_on,
      endsOn: p.ends_on,
    })),
  };
}

/** Promociones vigentes en una fecha local YYYY-MM-DD (el día de la semana lo filtra applyPromotions). */
export function promotionsInEffect(
  promotions: readonly StorePromotion[],
  date: string,
): StorePromotion[] {
  return promotions.filter(
    (p) => (!p.startsOn || p.startsOn <= date) && (!p.endsOn || p.endsOn >= date),
  );
}

/** Enlace de WhatsApp con mensaje prellenado. */
export function whatsappLink(phone: string, message?: string): string {
  const base = `https://wa.me/${phone.replace(/\D/g, "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
