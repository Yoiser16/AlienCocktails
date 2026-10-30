import type { DeliveryQuote } from "@/domains/delivery/delivery.logic";
import type { PricingErrorCode } from "@/domains/pricing/pricing.logic";
import { formatCOP } from "@/lib/money";

/** Mensajes para el cliente cuando el carrito ya no coincide con la carta vigente. */
export function pricingErrorMessage(code: PricingErrorCode, detail: string): string {
  switch (code) {
    case "PRODUCT_UNAVAILABLE":
    case "VARIANT_UNAVAILABLE":
    case "OPTION_UNAVAILABLE":
      return `Se nos agotó: ${detail}. Quítalo del pedido o cámbialo por otro.`;
    case "PRODUCT_NOT_FOUND":
    case "VARIANT_NOT_FOUND":
    case "OPTION_NOT_FOUND":
      return "Algo de tu pedido ya no está en la carta. Revisa el carrito y vuelve a armarlo.";
    case "MODE_NOT_ALLOWED":
      return `${detail} solo se pide desde la mesa en el local.`;
    case "GROUP_BELOW_MIN":
    case "GROUP_ABOVE_MAX":
    case "OPTION_REPEAT_NOT_ALLOWED":
    case "INVALID_QUANTITY":
      return "Hay un producto con opciones incompletas. Ábrelo desde el carrito y revísalo.";
  }
}

export function deliveryErrorMessage(quote: Exclude<DeliveryQuote, { ok: true }>): string {
  switch (quote.reason) {
    case "ZONE_NOT_FOUND":
    case "ZONE_INACTIVE":
      return "Por ahora no llegamos a esa zona. Puedes pedir para recoger.";
    case "BELOW_MIN_ORDER":
      return `Para esa zona el pedido mínimo es mayor: te faltan ${formatCOP(quote.missing)}.`;
  }
}
