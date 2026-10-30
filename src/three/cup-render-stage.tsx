"use client";

import { Canvas } from "@react-three/fiber";
import { useSyncExternalStore } from "react";
import { Cup, LOGO_FRONT, type ToppingPiece } from "./cup";

const subscribeNoop = () => () => {};

const SAMPLE_TOPPINGS: ToppingPiece[] = [
  ...Array.from({ length: 4 }, (_, i) => ({
    key: `r${i}`,
    color: "#d0142c",
    shape: "pearl" as const,
  })),
  ...Array.from({ length: 4 }, (_, i) => ({
    key: `g${i}`,
    color: "#6fe03a",
    shape: "pearl" as const,
  })),
  { key: "o1", color: "#ff8a1f", shape: "gummy" },
];

/** Escenario para fotografiar el vaso de un color (ver scripts/render-cups.mjs). */
export function CupRenderStage() {
  const color = useSyncExternalStore(
    subscribeNoop,
    () => new URLSearchParams(window.location.search).get("color") ?? "#ff2e6e",
    () => null,
  );
  if (!color) return null;
  return (
    <div className="fixed inset-0 flex items-center justify-center">
      <style>{`html, body { background: transparent !important; }`}</style>
      <div id="cup-stage" className="h-[750px] w-[600px]">
        <Canvas
          flat
          dpr={1}
          gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
          camera={{ position: [0, 3.5, 4.4], fov: 40 }}
          onCreated={({ camera }) => camera.lookAt(0, 1.2, 0)}
        >
          <hemisphereLight args={["#e9fff0", "#0a2a14", 1]} />
          <directionalLight position={[2.5, 5.5, 3]} intensity={1.6} />
          <pointLight position={[-1.8, 0.8, 2]} color="#39ff6a" intensity={4} distance={5} />
          <pointLight position={[1.8, 1.4, 1.6]} color={color} intensity={3} distance={5} />
          <group rotation={[0, LOGO_FRONT, 0]}>
            <Cup color={color} toppings={SAMPLE_TOPPINGS} syringes={1} motion={false} />
          </group>
        </Canvas>
      </div>
    </div>
  );
}
