"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { ToppingPiece } from "@/three/cup";
import { SceneBoundary } from "@/three/scene-boundary";
import { useSceneGate } from "@/three/use-scene-gate";
import { CupImage } from "@/ui/cup-image";

const ConfiguratorScene = dynamic(() => import("@/three/configurator-scene"), { ssr: false });

interface ConfiguratorVisualProps {
  color: string;
  /** Escala del vaso según el tamaño elegido. */
  scale: number;
  toppings: ToppingPiece[];
  /** Jeringas de shot elegidas (se ven clavadas en el vaso). */
  syringes: number;
}

/** Vista del granizado: SVG al instante y el vaso 3D encima en equipos que lo soportan. */
export function ConfiguratorVisual({ color, scale, toppings, syringes }: ConfiguratorVisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { tier, load, visible, motion } = useSceneGate(ref);
  const [ready, setReady] = useState(false);

  return (
    <div
      ref={ref}
      className="relative flex aspect-square items-end justify-center overflow-hidden rounded-[1.75rem] border border-ink/[0.06] md:sticky md:top-24"
      style={{
        background: [
          // Rayo que baja sobre el vaso y piso iluminado del color del sabor.
          `radial-gradient(22% 75% at 50% 0%, color-mix(in srgb, ${color} 20%, transparent), transparent 100%)`,
          `radial-gradient(40% 9% at 50% 86%, color-mix(in srgb, ${color} 55%, transparent), transparent 100%)`,
          `radial-gradient(75% 55% at 50% 78%, color-mix(in srgb, ${color} 16%, transparent), transparent 75%)`,
          "linear-gradient(to bottom, var(--color-void), var(--color-surface))",
        ].join(", "),
      }}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[30%] bottom-[12.5%] h-px opacity-70"
        style={{
          background: `linear-gradient(90deg, transparent, ${color}, transparent)`,
          boxShadow: `0 0 14px ${color}`,
        }}
      />
      <div
        className={cn(
          "mb-[6%] w-[46%] origin-bottom transition-[transform,opacity] duration-500",
          ready && "opacity-0",
        )}
        style={{ transform: `scale(${scale})` }}
      >
        <CupImage color={color} width={260} priority className="h-auto w-full" />
      </div>
      {load && tier !== null && tier > 0 && (
        <div
          className={cn(
            "absolute inset-0 cursor-grab opacity-0 transition-opacity duration-700 active:cursor-grabbing",
            ready && "opacity-100",
          )}
        >
          <SceneBoundary>
            <ConfiguratorScene
              color={color}
              scale={scale}
              toppings={toppings}
              syringes={syringes}
              tier={tier === 2 ? 2 : 1}
              active={visible}
              motion={motion}
              onReady={() => setReady(true)}
            />
          </SceneBoundary>
        </div>
      )}
      {ready && (
        <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-void/70 px-3 py-1 text-xs text-ink-muted">
          Arrastra para girarlo
        </p>
      )}
    </div>
  );
}
