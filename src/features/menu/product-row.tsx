import Link from "next/link";
import type { MenuProduct } from "@/domains/catalog/catalog.logic";
import { flavorGroup } from "@/domains/catalog/catalog.logic";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { CupGlyph } from "@/ui/cup-glyph";

function accentFor(product: MenuProduct): string {
  const firstFlavor = flavorGroup(product)?.options.find((o) => o.colorHex)?.colorHex;
  return product.accentHex ?? firstFlavor ?? "#32dc6e";
}

/** Fila de la carta: compacta para celular, con el vaso teñido del color del producto. */
export function ProductRow({ product }: { product: MenuProduct }) {
  const accent = accentFor(product);
  const sizes = product.variants.length > 1 ? product.variants.map((v) => v.name).join(", ") : null;
  const subtitle = product.description ?? sizes;
  return (
    <li>
      <Link
        href={`/menu/${product.slug}`}
        // Listas largas: precargar cada destino gasta datos y CPU en celulares de gama media.
        prefetch={false}
        aria-disabled={!product.available}
        className={cn(
          "flex items-center gap-4 rounded-2xl px-2 py-3 transition-colors hover:bg-ink/5",
          !product.available && "opacity-55",
        )}
      >
        <span
          className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-surface"
          style={{ boxShadow: `inset 0 -18px 28px -18px ${accent}` }}
        >
          <CupGlyph color={accent} straw={false} className="h-11" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block leading-tight font-extrabold">{product.name}</span>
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
              {formatCOP(product.fromPrice)}
            </>
          ) : (
            <span className="text-sm text-danger">Agotado</span>
          )}
        </span>
      </Link>
    </li>
  );
}
