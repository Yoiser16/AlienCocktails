"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { MathUtils, type Group } from "three";
import { Cup, LOGO_FRONT, type ToppingPiece } from "./cup";
import type { QualityTier } from "./quality";
import { Starfield } from "./starfield";
import { Beam, Ufo } from "./ufo";

export interface HeroSceneProps {
  color: string;
  tier: Exclude<QualityTier, 0>;
  /** false pausa el render (contenedor fuera de pantalla). */
  active: boolean;
  /** false: escena quieta (prefers-reduced-motion). */
  motion: boolean;
  onReady: () => void;
}

// Perlas rojas y verdes con gomitas, como en la foto del producto.
const HERO_TOPPINGS: ToppingPiece[] = [
  ...Array.from({ length: 5 }, (_, i) => ({
    key: `r${i}`,
    color: "#d0142c",
    shape: "pearl" as const,
  })),
  ...Array.from({ length: 5 }, (_, i) => ({
    key: `g${i}`,
    color: "#6fe03a",
    shape: "pearl" as const,
  })),
  { key: "o1", color: "#ff8a1f", shape: "gummy" },
  { key: "o2", color: "#ffd21f", shape: "gummy" },
];

/** Inclinación objetivo, de -1 a 1, según el mouse o el giroscopio. */
function useTilt() {
  const tilt = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      tilt.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      tilt.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      tilt.current.x = MathUtils.clamp(e.gamma / 30, -1, 1);
      tilt.current.y = MathUtils.clamp((e.beta - 45) / 30, -1, 1);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("deviceorientation", onOrientation, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrientation);
    };
  }, []);
  return tilt;
}

function Rig({ color, motion }: { color: string; motion: boolean }) {
  const cup = useRef<Group>(null);
  const rig = useRef<Group>(null);
  const tilt = useTilt();

  useFrame(({ clock }, delta) => {
    const c = cup.current;
    if (c && motion) {
      const t = clock.elapsedTime;
      c.rotation.y = t * 0.4;
      c.position.y = Math.sin(t * 1.1) * 0.08;
      c.rotation.z = Math.sin(t * 0.7) * 0.04;
    }
    const r = rig.current;
    // La inclinación responde a la persona (mouse/giroscopio): se permite también sin movimiento.
    if (r) {
      r.rotation.y = MathUtils.damp(r.rotation.y, tilt.current.x * 0.25, 3, delta);
      r.rotation.x = MathUtils.damp(r.rotation.x, tilt.current.y * 0.1, 3, delta);
    }
  });

  return (
    <group ref={rig}>
      <Ufo position={[0, 3.05, 0]} motion={motion} />
      <Beam top={2.95} bottom={-0.25} motion={motion} />
      <group rotation={[0, LOGO_FRONT, 0]}>
        <Cup color={color} groupRef={cup} toppings={HERO_TOPPINGS} syringes={1} motion={motion} />
      </group>
    </group>
  );
}

/** Hero 3D: el ovni abduce el vaso de la marca. Se carga diferido (ver HeroVisual). */
export default function HeroScene({ color, tier, active, motion, onReady }: HeroSceneProps) {
  const [dpr, setDpr] = useState(tier === 2 ? 1.75 : 1);
  return (
    <Canvas
      flat
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 2.7, 6.2], fov: 38 }}
      gl={{ antialias: tier === 2, powerPreference: "high-performance", alpha: true }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 1.35, 0);
        requestAnimationFrame(onReady);
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(tier === 2 ? 1.75 : 1.25, d + 0.25))}
      />
      <hemisphereLight args={["#e9fff0", "#0a2a14", 0.9]} />
      <directionalLight position={[2.5, 5, 3.5]} intensity={1.6} />
      <pointLight position={[0, 2.6, 0.4]} color="#32dc6e" intensity={7} distance={5} />
      <pointLight position={[-2.2, 0.8, 2]} color="#39ff6a" intensity={5} distance={6} />
      <pointLight position={[2, 1.6, 1.5]} color={color} intensity={3} distance={5} />
      <Starfield count={tier === 2 ? 500 : 220} motion={motion} />
      <Rig color={color} motion={motion} />
    </Canvas>
  );
}
