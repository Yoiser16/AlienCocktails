import Link from "next/link";
import type { CatalogOption } from "@/domains/catalog/catalog.types";
import { CupImage } from "@/ui/cup-image";
import { SectionTitle } from "@/ui/section-title";

/** Los sabores como vasos reales sobre la luz de la mesa: cada uno abre el configurador. */
export function FlavorSpectrum({
  productSlug,
  flavors,
}: {
  productSlug: string;
  flavors: readonly CatalogOption[];
}) {
  return (
    <section aria-labelledby="sabores-title" className="mx-auto max-w-6xl px-4 py-14">
      <SectionTitle
        id="sabores-title"
        note="Nueve sabores, cada uno con su licor. El del mes va sin licor."
      >
        Elige tu sabor
      </SectionTitle>
      <ul className="-mx-4 mt-8 flex snap-x snap-mandatory [scrollbar-width:thin] gap-4 overflow-x-auto px-4 pt-2 pb-6">
        {flavors.map((f) => {
          const color = f.colorHex ?? "#00e600";
          return (
            <li key={f.id} className="snap-start">
              <Link
                href={`/menu/${productSlug}?sabor=${f.id}`}
                // Listas largas: precargar cada destino gasta datos y CPU en celulares de gama media.
                prefetch={false}
                aria-disabled={!f.available}
                className="group relative flex w-44 flex-col items-center overflow-hidden rounded-[var(--radius-card)] bg-surface/70 px-3 pt-4 pb-4 text-center ring-1 ring-ink/10 transition-shadow hover:neon-tube focus-visible:neon-tube aria-disabled:pointer-events-none aria-disabled:opacity-50"
                style={{ ["--glow" as string]: color, ["--tube" as string]: color }}
              >
                <span aria-hidden="true" className="table-glow absolute inset-0" />
                <CupImage
                  color={color}
                  width={150}
                  className="relative h-44 w-auto transition-transform duration-300 group-hover:-translate-y-1"
                />
                <span className="relative mt-3 leading-tight font-extrabold">{f.name}</span>
                <span className="relative mt-1 text-sm text-ink-muted">
                  {f.available ? (f.description ?? "") : "Agotado hoy"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
