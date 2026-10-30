"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Group, ShaderMaterial } from "three";
import {
  AdditiveBlending,
  Color,
  DoubleSide,
  LatheGeometry,
  type MeshStandardMaterial,
  Vector2,
} from "three";

const LIGHTS = 10;

/** Ovni low-poly con luces que parpadean en secuencia. */
export function Ufo({
  position = [0, 2.6, -0.6],
  motion = true,
}: {
  position?: [number, number, number];
  /** false: ovni quieto y luces fijas (prefers-reduced-motion). */
  motion?: boolean;
}) {
  const group = useRef<Group>(null);
  const lights = useRef<(MeshStandardMaterial | null)[]>([]);
  const saucer = useMemo(() => {
    const profile = [
      new Vector2(0, -0.12),
      new Vector2(0.5, -0.1),
      new Vector2(1.15, 0),
      new Vector2(0.55, 0.1),
      new Vector2(0, 0.12),
    ];
    return new LatheGeometry(profile, 48);
  }, []);
  useEffect(() => () => saucer.dispose(), [saucer]);

  useFrame(({ clock }) => {
    if (!motion) return;
    const t = clock.elapsedTime;
    const g = group.current;
    if (g) {
      g.rotation.y = t * 0.35;
      g.position.y = position[1] + Math.sin(t * 0.9) * 0.06;
    }
    lights.current.forEach((m, i) => {
      if (m)
        m.emissiveIntensity = 0.6 + 2.4 * Math.max(0, Math.sin(t * 3 - (i / LIGHTS) * Math.PI * 2));
    });
  });

  return (
    <group ref={group} position={position}>
      <mesh geometry={saucer}>
        <meshStandardMaterial
          color="#3d7a58"
          emissive="#0b2a1a"
          metalness={0.25}
          roughness={0.45}
        />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <sphereGeometry args={[0.42, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial
          color="#32dc6e"
          emissive="#32dc6e"
          emissiveIntensity={0.5}
          transparent
          opacity={0.75}
          roughness={0.1}
        />
      </mesh>
      {Array.from({ length: LIGHTS }, (_, i) => {
        const a = (i / LIGHTS) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.86, 0.0, Math.sin(a) * 0.86]}>
            <sphereGeometry args={[0.045, 8, 6]} />
            <meshStandardMaterial
              ref={(m) => {
                lights.current[i] = m;
              }}
              color="#00e600"
              emissive="#00e600"
              emissiveIntensity={1.6}
              toneMapped={false}
            />
          </mesh>
        );
      })}
    </group>
  );
}

const BEAM_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const BEAM_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float fade = smoothstep(0.0, 1.0, vUv.y);
    float bands = 0.85 + 0.15 * sin(vUv.y * 40.0 - uTime * 3.0);
    gl_FragColor = vec4(uColor * bands, fade * 0.32);
  }
`;

/** Rayo de abducción: cono abierto con degradado aditivo que se desvanece hacia abajo. */
export function Beam({
  top = 2.5,
  bottom = -0.2,
  radiusTop = 0.38,
  radiusBottom = 1.15,
  motion = true,
}: {
  top?: number;
  bottom?: number;
  radiusTop?: number;
  radiusBottom?: number;
  /** false: bandas del rayo quietas. */
  motion?: boolean;
}) {
  const material = useRef<ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({ uColor: { value: new Color("#32dc6e") }, uTime: { value: 0 } }),
    [],
  );

  useFrame(({ clock }) => {
    const m = material.current;
    if (m && motion) m.uniforms.uTime!.value = clock.elapsedTime;
  });

  const height = top - bottom;
  return (
    <mesh position={[0, bottom + height / 2, 0]}>
      <cylinderGeometry args={[radiusTop, radiusBottom, height, 40, 1, true]} />
      <shaderMaterial
        ref={material}
        uniforms={uniforms}
        vertexShader={BEAM_VERTEX}
        fragmentShader={BEAM_FRAGMENT}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        side={DoubleSide}
      />
    </mesh>
  );
}
