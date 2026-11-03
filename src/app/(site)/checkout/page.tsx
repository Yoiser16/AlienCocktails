import type { Metadata } from "next";
import { getStoreConfig } from "@/domains/store/store.repo";
import { CheckoutForm } from "@/features/checkout/checkout-form";
import { OrderSteps } from "@/ui/order-steps";
import { placeOrderAction, quoteAction } from "./actions";

export const metadata: Metadata = {
  title: "Confirmar pedido",
  robots: { index: false },
};

export default async function CheckoutPage() {
  const store = await getStoreConfig();
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10">
      <OrderSteps current={2} />
      <h1 className="neon-sign mt-6 font-display text-4xl leading-none font-black tracking-tight uppercase sm:text-6xl">
        Aterriza tu pedido
      </h1>
      <div className="mt-8">
        <CheckoutForm
          zones={store.zones}
          transferAccounts={store.transferAccounts}
          prepMinutes={store.prepMinutes}
          storeAddress={store.address}
          turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""}
          quoteAction={quoteAction}
          placeOrderAction={placeOrderAction}
        />
      </div>
    </div>
  );
}
