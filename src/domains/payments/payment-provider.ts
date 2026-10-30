import type { CheckoutPaymentMethod } from "@/domains/ordering/checkout.schema";
import type { TransferAccount } from "@/domains/store/store.schema";

/**
 * Cómo se cobra cada pedido. El checkout solo conoce `method`; agregar una pasarela (Wompi)
 * es sumar un proveedor con `redirectUrl` y un webhook, sin tocar el checkout.
 */
export interface PaymentInstructions {
  method: CheckoutPaymentMethod;
  title: string;
  detail: string;
  /** Cuentas a las que transferir (solo transferencia). */
  accounts?: TransferAccount[];
}

export interface PaymentProvider {
  method: CheckoutPaymentMethod;
  /** Instrucciones que ve el cliente en la confirmación y en el seguimiento. */
  instructions(ctx: {
    mode: "delivery" | "pickup" | "table";
    accounts: TransferAccount[];
  }): PaymentInstructions;
}

const cash: PaymentProvider = {
  method: "cash",
  instructions: ({ mode }) => ({
    method: "cash",
    title: mode === "delivery" ? "Pagas en efectivo al recibir" : "Pagas en la barra",
    detail:
      mode === "delivery"
        ? "El domiciliario lleva cambio según lo que nos dijiste."
        : mode === "table"
          ? "Paga en la barra cuando quieras; tu pedido ya va en camino a tu mesa."
          : "Pagas cuando recojas tu pedido.",
  }),
};

const transfer: PaymentProvider = {
  method: "transfer",
  instructions: ({ accounts }) => ({
    method: "transfer",
    title: "Transferencia Nequi o Daviplata",
    detail:
      "Transfiere el total y sube el comprobante aquí mismo. La barra lo revisa antes de despachar.",
    accounts,
  }),
};

const PROVIDERS: Record<CheckoutPaymentMethod, PaymentProvider> = { cash, transfer };

export function paymentProvider(method: CheckoutPaymentMethod): PaymentProvider {
  return PROVIDERS[method];
}
