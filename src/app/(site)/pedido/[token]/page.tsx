import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getTracking } from "@/domains/ordering/tracking.service";
import { paymentProvider } from "@/domains/payments/payment-provider";
import { getStoreConfig } from "@/domains/store/store.repo";
import { OrderTracker } from "@/features/tracking/order-tracker";
import { refreshTrackingAction, uploadProofAction } from "./actions";

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false },
};

export default function TrackingPage({ params }: PageProps<"/pedido/[token]">) {
  return (
    <div className="mx-auto max-w-5xl px-4 pt-10">
      <Suspense
        fallback={<div className="h-96 animate-pulse rounded-[var(--radius-card)] bg-surface" />}
      >
        <Tracking params={params} />
      </Suspense>
    </div>
  );
}

async function Tracking({ params }: Pick<PageProps<"/pedido/[token]">, "params">) {
  const { token } = await params;
  const [view, store] = await Promise.all([getTracking(token), getStoreConfig()]);
  if (!view || view.paymentMethod === "wompi") notFound();
  const payment = paymentProvider(view.paymentMethod).instructions({
    mode: view.mode,
    accounts: store.transferAccounts,
  });
  return (
    <OrderTracker
      token={token}
      initial={view}
      whatsapp={store.whatsapp}
      payment={payment}
      refresh={refreshTrackingAction}
      uploadProof={uploadProofAction}
    />
  );
}
