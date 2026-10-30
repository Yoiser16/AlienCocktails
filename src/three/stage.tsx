"use client";

import { PerformanceMonitor, View } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { useState } from "react";
import type { QualityTier } from "./quality";

/**
 * Canvas fijo y transparente sobre toda la página. No recibe clics (pointer-events: none):
 * cada <View> dibuja solo dentro del elemento del DOM que sigue.
 */
export default function Stage({
  tier,
  active,
}: {
  tier: Exclude<QualityTier, 0>;
  active: boolean;
}) {
  const [dpr, setDpr] = useState(tier === 2 ? 1.75 : 1);
  return (
    <Canvas
      flat
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: tier === 2, alpha: true, powerPreference: "high-performance" }}
      eventSource={typeof document === "undefined" ? undefined : document.body}
      style={{ position: "fixed", inset: 0, zIndex: 30, pointerEvents: "none" }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(tier === 2 ? 1.75 : 1.25, d + 0.25))}
      />
      <View.Port />
    </Canvas>
  );
}
