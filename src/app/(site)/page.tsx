import Link from "next/link";
import { findProduct, flavorGroup } from "@/domains/catalog/catalog.logic";
import { getMenu } from "@/domains/catalog/catalog.repo";
import { getStoreConfig } from "@/domains/store/store.repo";
import { Community } from "@/features/home/community";
import { FlavorSpectrum } from "@/features/home/flavor-spectrum";
import { Hero } from "@/features/home/hero";
import { OrderModes } from "@/features/home/order-modes";
import { PromoSign } from "@/features/home/promo-sign";
import { VisitUs } from "@/features/home/visit-us";
import { ProductRow } from "@/features/menu/product-row";
import { BusinessJsonLd } from "@/features/site/business-json-ld";
import { formatCOP } from "@/lib/money";
import { StageProvider } from "@/three/stage-provider";
import { Button } from "@/ui/button";
import { SectionTitle } from "@/ui/section-title";

const STAR_PRODUCT = "granizado-galactico";

export default async function HomePage() {
  const [menu, store] = await Promise.all([getMenu(), getStoreConfig()]);
  const star = findProduct(menu, STAR_PRODUCT);
  const flavors = star ? (flavorGroup(star)?.options ?? []) : [];
  const toppings = star?.optionGroups.find((g) => g.freeQuantity > 1);
  const syringe = star?.optionGroups.find((g) => g.allowRepeat)?.options[0];
  const heroColor = flavors.find((f) => f.available && f.colorHex)?.colorHex ?? "#ff2e6e";
  const featured = menu
    .flatMap((c) => c.products)
    .filter((p) => p.featured && p.slug !== STAR_PRODUCT);
  const promo = store.promotions[0];

  return (
    <StageProvider>
      <BusinessJsonLd store={store} menu={menu} />
      <Hero flavorColor={heroColor} />

      {promo && <PromoSign name={promo.name} description={promo.description} />}

      {star && (
        <>
          <FlavorSpectrum productSlug={star.slug} flavors={flavors} />
          <section aria-labelledby="tamanos-title" className="mx-auto max-w-6xl px-4 pb-8">
            <h2 id="tamanos-title" className="sr-only">
              Tamaños y precios
            </h2>
            <ul className="flex flex-wrap gap-3">
              {star.variants.map((v) => (
                <li
                  key={v.id}
                  className="flex items-baseline gap-3 rounded-full bg-void/50 px-5 py-2.5 neon-tube"
                >
                  <span className="font-extrabold">{v.name}</span>
                  <span className="text-lime tabular-nums">{formatCOP(v.price)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 max-w-xl text-ink-muted">
              {toppings && toppings.freeQuantity > 0 && (
                <>Todos incluyen {toppings.freeQuantity} toppings gratis. </>
              )}
              {syringe && (
                <>
                  Súmale {syringe.name.toLowerCase()} por {formatCOP(syringe.priceDelta)} cada una.
                </>
              )}
            </p>
          </section>
        </>
      )}

      <OrderModes />

      {featured.length > 0 && (
        <section aria-labelledby="destacados-title" className="mx-auto max-w-6xl px-4 py-16">
          <div className="flex items-end justify-between gap-4">
            <SectionTitle id="destacados-title">Para compartir</SectionTitle>
            <Button asChild variant="ghost" size="sm">
              <Link href="/menu">Toda la carta</Link>
            </Button>
          </div>
          <ul className="mt-6 grid gap-1 sm:grid-cols-2">
            {featured.map((p) => (
              <ProductRow key={p.id} product={p} />
            ))}
          </ul>
        </section>
      )}

      <Community instagram={store.instagram} />

      <VisitUs store={store} />
    </StageProvider>
  );
}
