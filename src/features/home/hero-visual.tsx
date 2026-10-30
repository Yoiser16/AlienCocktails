"use client";

import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { useSceneGate } from "@/three/use-scene-gate";
import { CupGlyph } from "@/ui/cup-glyph";
import { UfoIcon } from "@/ui/icons";

type OrientationPermission = { requestPermission?: () => Promise<"granted" | "denied"> };

/** Safari en iOS (y algunos Chromium) piden permiso para el giroscopio tras un toque; solo aplica en pantallas táctiles. */
function needsGyroPermission(): boolean {
  return (
    matchMedia("(pointer: coarse)").matches &&
    typeof DeviceOrientationEvent !== "undefined" &&
    typeof (DeviceOrientationEvent as unknown as OrientationPermission).requestPermission ===
      "function"
  );
}

// three + R3F (~150 KB gzip) solo se descargan si el equipo puede con el 3D.
const HeroScene = dynamic(() => import("@/three/hero-scene"), { ssr: false });

/** Visual del hero: SVG + CSS al instante, y el 3D encima cuando está listo. */
export function HeroVisual({ flavorColor }: { flavorColor: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { tier, load, visible, motion } = useSceneGate(ref);
  const [ready, setReady] = useState(false);
  const [gyroAsked, setGyroAsked] = useState(false);

  const askGyro = () => {
    setGyroAsked(true);
    void (DeviceOrientationEvent as unknown as OrientationPermission).requestPermission?.();
  };

  return (
    <div
      ref={ref}
      className="relative aspect-[3/4] w-[38vw] max-w-[15rem] [grid-area:visual] md:mx-auto md:w-full md:max-w-sm"
    >
      <div
        aria-hidden="true"
        className={cn("absolute inset-0 transition-opacity duration-700", ready && "opacity-0")}
      >
        <UfoIcon className="absolute top-0 left-1/2 w-[62%] -translate-x-1/2 text-alien drop-shadow-[0_0_24px_rgb(50_220_110/0.6)]" />
        <div className="hero-beam absolute top-[11%] left-1/2 h-[86%] w-[86%] -translate-x-1/2" />
        <CupGlyph
          color={flavorColor}
          className="hero-cup absolute bottom-[4%] left-1/2 w-[52%] -translate-x-1/2"
        />
      </div>
      {load && tier !== null && tier > 0 && (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-x-[30%] -inset-y-[10%] opacity-0 transition-opacity duration-700",
            ready && "opacity-100",
          )}
        >
          <HeroScene
            color={flavorColor}
            tier={tier === 2 ? 2 : 1}
            active={visible}
            motion={motion}
            onReady={() => setReady(true)}
          />
        </div>
      )}
      {ready && !gyroAsked && needsGyroPermission() && (
        <button
          type="button"
          onClick={askGyro}
          className="absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-full bg-void/80 px-3 py-1.5 text-xs font-bold whitespace-nowrap text-ink ring-1 ring-ink/20"
        >
          Mover con el celular
        </button>
      )}
    </div>
  );
}
