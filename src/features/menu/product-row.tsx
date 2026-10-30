import Link from "next/link";
import type { MenuProduct } from "@/domains/catalog/catalog.logic";
import { flavorGroup } from "@/domains/catalog/catalog.logic";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { CategoryIcon } from "@/ui/category-icon";
import { CupImage } from "@/ui/cup-image";

/** Categorías que se sirven en el vaso de icopor de la marca (llevan foto del vaso). */
const CUP_CATEGORIES = new Set(["granizados"]);

function accentFor(product: MenuProduct): string {
  const firstFlavor = flavorGroup(product)?.options.find((o) => o.colorHex)?.colorHex;
  return product.accentHex ?? firstFlavor ?? "#32dc6e";
}

/** Fila de la carta: foto del vaso (o ícono de neón) sobre la luz de su color, nombre y precio. */
export function ProductRow({ product }: { product: MenuProduct }) {
  const accent = accentFor(product);
  const sizes = product.variants.length > 1 ? product.variants.map((v) => v.name).join(", ") : null;
  const subtitle = product.description ?? sizes;
  const withCup = CUP_CATEGORIES.has(product.categorySlug);
  return (
    <li>
      <Link
        href={`/menu/${product.slug}`}
        // Listas largas: precargar cada destino gasta datos y CPU en celulares de gama media.
        prefetch={false}
        aria-disabled={!product.available}
        className={cn(
          "group flex items-center gap-4 rounded-2xl px-2 py-3 transition-colors hover:bg-ink/5",
          !product.available && "opacity-55",
        )}
      >
        <span
          className="table-glow relative flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-surface/80 ring-1 ring-ink/10"
          style={{ ["--glow" as string]: accent }}
        >
          {withCup ? (
            <CupImage color={accent} width={64} className="h-[4.5rem] w-auto" />
          ) : (
            <CategoryIcon category={product.categorySlug} color={accent} />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block leading-tight font-extrabold group-hover:text-neon">
            {product.name}
          </span>
          {subtitle && (
            <span className="mt-1 line-clamp-2 block text-sm text-ink-muted">{subtitle}</span>
          )}
        </span>
        <span className="shrink-0 text-right font-extrabold tabular-nums">
          {product.available && product.fromPrice !== null ? (
            <>
              {product.variants.length > 1 && (
                <span className="block text-xs font-semibold text-ink-muted">desde</span>
              )}
              <span className="text-lime">{formatCOP(product.fromPrice)}</span>
            </>
          ) : (
            <span className="text-sm text-danger">Agotado</span>
          )}
        </span>
      </Link>
    </li>
  );
}
