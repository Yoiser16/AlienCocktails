"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { LatheGeometry, MathUtils, Vector2, type Group, type Mesh } from "three";

const SKIN = "#7fdc52";
const SKIN_DARK = "#4fae2f";
const EYE = "#05070a";
const CUP_PINK = "#f3a6e8";

function headGeometry() {
  // Perfil del alien del logo: barbilla fina, mejillas, cráneo enorme.
  const profile: [number, number][] = [
    [0, 0],
    [0.07, 0.01],
    [0.14, 0.06],
    [0.2, 0.15],
    [0.25, 0.27],
    [0.3, 0.4],
    [0.31, 0.5],
    [0.28, 0.6],
    [0.2, 0.68],
    [0.1, 0.72],
    [0, 0.73],
  ];
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    40,
  );
}

export interface AlienProps {
  /** Puntero normalizado (-1..1) para que la cabeza y los ojos lo sigan. */
  pointer: { current: { x: number; y: number } };
  /** false: sin parpadeo ni sorbos automáticos (prefers-reduced-motion). */
  motion: boolean;
}

/**
 * El alien del logo: cabeza verde de huevo, ojos negros almendrados, y su granizado rosado con
 * pitillo. Sigue el puntero con la cabeza, parpadea y le da sorbos al granizado.
 */
export function Alien({ pointer, motion }: AlienProps) {
  const head = useRef<Group>(null);
  const eyes = useRef<(Mesh | null)[]>([]);
  const cup = useRef<Group>(null);
  const geometry = useMemo(() => headGeometry(), []);
  const next = useRef({ blink: 2.5, sip: 4 });

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const h = head.current;
    if (h) {
      h.rotation.y = MathUtils.damp(h.rotation.y, pointer.current.x * 0.6, 4, delta);
      h.rotation.x = MathUtils.damp(h.rotation.x, pointer.current.y * 0.25, 4, delta);
    }
    if (!motion) return;

    // Parpadeo: los ojos se aplastan 120 ms cada 2,5–5 s.
    const plan = next.current;
    if (t >= plan.blink + 0.12) plan.blink = t + 2.5 + Math.random() * 2.5;
    const open = t >= plan.blink ? 0.12 : 1;
    eyes.current.forEach((e) => {
      if (e) e.scale.y = MathUtils.damp(e.scale.y, open * 0.62, 30, delta);
    });

    // Sorbo: sube el vaso a la boca cada ~5 s.
    if (t > next.current.sip + 1.6) next.current.sip = t + 3.5 + Math.random() * 2;
    const sipping = t > next.current.sip && t < next.current.sip + 1.6;
    const c = cup.current;
    if (c) {
      c.position.y = MathUtils.damp(c.position.y, sipping ? 0.2 : 0.06, 5, delta);
      c.rotation.x = MathUtils.damp(c.rotation.x, sipping ? -0.35 : 0, 5, delta);
    }
  });

  return (
    <group>
      {/* Cuerpo */}
      <mesh position={[0, -0.18, 0]} scale={[1, 1, 0.8]}>
        <capsuleGeometry args={[0.17, 0.22, 6, 16]} />
        <meshStandardMaterial color={SKIN} roughness={0.55} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.045, 0.06, 0.12, 12]} />
        <meshStandardMaterial color={SKIN_DARK} roughness={0.6} />
      </mesh>

      {/* Cabeza */}
      <group ref={head} position={[0, 0.1, 0]}>
        <mesh geometry={geometry} scale={[1, 1, 0.88]}>
          <meshStandardMaterial
            color={SKIN}
            roughness={0.5}
            emissive={SKIN_DARK}
            emissiveIntensity={0.12}
          />
        </mesh>
        {[-1, 1].map((side, i) => (
          <mesh
            key={side}
            ref={(m) => {
              eyes.current[i] = m;
            }}
            position={[side * 0.13, 0.3, 0.2]}
            rotation={[0.15, side * 0.35, side * -0.55]}
            scale={[1, 0.62, 0.45]}
          >
            <sphereGeometry args={[0.12, 24, 16]} />
            <meshStandardMaterial color={EYE} roughness={0.05} metalness={0.2} />
          </mesh>
        ))}
        {/* Brillos de los ojos */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.1, 0.34, 0.27]}>
            <sphereGeometry args={[0.018, 8, 6]} />
            <meshBasicMaterial color="#ffffff" />
          </mesh>
        ))}
        {/* Fosas nasales y boca */}
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * 0.02, 0.16, 0.235]}>
            <sphereGeometry args={[0.008, 6, 4]} />
            <meshBasicMaterial color={SKIN_DARK} />
          </mesh>
        ))}
        <mesh position={[0, 0.09, 0.2]} rotation={[0.2, 0, Math.PI]}>
          <torusGeometry args={[0.035, 0.008, 6, 16, Math.PI]} />
          <meshStandardMaterial color="#2f6d1d" />
        </mesh>
      </group>

      {/* Brazos sosteniendo el granizado */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.13, -0.12, 0.12]} rotation={[-1.1, 0, side * 0.5]}>
          <capsuleGeometry args={[0.035, 0.2, 4, 8]} />
          <meshStandardMaterial color={SKIN} roughness={0.55} />
        </mesh>
      ))}
      <group ref={cup} position={[0, 0.06, 0.24]}>
        <mesh>
          <cylinderGeometry args={[0.07, 0.055, 0.17, 20]} />
          <meshStandardMaterial
            color={CUP_PINK}
            roughness={0.4}
            emissive={CUP_PINK}
            emissiveIntensity={0.15}
          />
        </mesh>
        <mesh position={[0.01, 0.16, -0.04]} rotation={[-0.5, 0, 0.1]}>
          <cylinderGeometry args={[0.009, 0.009, 0.26, 8]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
      </group>
    </group>
  );
}
