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
      <h1 className="neon-sign font-display text-5xl leading-none font-black tracking-tight uppercase sm:text-7xl">
        La carta
      </h1>

      <nav
        aria-label="Categorías"
        className="sticky top-[4.5rem] z-30 -mx-4 mt-6 border-b border-ink/8 bg-void md:top-20"
      >
        <ul className="flex [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-3">
          {menu.map((c) => (
            <li key={c.id} className="shrink-0">
              <a
                href={`#${c.slug}`}
                className="block rounded-full bg-surface/70 px-4 py-2 text-sm font-bold whitespace-nowrap ring-1 ring-ink/15 hover:text-neon hover:neon-tube"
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
          className="scroll-mt-40 pt-10"
        >
          <h2
            id={`${c.slug}-title`}
            className="flex items-center gap-3 font-display text-xl font-black tracking-tight uppercase sm:text-2xl"
          >
            <span aria-hidden="true" className="h-1 w-6 rounded-full bg-neon neon-tube" />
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
