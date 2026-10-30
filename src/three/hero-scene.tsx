"use client";

import { PerformanceMonitor } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { MathUtils, type Group } from "three";
import { Cup } from "./cup";
import type { QualityTier } from "./quality";
import { Starfield } from "./starfield";
import { Beam, Ufo } from "./ufo";

export interface HeroSceneProps {
  color: string;
  tier: Exclude<QualityTier, 0>;
  /** false pausa el render (contenedor fuera de pantalla). */
  active: boolean;
  onReady: () => void;
}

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

function Rig({ color }: { color: string }) {
  const cup = useRef<Group>(null);
  const rig = useRef<Group>(null);
  const tilt = useTilt();

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const c = cup.current;
    if (c) {
      c.rotation.y = t * 0.45;
      c.position.y = Math.sin(t * 1.1) * 0.08;
      c.rotation.z = Math.sin(t * 0.7) * 0.05;
    }
    const r = rig.current;
    if (r) {
      r.rotation.y = MathUtils.damp(r.rotation.y, tilt.current.x * 0.25, 3, delta);
      r.rotation.x = MathUtils.damp(r.rotation.x, tilt.current.y * 0.12, 3, delta);
    }
  });

  return (
    <group ref={rig}>
      <Ufo position={[0, 2.9, 0]} />
      <Beam top={2.8} bottom={-0.25} />
      <group position={[0, 0, 0]}>
        <Cup color={color} groupRef={cup} />
      </group>
    </group>
  );
}

/** Hero 3D: el ovni abduce el vaso de la marca. Se carga diferido (ver HeroVisual). */
export default function HeroScene({ color, tier, active, onReady }: HeroSceneProps) {
  const [dpr, setDpr] = useState(tier === 2 ? 1.75 : 1);
  return (
    <Canvas
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 1.45, 6.6], fov: 38 }}
      gl={{ antialias: tier === 2, powerPreference: "high-performance", alpha: true }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 1.35, 0);
        // Un cuadro después de crear el contexto la escena ya está pintada.
        requestAnimationFrame(onReady);
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(tier === 2 ? 1.75 : 1.25, d + 0.25))}
      />
      <ambientLight intensity={0.55} />
      <directionalLight position={[2.5, 4, 3]} intensity={2.2} />
      <pointLight position={[0, 2.3, 0.6]} color="#32dc6e" intensity={6} distance={5} />
      <pointLight position={[-2, 0.5, 2]} color={color} intensity={4} distance={5} />
      <Starfield count={tier === 2 ? 500 : 220} />
      <Rig color={color} />
    </Canvas>
  );
}
