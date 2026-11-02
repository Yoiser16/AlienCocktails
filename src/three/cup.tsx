"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  BackSide,
  Color,
  DoubleSide,
  LatheGeometry,
  MathUtils,
  Matrix4,
  Quaternion,
  Vector2,
  Vector3,
  type CanvasTexture,
  type Group,
  type InstancedMesh,
  type MeshStandardMaterial,
  type Texture,
} from "three";
import { createFoamBumpTexture, createLabelTexture, createSlushTexture } from "./label-texture";

// Vaso de icopor de 16 oz (≈ 1 unidad = 10 cm).
const BOTTOM_R = 0.4;
const TOP_R = 0.57;
const HEIGHT = 1.62;
const WALL = 0.035;
const LABEL = { from: 0.06, to: 1.3 };
/** Nivel del granizado: casi a ras del borde, como en la foto. */
const LIQUID_Y = HEIGHT - 0.09;

const radiusAt = (y: number) => BOTTOM_R + ((TOP_R - BOTTOM_R) * y) / HEIGHT;
const LIQUID_R = radiusAt(LIQUID_Y) - WALL;

// El granizado sobresale en domo (casquete esférico de altura DOME_H sobre LIQUID_Y).
const DOME_H = 0.14;
const DOME_RS = (LIQUID_R ** 2 + DOME_H ** 2) / (2 * DOME_H);
const DOME_THETA = Math.asin(LIQUID_R / DOME_RS);
const DOME_CENTER_Y = LIQUID_Y + DOME_H - DOME_RS;
/** Altura de la superficie del domo a una distancia d del eje. */
const domeY = (x: number, z: number) =>
  DOME_CENTER_Y + Math.sqrt(Math.max(0, DOME_RS ** 2 - x * x - z * z));

function lathe(points: [number, number][], segments = 64) {
  return new LatheGeometry(
    points.map(([r, y]) => new Vector2(r, y)),
    segments,
  );
}

function cupGeometries() {
  const outer = lathe([
    [0, 0],
    [BOTTOM_R - 0.02, 0],
    [BOTTOM_R, 0.02],
    [TOP_R, HEIGHT],
  ]);
  const inner = lathe([
    [TOP_R - WALL, HEIGHT],
    [BOTTOM_R - WALL, 0.05],
  ]);
  const steps = 10;
  const label = lathe(
    Array.from({ length: steps + 1 }, (_, i) => {
      const y = LABEL.from + ((LABEL.to - LABEL.from) * i) / steps;
      return [radiusAt(y) + 0.003, y] as [number, number];
    }),
  );
  return { outer, inner, label };
}

/** Giro del vaso que deja el logo de la etiqueta de frente a la cámara (+z). */
export const LOGO_FRONT = 1.63;

export type ToppingShape = "pearl" | "gummy";

export interface ToppingPiece {
  key: string;
  color: string;
  shape: ToppingShape;
}

interface Particle {
  pos: Vector3;
  /** Altura de reposo sobre el domo. */
  rest: number;
  vel: number;
  rot: Vector3;
  spin: Vector3;
  floating: boolean;
  phase: number;
}

const GRAVITY = -7;
const MAX_PIECES = 30;
const matrix = new Matrix4();
const quat = new Quaternion();
const qx = new Quaternion();
const qy = new Quaternion();
const posV = new Vector3();
const scaleV = new Vector3();
const AXIS_X = new Vector3(1, 0, 0);
const AXIS_Y = new Vector3(0, 1, 0);

/** Posición de reposo determinista (espiral de Fibonacci) para que no se amontonen. */
function restSpot(index: number): [number, number] {
  const r = LIQUID_R * 0.82 * Math.sqrt((index + 0.5) / MAX_PIECES);
  const a = index * 2.39996;
  return [Math.cos(a) * r, Math.sin(a) * r];
}

function spawn(index: number, falling: boolean): Particle {
  const [x, z] = restSpot(index);
  const rest = domeY(x, z);
  return {
    pos: new Vector3(x, falling ? rest + 1.6 + (index % 5) * 0.18 : rest, z),
    rest,
    vel: 0,
    rot: new Vector3(index, index * 0.7, 0),
    spin: new Vector3(3 + (index % 3), 2 + (index % 4), 0),
    floating: !falling,
    phase: index * 1.3,
  };
}

/** Toppings: caen dentro del vaso y quedan flotando en el granizado. Un InstancedMesh por forma. */
function Toppings({
  pieces,
  shape,
  motion,
}: {
  pieces: ToppingPiece[];
  shape: ToppingShape;
  motion: boolean;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const particles = useRef(new Map<string, Particle>());
  const size = shape === "pearl" ? 0.05 : 0.045;
  const offset = shape === "gummy" ? 13 : 0;

  useEffect(() => {
    const current = particles.current;
    const wanted = new Set(pieces.map((p) => p.key));
    for (const key of current.keys()) if (!wanted.has(key)) current.delete(key);
    pieces.forEach((p, i) => {
      if (!current.has(p.key)) current.set(p.key, spawn(i + offset, motion));
    });
    const m = mesh.current;
    if (!m) return;
    const color = new Color();
    pieces.slice(0, MAX_PIECES).forEach((p, i) => m.setColorAt(i, color.set(p.color)));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.count = Math.min(pieces.length, MAX_PIECES);
  }, [pieces, offset, motion]);

  useFrame(({ clock }, rawDelta) => {
    const m = mesh.current;
    if (!m) return;
    const delta = Math.min(rawDelta, 1 / 30);
    const t = clock.elapsedTime;
    let i = 0;
    for (const piece of pieces.slice(0, MAX_PIECES)) {
      const p = particles.current.get(piece.key);
      if (!p) continue;
      if (!p.floating) {
        p.vel += GRAVITY * delta;
        p.pos.y += p.vel * delta;
        p.rot.addScaledVector(p.spin, delta);
        if (p.pos.y <= p.rest) {
          p.pos.y = p.rest;
          p.floating = true;
        }
      }
      const bob = p.floating && motion ? Math.sin(t * 1.6 + p.phase) * 0.006 : 0;
      quat
        .copy(qx.setFromAxisAngle(AXIS_X, p.rot.x))
        .multiply(qy.setFromAxisAngle(AXIS_Y, p.rot.y));
      scaleV.set(1, shape === "gummy" ? 1.35 : 1, 1);
      posV.set(p.pos.x, p.pos.y + size * 0.35 + bob, p.pos.z);
      m.setMatrixAt(i++, matrix.compose(posV, quat, scaleV));
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, MAX_PIECES]} frustumCulled={false}>
      {shape === "pearl" ? (
        <sphereGeometry args={[size, 16, 12]} />
      ) : (
        <capsuleGeometry args={[size * 0.75, size * 0.9, 4, 10]} />
      )}
      <meshStandardMaterial roughness={shape === "pearl" ? 0.08 : 0.4} metalness={0} />
    </instancedMesh>
  );
}

/**
 * Los accesorios se ubican por ángulo "visto de frente" (con el logo hacia la cámara):
 * π = izquierda, 0 = derecha. Se convierte a ángulo local sumando el giro del logo.
 */
const local = (frontAngle: number) => frontAngle + LOGO_FRONT;

/** Pitillo rojo inclinado hacia afuera. */
function Straw({ angle }: { angle: number }) {
  return (
    <group position={[Math.cos(angle) * 0.24, LIQUID_Y - 0.4, Math.sin(angle) * 0.24]}>
      <group rotation={[Math.sin(angle) * 0.32, 0, -Math.cos(angle) * 0.32]}>
        <mesh position={[0, 0.7, 0]}>
          <cylinderGeometry args={[0.034, 0.034, 1.4, 16, 1, true]} />
          <meshStandardMaterial
            color="#e8202a"
            roughness={0.18}
            metalness={0.05}
            side={DoubleSide}
          />
        </mesh>
      </group>
    </group>
  );
}

/** Jeringa de shot clavada en el granizado (barril translúcido, émbolo y aletas). */
function Syringe({ angle, tint }: { angle: number; tint: string }) {
  return (
    <group position={[Math.cos(angle) * 0.22, LIQUID_Y - 0.15, Math.sin(angle) * 0.22]}>
      <group rotation={[Math.sin(angle) * 0.45, 0, -Math.cos(angle) * 0.45]}>
        <mesh position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.055, 0.055, 0.8, 16, 1, true]} />
          <meshStandardMaterial color="#eef6ff" transparent opacity={0.35} roughness={0.05} />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.048, 0.048, 0.5, 14]} />
          <meshStandardMaterial color={tint} transparent opacity={0.75} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.85, 0]}>
          <boxGeometry args={[0.22, 0.02, 0.07]} />
          <meshStandardMaterial color="#f4f8ff" transparent opacity={0.6} />
        </mesh>
        <mesh position={[0, 1.0, 0]}>
          <cylinderGeometry args={[0.012, 0.012, 0.32, 8]} />
          <meshStandardMaterial color="#f4f8ff" transparent opacity={0.7} />
        </mesh>
        <mesh position={[0, 1.17, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.015, 16]} />
          <meshStandardMaterial color="#f4f8ff" transparent opacity={0.7} />
        </mesh>
      </group>
    </group>
  );
}

export interface CupProps {
  /** Color del granizado. */
  color: string;
  /** Escala por tamaño (8 oz ≈ 0.86, 16 oz ≈ 1.12). */
  scale?: number;
  toppings?: ToppingPiece[];
  /** Jeringas de shot clavadas en el vaso (máximo 3 visibles). */
  syringes?: number;
  /** false: sin movimiento autónomo (prefers-reduced-motion); los toppings aparecen en su sitio. */
  motion?: boolean;
  /** Grupo del vaso para que la escena lo anime. */
  groupRef?: RefObject<Group | null>;
}

interface CupTextures {
  label: CanvasTexture;
  foam: Texture;
  slush: Texture;
}

export function Cup({
  color,
  scale = 1,
  toppings = [],
  syringes = 0,
  motion = true,
  groupRef,
}: CupProps) {
  const localGroup = useRef<Group>(null);
  const group = groupRef ?? localGroup;
  const [textures, setTextures] = useState<CupTextures | null>(null);
  const geometry = useMemo(() => cupGeometries(), []);
  const target = useMemo(() => new Color(color), [color]);
  const slush = useRef<MeshStandardMaterial>(null);
  const pearls = useMemo(() => toppings.filter((t) => t.shape === "pearl"), [toppings]);
  const gummies = useMemo(() => toppings.filter((t) => t.shape === "gummy"), [toppings]);

  useEffect(() => {
    let disposed = false;
    let created: CupTextures | null = null;
    createLabelTexture()
      .then((label) => {
        created = { label, foam: createFoamBumpTexture(), slush: createSlushTexture() };
        if (disposed) Object.values(created).forEach((t) => t.dispose());
        else setTextures(created);
      })
      .catch(() => setTextures(null));
    return () => {
      disposed = true;
      if (created) Object.values(created).forEach((t) => t.dispose());
    };
  }, []);

  useEffect(() => () => Object.values(geometry).forEach((g) => g.dispose()), [geometry]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 20);
    const mat = slush.current;
    if (mat) {
      // Transición de color al cambiar de sabor (con movimiento reducido también: no desplaza nada).
      mat.color.lerp(target, 1 - Math.exp(-5 * delta));
      mat.emissive.copy(mat.color).multiplyScalar(0.22);
    }
    const g = group.current;
    if (g) g.scale.setScalar(MathUtils.damp(g.scale.x, scale, 5, delta));
  });

  // key: three no recompila el shader si el mapa aparece después de montar el material.
  const texKey = textures ? "tex" : "plain";

  return (
    <group ref={group}>
      {/* Icopor por fuera */}
      <mesh geometry={geometry.outer}>
        <meshStandardMaterial
          key={texKey}
          color="#fbfbf7"
          roughness={0.95}
          bumpMap={textures?.foam ?? null}
          bumpScale={0.6}
        />
      </mesh>
      {/* Icopor por dentro (lo que se ve sobre el granizado) */}
      <mesh geometry={geometry.inner}>
        <meshStandardMaterial
          key={texKey}
          color="#f1f2ec"
          roughness={0.95}
          side={BackSide}
          bumpMap={textures?.foam ?? null}
          bumpScale={0.4}
        />
      </mesh>
      {/* Borde enrollado */}
      <mesh position={[0, HEIGHT, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[TOP_R - WALL / 2, WALL * 0.9, 12, 64]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
      {/* Etiqueta */}
      <mesh geometry={geometry.label}>
        <meshStandardMaterial
          key={texKey}
          map={textures?.label ?? null}
          color={textures ? "#ffffff" : "#8fd43f"}
          roughness={0.55}
        />
      </mesh>
      {/* Granizado */}
      <mesh position={[0, DOME_CENTER_Y, 0]}>
        <sphereGeometry args={[DOME_RS, 48, 10, 0, Math.PI * 2, 0, DOME_THETA]} />
        <meshPhysicalMaterial
          key={texKey}
          ref={slush}
          color={color}
          map={textures?.slush ?? null}
          bumpMap={textures?.slush ?? null}
          bumpScale={0.8}
          roughness={0.42}
          clearcoat={0.7}
          clearcoatRoughness={0.3}
        />
      </mesh>
      <Straw angle={local(2.75)} />
      {Array.from({ length: Math.min(3, syringes) }, (_, i) => (
        <Syringe key={i} angle={local(0.35 - i * 0.9)} tint="#d7263d" />
      ))}
      <Toppings pieces={pearls} shape="pearl" motion={motion} />
      <Toppings pieces={gummies} shape="gummy" motion={motion} />
    </group>
  );
}
