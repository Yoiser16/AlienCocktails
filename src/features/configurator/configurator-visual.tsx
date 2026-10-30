"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import type { ToppingPiece } from "@/three/cup";
import { useSceneGate } from "@/three/use-scene-gate";
import { CupGlyph } from "@/ui/cup-glyph";

const ConfiguratorScene = dynamic(() => import("@/three/configurator-scene"), { ssr: false });

interface ConfiguratorVisualProps {
  color: string;
  /** Escala del vaso según el tamaño elegido. */
  scale: number;
  toppings: ToppingPiece[];
  /** Cambia con cada elección para disparar el escaneo del vaso. */
  scanKey: string;
}

/** Vista del granizado: SVG al instante y el vaso 3D encima en equipos que lo soportan. */
export function ConfiguratorVisual({ color, scale, toppings, scanKey }: ConfiguratorVisualProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { tier, load, visible } = useSceneGate(ref);
  const [ready, setReady] = useState(false);

  return (
    <div
      ref={ref}
      className="relative flex aspect-square items-end justify-center overflow-hidden rounded-[var(--radius-card)] bg-surface md:sticky md:top-24"
      style={{
        background: `radial-gradient(70% 60% at 50% 70%, color-mix(in srgb, ${color} 30%, transparent), transparent 70%), var(--color-surface)`,
      }}
    >
      <CupGlyph
        color={color}
        className={cn(
          "mb-[8%] w-[42%] transition-[transform,opacity] duration-500",
          ready && "opacity-0",
        )}
        style={{ transform: `scale(${scale})`, transformOrigin: "bottom" }}
      />
      {load && tier !== null && tier > 0 && (
        <div
          className={cn(
            "absolute inset-0 cursor-grab opacity-0 transition-opacity duration-700 active:cursor-grabbing",
            ready && "opacity-100",
          )}
        >
          <ConfiguratorScene
            color={color}
            scale={scale}
            toppings={toppings}
            scanKey={scanKey}
            tier={tier === 2 ? 2 : 1}
            active={visible}
            onReady={() => setReady(true)}
          />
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
