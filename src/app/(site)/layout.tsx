import { getStoreConfig } from "@/domains/store/store.repo";
import { AgeGate } from "@/features/site/age-gate";
import { QrNotice } from "@/features/site/qr-notice";
import { SiteFooter } from "@/features/site/site-footer";
import { SiteHeader } from "@/features/site/site-header";
import { WhatsAppFab } from "@/features/site/whatsapp-fab";
import { CupSprite } from "@/ui/cup-glyph";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const store = await getStoreConfig();
  return (
    <>
      <CupSprite />
      <a
        href="#contenido"
        className="sr-only z-50 rounded-full bg-neon px-4 py-2 font-bold text-void focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        Saltar al contenido
      </a>
      <SiteHeader />
      <QrNotice />
      <main id="contenido" className="ambient flex-1">
        {children}
      </main>
      <SiteFooter store={store} />
      <WhatsAppFab phone={store.whatsapp} />
      <AgeGate />
    </>
  );
}
