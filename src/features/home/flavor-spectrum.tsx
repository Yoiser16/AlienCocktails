"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { CatalogOption } from "@/domains/catalog/catalog.types";
import { cn } from "@/lib/cn";
import { useStage } from "@/three/stage-provider";
import { CupImage } from "@/ui/cup-image";
import { SectionTitle } from "@/ui/section-title";

// Arrastra three + drei: solo cuando el escenario 3D está activo.
const CupView = dynamic(() => import("@/three/cup-view"), { ssr: false });

const subscribeNoop = () => () => {};
const useCoarsePointer = () =>
  useSyncExternalStore(
    subscribeNoop,
    () => matchMedia("(pointer: coarse)").matches,
    () => false,
  );

/**
 * Los sabores como vasos reales sobre la luz de la mesa. Al pasar el cursor (o, en celular, el
 * que queda en el centro del carrusel) el vaso se levanta, brilla y gira en 3D.
 */
export function FlavorSpectrum({
  productSlug,
  flavors,
}: {
  productSlug: string;
  flavors: readonly CatalogOption[];
}) {
  const stage = useStage();
  const coarse = useCoarsePointer();
  const [active, setActive] = useState<string | null>(null);
  const scroller = useRef<HTMLUListElement>(null);

  // En táctiles se activa el vaso que pasa por la franja central del carrusel.
  useEffect(() => {
    const root = scroller.current;
    if (!coarse || !root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const centered = entries.find((e) => e.isIntersecting);
        if (centered) setActive((centered.target as HTMLElement).dataset.flavor ?? null);
      },
      { root, rootMargin: "0px -45% 0px -45%", threshold: 0 },
    );
    root.querySelectorAll("[data-flavor]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [coarse, flavors]);

  return (
    <section aria-labelledby="sabores-title" className="mx-auto max-w-6xl px-4 py-14">
      <SectionTitle
        id="sabores-title"
        note="Nueve sabores, cada uno con su licor. El del mes va sin licor."
      >
        Elige tu sabor
      </SectionTitle>
      <ul
        ref={scroller}
        className="-mx-4 mt-8 flex snap-x snap-mandatory [scrollbar-width:thin] gap-4 overflow-x-auto px-[max(1rem,calc(50%-5.5rem))] pt-4 pb-6 md:px-4"
      >
        {flavors.map((f) => (
          <FlavorCard
            key={f.id}
            flavor={f}
            href={`/menu/${productSlug}?sabor=${f.id}`}
            active={active === f.id}
            onActivate={() => !coarse && setActive(f.id)}
            onDeactivate={() => !coarse && setActive((a) => (a === f.id ? null : a))}
            show3d={Boolean(stage?.enabled)}
            motion={stage?.motion ?? false}
          />
        ))}
      </ul>
    </section>
  );
}

function FlavorCard({
  flavor,
  href,
  active,
  onActivate,
  onDeactivate,
  show3d,
  motion,
}: {
  flavor: CatalogOption;
  href: string;
  active: boolean;
  onActivate: () => void;
  onDeactivate: () => void;
  show3d: boolean;
  motion: boolean;
}) {
  const color = flavor.colorHex ?? "#00e600";
  const live = active && show3d && flavor.available;

  return (
    <li data-flavor={flavor.id} className="snap-center">
      <Link
        href={href}
        // Listas largas: precargar cada destino gasta datos y CPU en celulares de gama media.
        prefetch={false}
        aria-disabled={!flavor.available}
        onMouseEnter={onActivate}
        onMouseLeave={onDeactivate}
        onFocus={onActivate}
        onBlur={onDeactivate}
        className={cn(
          "group relative flex w-44 flex-col items-center overflow-hidden rounded-[var(--radius-card)] bg-surface/70 px-3 pt-4 pb-4 text-center ring-1 ring-ink/10 transition-[transform,box-shadow] duration-300 aria-disabled:pointer-events-none aria-disabled:opacity-50",
          active && "-translate-y-1 neon-tube",
        )}
        style={{ ["--glow" as string]: color, ["--tube" as string]: color }}
      >
        <span
          aria-hidden="true"
          className={cn(
            "table-glow absolute inset-0 transition-opacity",
            active ? "opacity-100" : "opacity-60",
          )}
        />
        <span className="relative h-44 w-full">
          {live ? (
            <LiveCup color={color} motion={motion} />
          ) : (
            <CupImage color={color} width={150} className="absolute inset-0 m-auto h-44 w-auto" />
          )}
        </span>
        <span className="relative mt-3 leading-tight font-extrabold">{flavor.name}</span>
        <span className="relative mt-1 text-sm text-ink-muted">
          {flavor.available ? (flavor.description ?? "") : "Agotado hoy"}
        </span>
      </Link>
    </li>
  );
}

/** Se monta en cada activación: la foto queda hasta que el 3D ya pintó. */
function LiveCup({ color, motion }: { color: string; motion: boolean }) {
  const [ready, setReady] = useState(false);
  return (
    <>
      <CupImage
        color={color}
        width={150}
        className={cn(
          "absolute inset-0 m-auto h-44 w-auto transition-opacity duration-300",
          ready && "opacity-0",
        )}
      />
      <CupView
        className="pointer-events-none absolute -inset-x-4 -inset-y-3"
        color={color}
        motion={motion}
        onReady={() => setReady(true)}
      />
    </>
  );
}
