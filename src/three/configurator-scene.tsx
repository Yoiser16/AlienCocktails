"use client";

import { PerformanceMonitor, PresentationControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useRef, useState } from "react";
import type { Group } from "three";
import { Cup, LOGO_FRONT, type CupProps } from "./cup";
import type { QualityTier } from "./quality";
import { Beam } from "./ufo";

type CupState = Required<Pick<CupProps, "color" | "scale" | "toppings" | "syringes">>;

export interface ConfiguratorSceneProps extends CupState {
  tier: Exclude<QualityTier, 0>;
  active: boolean;
  /** false: sin giro automático (prefers-reduced-motion); se puede girar arrastrando. */
  motion: boolean;
  onReady: () => void;
}

function SpinningCup({ motion, ...cup }: CupState & { motion: boolean }) {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (group.current && motion) group.current.rotation.y += delta * 0.3;
  });
  return (
    <group ref={group} rotation={[0, LOGO_FRONT, 0]}>
      <Cup {...cup} motion={motion} />
    </group>
  );
}

/** Configurador 3D: el color, el tamaño, los toppings y las jeringas cambian en vivo. */
export default function ConfiguratorScene({
  tier,
  active,
  motion,
  onReady,
  ...cup
}: ConfiguratorSceneProps) {
  const [dpr, setDpr] = useState(tier === 2 ? 1.75 : 1.25);
  return (
    <Canvas
      flat
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 3.1, 4.3], fov: 36 }}
      gl={{ antialias: tier === 2, alpha: true }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 1.05, 0);
        requestAnimationFrame(onReady);
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(tier === 2 ? 1.75 : 1.25, d + 0.25))}
      />
      <hemisphereLight args={["#e9fff0", "#0a2a14", 0.95]} />
      <directionalLight position={[2.5, 5.5, 3]} intensity={1.6} />
      <pointLight position={[0, 3.3, 0.5]} color="#32dc6e" intensity={6} distance={5} />
      <pointLight position={[-1.8, 0.8, 2]} color="#39ff6a" intensity={4} distance={5} />
      <pointLight position={[1.8, 1.4, 1.6]} color={cup.color} intensity={3} distance={5} />
      <Beam top={4.2} bottom={-0.1} radiusTop={0.5} radiusBottom={1.1} motion={motion} />
      <PresentationControls
        global={false}
        cursor
        snap={motion}
        polar={[-0.25, 0.3]}
        azimuth={[-Math.PI, Math.PI]}
      >
        <SpinningCup {...cup} motion={motion} />
      </PresentationControls>
    </Canvas>
  );
}
