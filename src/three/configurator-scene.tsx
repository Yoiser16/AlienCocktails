"use client";

import {
  Environment,
  Lightformer,
  PerformanceMonitor,
  PresentationControls,
} from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { CanvasTexture, Color, type Group, type MeshStandardMaterial } from "three";
import { Cup, LOGO_FRONT, type CupProps } from "./cup";
import type { QualityTier } from "./quality";

type CupState = Required<Pick<CupProps, "color" | "scale" | "toppings" | "syringes">>;

export interface ConfiguratorSceneProps extends CupState {
  tier: Exclude<QualityTier, 0>;
  active: boolean;
  /** false: sin giro automático (prefers-reduced-motion); se puede girar arrastrando. */
  motion: boolean;
  onReady: () => void;
}

const PEDESTAL_R = 1.05;

function SpinningCup({ motion, ...cup }: CupState & { motion: boolean }) {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (group.current && motion) group.current.rotation.y += delta * 0.22;
  });
  return (
    <group ref={group} rotation={[0, LOGO_FRONT, 0]}>
      <Cup {...cup} motion={motion} />
    </group>
  );
}

/** Sombra de contacto falsa: un degradado radial oscuro (barato, sin pasada de profundidad). */
function useShadowTexture() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "rgba(0,0,0,0.85)");
      g.addColorStop(0.45, "rgba(0,0,0,0.45)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
    }
    return new CanvasTexture(canvas);
  }, []);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** Pedestal de vitrina: disco metálico oscuro con un aro de luz del color del sabor. */
function Pedestal({ color }: { color: string }) {
  const ring = useRef<MeshStandardMaterial>(null);
  const target = useMemo(() => new Color(color), [color]);
  const shadow = useShadowTexture();
  useFrame((_, delta) => {
    ring.current?.emissive.lerp(target, 1 - Math.exp(-5 * Math.min(delta, 1 / 20)));
  });
  return (
    <group>
      <mesh position={[0, -0.06, 0]}>
        <cylinderGeometry args={[PEDESTAL_R, PEDESTAL_R * 1.02, 0.12, 64]} />
        <meshStandardMaterial
          color="#2a3430"
          metalness={0.45}
          roughness={0.3}
          envMapIntensity={1.6}
        />
      </mesh>
      <mesh position={[0, -0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[PEDESTAL_R - 0.03, 0.012, 8, 96]} />
        <meshStandardMaterial
          ref={ring}
          color="#000000"
          emissive={color}
          emissiveIntensity={2.4}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.5, 1.5]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Configurador 3D: toma de producto en estudio; el color, el tamaño y los toppings cambian en vivo. */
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
      dpr={dpr}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 2.35, 5.5], fov: 36 }}
      gl={{ antialias: tier === 2, alpha: true, toneMappingExposure: 1.05 }}
      onCreated={({ camera }) => {
        camera.lookAt(0, 1.15, 0);
        requestAnimationFrame(onReady);
      }}
      aria-hidden="true"
    >
      <PerformanceMonitor
        onDecline={() => setDpr((d) => Math.max(0.75, d - 0.25))}
        onIncline={() => setDpr((d) => Math.min(tier === 2 ? 1.75 : 1.25, d + 0.25))}
      />
      {/* Estudio: caja de luz arriba, tiras de contraluz neón a los lados (reflejos). */}
      <Environment resolution={64} frames={1}>
        <Lightformer
          form="rect"
          intensity={2.2}
          position={[0, 5, 1]}
          scale={[6, 3, 1]}
          rotation-x={Math.PI / 2}
        />
        <Lightformer form="rect" intensity={1.2} position={[0, 1.5, 5]} scale={[4, 2, 1]} />
        <Lightformer
          form="rect"
          intensity={3}
          color="#00e600"
          position={[-4, 1.2, -1]}
          scale={[0.6, 4, 1]}
          rotation-y={Math.PI / 2}
        />
        <Lightformer
          form="rect"
          intensity={2.5}
          color="#ff4fd8"
          position={[4, 1.2, -1]}
          scale={[0.6, 4, 1]}
          rotation-y={-Math.PI / 2}
        />
      </Environment>
      <ambientLight intensity={0.15} />
      <directionalLight position={[-2.2, 4.5, 3.5]} intensity={2.1} color="#fff8ef" />
      {/* Contraluces: recortan la silueta del vaso; uno toma el color del sabor. */}
      <pointLight position={[-1.6, 1.8, -1.6]} color="#32dc6e" intensity={7} distance={6} />
      <pointLight position={[1.7, 1.4, -1.4]} color={cup.color} intensity={8} distance={6} />
      <Pedestal color={cup.color} />
      <PresentationControls
        global={false}
        cursor
        snap={motion}
        polar={[0, 0]}
        azimuth={[-Math.PI, Math.PI]}
      >
        <SpinningCup {...cup} motion={motion} />
      </PresentationControls>
    </Canvas>
  );
}
