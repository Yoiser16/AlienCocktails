"use client";

import { Environment, Lightformer, PerspectiveCamera } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useRef, type RefObject } from "react";
import { MathUtils, type Group } from "three";
import { Cup, LOGO_FRONT, type ToppingPiece } from "./cup";
import type { Pointer } from "./stage-provider";
import { Starfield } from "./starfield";
import { AbductionParticles, Beam, Ufo } from "./ufo";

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

const UFO_Y = 3.15;

export interface HeroContentProps {
  color: string;
  motion: boolean;
  pointer: RefObject<Pointer>;
  /** Sección del hero: su avance de scroll mueve la abducción. */
  section: RefObject<HTMLElement | null>;
  tier: 1 | 2;
  onReady: () => void;
}

/**
 * Escena del hero (va dentro de un <View>): el alien pilota la nave y abduce tu granizado.
 * Al hacer scroll el vaso sube por el rayo hasta la nave.
 */
export function HeroContent({ color, motion, pointer, section, tier, onReady }: HeroContentProps) {
  const cup = useRef<Group>(null);
  const lift = useRef(0);
  const ready = useRef(false);

  useFrame(({ clock }, delta) => {
    if (!ready.current) {
      ready.current = true;
      onReady();
    }
    // Avance de la abducción: 0 con el hero arriba, 1 cuando ya salió de la pantalla.
    const el = section.current;
    let progress = 0;
    if (el && motion) {
      const rect = el.getBoundingClientRect();
      progress = MathUtils.clamp(-rect.top / (rect.height * 0.75), 0, 1);
    }
    lift.current = MathUtils.damp(lift.current, progress, 6, delta);
    const c = cup.current;
    if (!c) return;
    const t = clock.elapsedTime;
    const eased = lift.current * lift.current;
    c.position.y = eased * (UFO_Y - 1.2) + (motion ? Math.sin(t * 1.1) * 0.06 : 0);
    c.scale.setScalar(1 - eased * 0.6);
    c.rotation.y = LOGO_FRONT + (motion ? t * 0.4 : 0) + eased * 4;
  });

  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={[0, 2.9, 8.4]}
        fov={40}
        onUpdate={(c) => c.lookAt(0, 1.75, 0)}
      />
      {/* Entorno de luz generado aquí mismo (sin descargar HDR): da reflejos al metal de la nave. */}
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={3}
          color="#ffffff"
          position={[0, 5, 2]}
          scale={[8, 2, 1]}
        />
        <Lightformer form="ring" intensity={4} color="#00e600" position={[-4, 1, 2]} scale={3} />
        <Lightformer form="ring" intensity={3} color="#ff4fd8" position={[4, 2, -2]} scale={2.5} />
      </Environment>
      <hemisphereLight args={["#e9fff0", "#0a2a14", 0.8]} />
      <directionalLight position={[2.5, 5, 3.5]} intensity={1.5} />
      <pointLight position={[0, 2.5, 0.6]} color="#32dc6e" intensity={7} distance={5} />
      <pointLight position={[2, 1.6, 1.5]} color={color} intensity={3} distance={5} />

      <Starfield count={tier === 2 ? 450 : 200} motion={motion} />
      <Ufo position={[0, UFO_Y, 0]} pointer={pointer} motion={motion} />
      <Beam
        top={UFO_Y - 0.22}
        bottom={-0.25}
        radiusTop={0.42}
        radiusBottom={1.25}
        motion={motion}
      />
      <AbductionParticles
        count={tier === 2 ? 110 : 60}
        top={UFO_Y - 0.3}
        bottom={-0.2}
        radiusTop={0.4}
        radiusBottom={1.15}
        motion={motion}
      />
      <group ref={cup}>
        <Cup color={color} toppings={HERO_TOPPINGS} syringes={1} motion={motion} />
      </group>
    </>
  );
}
