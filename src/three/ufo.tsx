"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  LatheGeometry,
  Vector2,
  type Group,
  type MeshStandardMaterial,
  type Points,
  type ShaderMaterial,
} from "three";
import { Alien } from "./alien";

const LIGHTS = 18;
const GREEN = new Color("#00e600");
const PINK = new Color("#ff4fd8");

function hullGeometry() {
  // Casco: panza inferior, filo del disco y techo inclinado hasta la base de la cúpula.
  const profile: [number, number][] = [
    [0, -0.2],
    [0.32, -0.19],
    [0.62, -0.13],
    [1.05, -0.04],
    [1.3, 0],
    [1.32, 0.03],
    [1.12, 0.09],
    [0.78, 0.17],
    [0.52, 0.22],
    [0.5, 0.24],
  ];
  return new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    72,
  );
}

const GLASS_VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;

const GLASS_FRAGMENT = /* glsl */ `
  uniform vec3 uTint;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float fresnel = pow(1.0 - abs(dot(vNormal, vView)), 2.2);
    gl_FragColor = vec4(mix(uTint * 0.25, vec3(0.85, 1.0, 0.9), fresnel), 0.12 + fresnel * 0.7);
  }
`;

export interface UfoProps {
  position?: [number, number, number];
  pointer: { current: { x: number; y: number } };
  /** false: nave quieta y luces fijas (prefers-reduced-motion). */
  motion?: boolean;
}

/** La nave del alien: casco metálico, anillo de luces neón y el alien pilotando en la cúpula. */
export function Ufo({ position = [0, 2.6, 0], pointer, motion = true }: UfoProps) {
  const group = useRef<Group>(null);
  const ring = useRef<Group>(null);
  const lights = useRef<(MeshStandardMaterial | null)[]>([]);
  const hull = useMemo(() => hullGeometry(), []);
  const glass = useMemo(() => ({ uTint: { value: new Color("#32dc6e") } }), []);
  useEffect(() => () => hull.dispose(), [hull]);

  useFrame(({ clock }, delta) => {
    const g = group.current;
    if (g) {
      // La nave se inclina hacia el puntero (responde a la persona: también sin movimiento).
      const k = Math.min(1, delta * 3);
      g.rotation.z += (-pointer.current.x * 0.12 - g.rotation.z) * k;
      g.rotation.x += (pointer.current.y * 0.08 - g.rotation.x) * k;
    }
    if (!motion) return;
    const t = clock.elapsedTime;
    if (g) g.position.y = position[1] + Math.sin(t * 0.9) * 0.07;
    if (ring.current) ring.current.rotation.y = t * 0.5;
    lights.current.forEach((m, i) => {
      if (!m) return;
      const phase = Math.max(0, Math.sin(t * 4 - (i / LIGHTS) * Math.PI * 4));
      m.emissive.copy(i % 3 === 0 ? PINK : GREEN);
      m.emissiveIntensity = 0.4 + phase * 3;
    });
  });

  return (
    <group ref={group} position={position}>
      <mesh geometry={hull}>
        <meshStandardMaterial color="#c7d1d6" metalness={0.92} roughness={0.24} side={DoubleSide} />
      </mesh>
      {/* Filo neón alrededor del disco */}
      <mesh position={[0, 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.315, 0.018, 8, 96]} />
        <meshBasicMaterial color="#00e600" toneMapped={false} />
      </mesh>
      {/* Motor inferior encendido */}
      <mesh position={[0, -0.205, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.34, 40]} />
        <meshBasicMaterial color="#b9ffcf" toneMapped={false} side={DoubleSide} />
      </mesh>
      <mesh position={[0, -0.2, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.025, 8, 64]} />
        <meshBasicMaterial color="#32dc6e" toneMapped={false} />
      </mesh>
      {/* Luces del borde que corren */}
      <group ref={ring}>
        {Array.from({ length: LIGHTS }, (_, i) => {
          const a = (i / LIGHTS) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 1.12, 0.07, Math.sin(a) * 1.12]}>
              <sphereGeometry args={[0.038, 10, 8]} />
              <meshStandardMaterial
                ref={(m) => {
                  lights.current[i] = m;
                }}
                color="#0b2a14"
                emissive={i % 3 === 0 ? "#ff4fd8" : "#00e600"}
                emissiveIntensity={1.8}
                toneMapped={false}
              />
            </mesh>
          );
        })}
      </group>
      {/* El alien pilotando */}
      <group position={[0, 0.3, 0.02]} scale={0.62}>
        <Alien pointer={pointer} motion={motion} />
      </group>
      {/* Cúpula de cristal */}
      <mesh position={[0, 0.24, 0]}>
        <sphereGeometry args={[0.52, 40, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <shaderMaterial
          uniforms={glass}
          vertexShader={GLASS_VERTEX}
          fragmentShader={GLASS_FRAGMENT}
          transparent
          depthWrite={false}
        />
      </mesh>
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
    float bands = 0.8 + 0.2 * sin(vUv.y * 46.0 - uTime * 4.0);
    gl_FragColor = vec4(uColor * bands, fade * 0.3);
  }
`;

/** Rayo de abducción: cono con bandas que suben y se desvanecen hacia abajo. */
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
      <cylinderGeometry args={[radiusTop, radiusBottom, height, 48, 1, true]} />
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

/** Partículas que suben por el rayo: la abducción en curso. */
export function AbductionParticles({
  count = 90,
  top = 2.5,
  bottom = -0.2,
  radiusTop = 0.38,
  radiusBottom = 1.1,
  motion = true,
}: {
  count?: number;
  top?: number;
  bottom?: number;
  radiusTop?: number;
  radiusBottom?: number;
  motion?: boolean;
}) {
  const points = useRef<Points>(null);
  const { geometry, seeds } = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
    // Semillas deterministas (ángulo, radio relativo, fase) para que el render sea puro.
    const s = Array.from({ length: count }, (_, i) => ({
      angle: i * 2.399963,
      radial: ((i * 37) % 100) / 100,
      phase: ((i * 61) % 100) / 100,
    }));
    return { geometry: g, seeds: s };
  }, [count]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame(({ clock }) => {
    if (!points.current) return;
    const t = motion ? clock.elapsedTime : 0;
    const attr = geometry.getAttribute("position") as BufferAttribute;
    const height = top - bottom;
    seeds.forEach(({ angle, radial, phase }, i) => {
      const k = (phase + t * 0.18) % 1; // 0 abajo → 1 arriba
      const r = (radiusBottom + (radiusTop - radiusBottom) * k) * radial * 0.9;
      const a = angle + t * 0.6;
      attr.setXYZ(i, Math.cos(a) * r, bottom + k * height, Math.sin(a) * r);
    });
    attr.needsUpdate = true;
  });

  return (
    <points ref={points} geometry={geometry} frustumCulled={false}>
      <pointsMaterial
        size={0.05}
        color="#c8ffd8"
        transparent
        opacity={0.9}
        blending={AdditiveBlending}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  );
}
