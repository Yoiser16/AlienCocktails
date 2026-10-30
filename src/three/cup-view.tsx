"use client";

import { PerspectiveCamera, View } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import { MathUtils, type Group } from "three";
import { Cup, LOGO_FRONT, type ToppingPiece } from "./cup";
import { AbductionParticles, Beam } from "./ufo";

const TOPPINGS: ToppingPiece[] = [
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
];

function SpinningCup({
  color,
  motion,
  onReady,
}: {
  color: string;
  motion: boolean;
  onReady: () => void;
}) {
  const group = useRef<Group>(null);
  const ready = useRef(false);
  const lift = useRef(0);
  useFrame(({ clock }, delta) => {
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
    const g = group.current;
    if (!g) return;
    // Se levanta del "piso" al activarse y gira (si la persona acepta movimiento).
    lift.current = MathUtils.damp(lift.current, 1, 4, delta);
    g.position.y = lift.current * 0.25 + (motion ? Math.sin(clock.elapsedTime * 2) * 0.04 : 0);
    if (motion) g.rotation.y += delta * 1.6;
  });
  return (
    <group ref={group} rotation={[0, LOGO_FRONT, 0]}>
      <Cup color={color} toppings={TOPPINGS} syringes={1} motion={motion} />
    </group>
  );
}

/** Vaso 3D girando dentro de una tarjeta (sobre el escenario compartido). Se importa diferido. */
export default function CupView({
  className,
  color,
  motion,
  onReady,
}: {
  className: string;
  color: string;
  motion: boolean;
  onReady: () => void;
}) {
  return (
    <View className={className}>
      <PerspectiveCamera
        makeDefault
        position={[0, 2.9, 4.6]}
        fov={38}
        onUpdate={(c) => c.lookAt(0, 1.15, 0)}
      />
      <hemisphereLight args={["#e9fff0", "#0a2a14", 1]} />
      <directionalLight position={[2.5, 5.5, 3]} intensity={1.6} />
      <pointLight position={[-1.6, 0.8, 1.8]} color="#39ff6a" intensity={4} distance={5} />
      <pointLight position={[1.6, 1.4, 1.6]} color={color} intensity={4} distance={5} />
      <Beam top={4} bottom={0} radiusTop={0.45} radiusBottom={1} motion={motion} />
      <AbductionParticles
        count={40}
        top={3.8}
        bottom={0}
        radiusTop={0.4}
        radiusBottom={0.9}
        motion={motion}
      />
      <SpinningCup color={color} motion={motion} onReady={onReady} />
    </View>
  );
}
