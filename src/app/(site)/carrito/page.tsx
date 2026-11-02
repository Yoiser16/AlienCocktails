import type { Metadata } from "next";
import { CartView } from "@/features/cart/cart-view";
import { OrderSteps } from "@/ui/order-steps";

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-10 md:pt-14">
      <header className="border-b border-ink/10 pb-8">
        <OrderSteps current={1} />
        <h1 className="mt-6 font-display text-4xl leading-[0.95] font-black tracking-tight uppercase sm:text-6xl">
          Tu pedido
        </h1>
      </header>
      <CartView />
    </div>
  );
}
