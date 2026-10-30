"use client";

import { PerformanceMonitor, PresentationControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group } from "three";
import { Cup, type ToppingPiece } from "./cup";
import type { QualityTier } from "./quality";
import { Beam } from "./ufo";

export interface ConfiguratorSceneProps {
  color: string;
  scale: number;
  toppings: ToppingPiece[];
  scanKey: string;
  tier: Exclude<QualityTier, 0>;
  active: boolean;
  onReady: () => void;
}

function SpinningCup(
  props: Pick<ConfiguratorSceneProps, "color" | "scale" | "toppings" | "scanKey">,
) {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (group.current) group.current.rotation.y += delta * 0.35;
  });
  return (
    <group ref={group}>
      <Cup {...props} />
    </group>
  );
}

/** Configurador 3D: el color, el tamaño y los toppings del granizado cambian en vivo. */
export default function ConfiguratorScene({
  tier,
  active,
  onReady,
  ...cup
}: ConfiguratorSceneProps) {
  const [dpr, setDpr] = useState(tier === 2 ? 1.75 : 1.25);
  return (
    <Canvas
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 2.1, 4.2], fov: 36 }}
      gl={{ antialias: tier === 2, alpha: true }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 1, 0);
        requestAnimationFrame(onReady);
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(tier === 2 ? 1.75 : 1.25, d + 0.25))}
      />
      <ambientLight intensity={0.6} />
      <directionalLight position={[2.5, 5, 3]} intensity={2.4} />
      <pointLight position={[0, 3.2, 0.5]} color="#32dc6e" intensity={5} distance={5} />
      <pointLight position={[-1.8, 0.8, 2]} color={cup.color} intensity={5} distance={5} />
      <Beam top={4} bottom={-0.1} radiusTop={0.5} radiusBottom={1.05} />
      <PresentationControls
        global={false}
        cursor
        snap
        polar={[-0.25, 0.25]}
        azimuth={[-Math.PI, Math.PI]}
      >
        <SpinningCup {...cup} />
      </PresentationControls>
    </Canvas>
  );
}
