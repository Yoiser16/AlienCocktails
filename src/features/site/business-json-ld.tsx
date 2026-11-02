import type { MenuCategory } from "@/domains/catalog/catalog.logic";
import type { StoreConfig } from "@/domains/store/store.logic";
import { siteUrl } from "@/lib/site-url";

const SCHEMA_DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Datos estructurados de negocio local (BarOrPub) con horario y carta. */
export function BusinessJsonLd({ store, menu }: { store: StoreConfig; menu: MenuCategory[] }) {
  const base = siteUrl();
  const data = {
    "@context": "https://schema.org",
    "@type": "BarOrPub",
    name: store.businessName,
    url: base,
    image: `${base}/opengraph-image`,
    logo: `${base}/brand/logo.png`,
    telephone: `+${store.whatsapp}`,
    servesCuisine: "Granizados y cócteles",
    priceRange: "$$",
    acceptsReservations: false,
    address: {
      "@type": "PostalAddress",
      streetAddress: store.address,
      addressLocality: "Bello",
      addressRegion: "Antioquia",
      addressCountry: "CO",
    },
    sameAs: [`https://www.instagram.com/${store.instagram}/`],
    openingHoursSpecification: store.hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: `https://schema.org/${SCHEMA_DAYS[h.weekday]}`,
      opens: h.opens,
      closes: h.closes,
    })),
    hasMenu: {
      "@type": "Menu",
      url: `${base}/menu`,
      hasMenuSection: menu.map((c) => ({
        "@type": "MenuSection",
        name: c.name,
        hasMenuItem: c.products.map((p) => ({
          "@type": "MenuItem",
          name: p.name,
          url: `${base}/menu/${p.slug}`,
          ...(p.fromPrice !== null && {
            offers: { "@type": "Offer", price: p.fromPrice, priceCurrency: "COP" },
          }),
        })),
      })),
    },
  };
  return (
    <script
      type="application/ld+json"
      // JSON.stringify no escapa "<": se reemplaza para evitar cerrar el script desde los datos.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
