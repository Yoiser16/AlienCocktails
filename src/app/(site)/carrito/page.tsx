import type { Metadata } from "next";
import { CartView } from "@/features/cart/cart-view";

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10">
      <h1 className="font-display text-4xl leading-none font-black tracking-tight uppercase sm:text-6xl">
        Tu pedido
      </h1>
      <div className="mt-8">
        <CartView />
      </div>
    </div>
  );
}
