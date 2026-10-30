import type { Metadata } from "next";
import { getMenu } from "@/domains/catalog/catalog.repo";
import { ProductRow } from "@/features/menu/product-row";

export const metadata: Metadata = {
  title: "La carta",
  description:
    "Granizados con licor en 8, 12 y 16 oz, peceras, shots, cócteles, chelas saborizadas, botellas y mekato.",
};

export default async function MenuPage() {
  const menu = await getMenu();
  return (
    <div className="mx-auto max-w-3xl px-4 pt-10">
      <h1 className="font-display text-4xl leading-none font-black tracking-tight uppercase sm:text-6xl">
        La carta
      </h1>

      <nav
        aria-label="Categorías"
        className="sticky top-16 z-30 -mx-4 mt-6 border-b border-ink/8 bg-void/85 backdrop-blur-md"
      >
        <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-3">
          {menu.map((c) => (
            <li key={c.id} className="shrink-0">
              <a
                href={`#${c.slug}`}
                className="block rounded-full border border-ink/15 px-4 py-2 text-sm font-bold whitespace-nowrap hover:border-neon hover:text-neon"
              >
                {c.name}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {menu.map((c) => (
        <section
          key={c.id}
          id={c.slug}
          aria-labelledby={`${c.slug}-title`}
          className="scroll-mt-36 pt-10"
        >
          <h2 id={`${c.slug}-title`} className="text-2xl font-extrabold">
            {c.name}
          </h2>
          {c.description && <p className="mt-1 text-ink-muted">{c.description}</p>}
          <ul className="mt-3 divide-y divide-ink/8">
            {c.products.map((p) => (
              <ProductRow key={p.id} product={p} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
