import Link from "next/link";
import type { CatalogOption } from "@/domains/catalog/catalog.types";
import { CupGlyph } from "@/ui/cup-glyph";

/** Los sabores del granizado como un espectro de vasos: cada uno abre el configurador con ese sabor. */
export function FlavorSpectrum({
  productSlug,
  flavors,
}: {
  productSlug: string;
  flavors: readonly CatalogOption[];
}) {
  return (
    <section aria-labelledby="sabores-title" className="mx-auto max-w-6xl px-4 py-16">
      <h2
        id="sabores-title"
        className="font-display text-3xl leading-none font-black tracking-tight uppercase sm:text-5xl"
      >
        Elige tu sabor
      </h2>
      <p className="mt-3 max-w-lg text-ink-muted">
        Nueve sabores, cada uno con su licor. El del mes va sin licor.
      </p>
      <ul className="-mx-4 mt-8 flex snap-x snap-mandatory [scrollbar-width:thin] gap-3 overflow-x-auto px-4 pb-4">
        {flavors.map((f) => (
          <li key={f.id} className="snap-start">
            <Link
              href={`/menu/${productSlug}?sabor=${f.id}`}
              // Listas largas: precargar cada destino gasta datos y CPU en celulares de gama media.
              prefetch={false}
              aria-disabled={!f.available}
              className="group flex w-36 flex-col items-center rounded-[var(--radius-card)] border border-ink/10 bg-surface px-3 pt-5 pb-4 text-center transition-colors hover:border-[var(--flavor)] aria-disabled:pointer-events-none aria-disabled:opacity-50"
              style={{ ["--flavor" as string]: f.colorHex ?? "#00e600" }}
            >
              <CupGlyph color={f.colorHex ?? "#00e600"} straw={false} className="h-24" />
              <span className="mt-4 leading-tight font-extrabold">{f.name}</span>
              <span className="mt-1 text-sm text-ink-muted">
                {f.available ? (f.description ?? "") : "Agotado hoy"}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
