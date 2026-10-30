"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry, type Points } from "three";

/** Generador pseudoaleatorio con semilla (mulberry32): mismo cielo en cada render. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Estrellas en una cáscara esférica alrededor de la escena, girando muy lento. */
export function Starfield({ count = 400, motion = true }: { count?: number; motion?: boolean }) {
  const points = useRef<Points>(null);
  const geometry = useMemo(() => {
    const random = seeded(51);
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 6 + random() * 6;
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = -Math.abs(r * Math.sin(phi) * Math.sin(theta));
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(positions, 3));
    return g;
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((_, delta) => {
    if (points.current && motion) points.current.rotation.y += delta * 0.01;
  });

  return (
    <points ref={points} geometry={geometry}>
      <pointsMaterial size={0.045} color="#d8ffe6" transparent opacity={0.85} sizeAttenuation />
    </points>
  );
}
