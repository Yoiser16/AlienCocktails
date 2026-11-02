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
          // Estudio: luz suave arriba, halo del sabor detrás del vaso y viñeta oscura.
          "radial-gradient(55% 35% at 50% 0%, rgb(255 255 255 / 0.07), transparent 100%)",
          `radial-gradient(42% 38% at 50% 52%, color-mix(in srgb, ${color} 18%, transparent), transparent 100%)`,
          "radial-gradient(120% 90% at 50% 40%, transparent 55%, rgb(0 0 0 / 0.55) 100%)",
          "linear-gradient(to bottom, #050b0a, #0a1411)",
        ].join(", "),
      }}
    >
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
        <p className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 text-[0.65rem] font-semibold tracking-[0.2em] text-ink-muted/80 uppercase">
          Arrastra para girarlo
        </p>
      )}
    </div>
  );
}
