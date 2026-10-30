import Link from "next/link";
import { findProduct, flavorGroup } from "@/domains/catalog/catalog.logic";
import { getMenu } from "@/domains/catalog/catalog.repo";
import { getStoreConfig } from "@/domains/store/store.repo";
import { FlavorSpectrum } from "@/features/home/flavor-spectrum";
import { Hero } from "@/features/home/hero";
import { OrderModes } from "@/features/home/order-modes";
import { VisitUs } from "@/features/home/visit-us";
import { ProductRow } from "@/features/menu/product-row";
import { BusinessJsonLd } from "@/features/site/business-json-ld";
import { formatCOP } from "@/lib/money";
import { Button } from "@/ui/button";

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
    <>
      <BusinessJsonLd store={store} menu={menu} />
      <Hero flavorColor={heroColor} />

      {promo && (
        <section aria-label="Promoción" className="bg-lilac text-void">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
            <p className="font-display text-lg font-black uppercase sm:text-xl">{promo.name}</p>
            {promo.description && <p className="font-semibold">{promo.description}</p>}
          </div>
        </section>
      )}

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
                  className="flex items-baseline gap-3 rounded-full border border-ink/15 px-5 py-2.5"
                >
                  <span className="font-extrabold">{v.name}</span>
                  <span className="text-neon tabular-nums">{formatCOP(v.price)}</span>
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
            <h2
              id="destacados-title"
              className="font-display text-3xl leading-none font-black tracking-tight uppercase sm:text-5xl"
            >
              Para compartir
            </h2>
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

      <VisitUs store={store} />
    </>
  );
}
