import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { cn } from "@/lib/cn";
import { formatCOP } from "@/lib/money";
import { CategoryIcon } from "@/ui/category-icon";

export interface CartCategory {
  slug: string;
  name: string;
  description: string | null;
  /** Productos disponibles en la categoría. */
  count: number;
  /** Precio más bajo de la categoría (COP), si hay. */
  from: number | null;
}

/** Curva con masa: arranca rápido y se asienta suave. */
const EASE = "ease-[cubic-bezier(0.32,0.72,0,1)]";

/**
 * Mosaico asimétrico: la primera categoría ocupa el bloque grande, las dos siguientes se apilan a
 * su lado y el resto va en filas de tres; la última fila se estira para no dejar huecos.
 */
function tileSpan(index: number, total: number): string {
  if (index === 0) return "col-span-2 md:col-span-4 md:row-span-2";
  if (index < 3) return "md:col-span-2";
  const rest = total - 3;
  const lastRowStart = 3 + rest - (rest % 3 || 3);
  const inLastRow = index >= lastRowStart;
  const lastRowSize = rest % 3 || 3;
  const mobileWide = (total - 1) % 2 === 1 && index === total - 1 ? "col-span-2" : "";
  if (inLastRow && lastRowSize === 1) return cn(mobileWide, "md:col-span-6");
  if (inLastRow && lastRowSize === 2) return cn(mobileWide, "md:col-span-3");
  return cn(mobileWide, "md:col-span-2");
}

const rise = (delay: number): CSSProperties => ({ ["--delay" as string]: `${delay}ms` });

function CategoryTile({
  category,
  index,
  total,
}: {
  category: CartCategory;
  index: number;
  total: number;
}) {
  const featured = index === 0;
  // La pieza que ocupa toda la última fila tiene espacio para la descripción.
  const wide = tileSpan(index, total).includes("md:col-span-6");
  return (
    <li className={cn("rise-in", tileSpan(index, total))} style={rise(180 + index * 60)}>
      {/* Doble bisel: bandeja exterior con filo de luz y placa interior. */}
      <Link
        href={`/menu#${category.slug}`}
        prefetch={false}
        className={cn(
          "group block h-full rounded-[1.75rem] bg-ink/[0.03] p-1.5 ring-1 ring-ink/[0.07] transition-[box-shadow,background-color] duration-700 hover:bg-neon/[0.06] hover:ring-neon/30 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-neon",
          EASE,
        )}
      >
        <span
          className={cn(
            "relative flex h-full flex-col justify-between overflow-hidden rounded-[calc(1.75rem-0.375rem)] bg-[#050d0a] shadow-[inset_0_1px_1px_rgb(255_255_255/0.07)]",
            featured ? "min-h-64 p-7 md:p-9" : "min-h-36 p-5",
          )}
        >
          {/* Brillo que se enciende desde la esquina al pasar el cursor. */}
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute -top-1/2 -right-1/3 size-[120%] rounded-full bg-[radial-gradient(closest-side,rgb(0_230_0/0.16),transparent)] opacity-0 transition-opacity duration-700 group-hover:opacity-100",
              featured && "opacity-60",
              EASE,
            )}
          />
          <span className="relative flex items-start justify-between gap-3">
            <span className="font-display text-[0.65rem] font-bold tracking-[0.2em] text-ink-muted/70 tabular-nums">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span
              className={cn(
                "flex size-9 items-center justify-center rounded-full bg-ink/[0.05] ring-1 ring-ink/10 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:scale-105",
                EASE,
              )}
            >
              <ArrowUpRight className="size-4" strokeWidth={1.5} aria-hidden="true" />
            </span>
          </span>
          <span className="relative mt-6 block">
            <CategoryIcon
              category={category.slug}
              color="#32dc6e"
              className={featured ? "size-12" : "size-7"}
            />
            <span
              className={cn(
                "mt-4 block font-display leading-[0.95] font-black tracking-tight uppercase",
                featured ? "text-3xl md:text-3xl lg:text-4xl" : "text-base md:text-lg",
              )}
            >
              {category.name}
            </span>
            {(featured || wide) && category.description && (
              <span className="mt-3 block max-w-sm text-sm leading-relaxed text-ink-muted">
                {category.description}
              </span>
            )}
            <span className="mt-2 block text-xs text-ink-muted tabular-nums">
              {category.count} {category.count === 1 ? "producto" : "productos"}
              {category.from !== null && ` · desde ${formatCOP(category.from)}`}
            </span>
          </span>
        </span>
      </Link>
    </li>
  );
}

/** Carrito vacío: titular editorial a la izquierda y la carta entera en mosaico a la derecha. */
export function EmptyCart({ categories }: { categories: CartCategory[] }) {
  return (
    <section className="relative isolate grid gap-12 py-14 md:grid-cols-[0.85fr_1.5fr] md:gap-14 md:py-20">
      <div
        aria-hidden="true"
        className="absolute top-0 -left-40 -z-10 size-[36rem] rounded-full bg-[radial-gradient(closest-side,rgb(0_230_0/0.09),transparent)]"
      />
      <div
        aria-hidden="true"
        className="absolute -right-32 bottom-0 -z-10 size-[30rem] rounded-full bg-[radial-gradient(closest-side,rgb(255_79_216/0.06),transparent)]"
      />

      <div className="md:sticky md:top-32 md:self-start">
        <p
          className="rise-in inline-flex rounded-full px-3 py-1 text-[0.65rem] font-semibold tracking-[0.2em] text-neon uppercase ring-1 ring-neon/30"
          style={rise(0)}
        >
          Nada a bordo
        </p>
        <h2
          className="rise-in mt-6 font-display text-5xl leading-[0.9] font-black tracking-tight uppercase sm:text-6xl"
          style={rise(60)}
        >
          Tu nave está
          <span className="neon-sign-pink mt-1 block font-script text-6xl tracking-normal normal-case sm:text-7xl">
            vacía
          </span>
        </h2>
        <p className="rise-in mt-6 max-w-sm leading-relaxed text-ink-muted" style={rise(120)}>
          Cócteles, granizados, shots, chelas, botellas y algo pa’ picar. A domicilio, para recoger
          o directo a tu mesa.
        </p>
        <Link
          href="/menu"
          className={cn(
            "rise-in group mt-9 inline-flex items-center gap-4 rounded-full bg-neon py-2 pr-2 pl-7 font-extrabold text-void shadow-neon transition-[transform,background-color] duration-500 hover:bg-alien focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-neon active:scale-[0.98]",
            EASE,
          )}
          style={rise(160)}
        >
          Ver la carta completa
          <span
            className={cn(
              "flex size-10 items-center justify-center rounded-full bg-void/15 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-px group-hover:scale-105",
              EASE,
            )}
          >
            <ArrowUpRight className="size-5" strokeWidth={2} aria-hidden="true" />
          </span>
        </Link>
      </div>

      {categories.length > 0 && (
        <nav aria-label="Categorías de la carta">
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-6 md:gap-4">
            {categories.map((c, i) => (
              <CategoryTile key={c.slug} category={c} index={i} total={categories.length} />
            ))}
          </ul>
        </nav>
      )}
    </section>
  );
}
