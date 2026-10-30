"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import type { CanvasTexture, Group, InstancedMesh, Mesh, MeshStandardMaterial } from "three";
import {
  Color,
  DoubleSide,
  LatheGeometry,
  MathUtils,
  Matrix4,
  Quaternion,
  Vector2,
  Vector3,
} from "three";
import { createLabelTexture } from "./label-texture";

// Medidas del vaso en unidades de escena (≈ 1 unidad = 10 cm).
const BOTTOM_R = 0.42;
const TOP_R = 0.56;
const HEIGHT = 1.5;
const DOME_R = 0.58;
const DOME_H = 0.34;
const LABEL = { from: 0.42, to: 1.08 };

const radiusAt = (y: number) => BOTTOM_R + ((TOP_R - BOTTOM_R) * y) / HEIGHT;

function cupGeometry() {
  const profile = [
    new Vector2(0, 0),
    new Vector2(BOTTOM_R, 0),
    new Vector2(TOP_R, HEIGHT),
    new Vector2(TOP_R + 0.03, HEIGHT + 0.01),
    new Vector2(TOP_R + 0.03, HEIGHT + 0.06),
    new Vector2(TOP_R - 0.01, HEIGHT + 0.06),
  ];
  return new LatheGeometry(profile, 48);
}

function labelGeometry() {
  const steps = 8;
  const profile = Array.from({ length: steps + 1 }, (_, i) => {
    const y = LABEL.from + ((LABEL.to - LABEL.from) * i) / steps;
    return new Vector2(radiusAt(y) + 0.004, y);
  });
  return new LatheGeometry(profile, 48);
}

/** Altura de la superficie del domo de granizado a una distancia r del eje. */
export function domeSurfaceY(r: number): number {
  const t = Math.min(1, r / DOME_R);
  return HEIGHT + 0.04 + DOME_H * Math.sqrt(1 - t * t);
}

export type ToppingShape = "pearl" | "gummy";

export interface ToppingPiece {
  key: string;
  color: string;
  shape: ToppingShape;
}

interface Particle {
  key: string;
  pos: Vector3;
  vel: Vector3;
  spin: Vector3;
  rot: Vector3;
  resting: boolean;
  size: number;
}

const GRAVITY = -6;
const dummy = new Matrix4();
const quat = new Quaternion();
const scaleV = new Vector3();
const spinX = new Quaternion();
const spinY = new Quaternion();
const AXIS_X = new Vector3(1, 0, 0);
const AXIS_Y = new Vector3(0, 1, 0);

function spawn(key: string, size: number, index: number): Particle {
  // Ángulo determinista por índice para que no se amontonen.
  const angle = index * 2.399 + Math.random() * 0.4;
  const r = 0.08 + Math.random() * 0.34;
  return {
    key,
    pos: new Vector3(Math.cos(angle) * r, 3 + Math.random() * 0.8, Math.sin(angle) * r),
    vel: new Vector3(0, -0.5 - Math.random(), 0),
    spin: new Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
    rot: new Vector3(),
    resting: false,
    size,
  };
}

/** Toppings que caen dentro del vaso y se quedan sobre el domo. Un InstancedMesh por forma. */
function Toppings({ pieces, shape }: { pieces: ToppingPiece[]; shape: ToppingShape }) {
  const mesh = useRef<InstancedMesh>(null);
  const particles = useRef(new Map<string, Particle>());
  const max = 24;
  const size = shape === "pearl" ? 0.055 : 0.05;

  useEffect(() => {
    const current = particles.current;
    const wanted = new Set(pieces.map((p) => p.key));
    for (const key of current.keys()) if (!wanted.has(key)) current.delete(key);
    pieces.forEach((p, i) => {
      if (!current.has(p.key)) current.set(p.key, spawn(p.key, size, i));
    });
    const m = mesh.current;
    if (!m) return;
    const color = new Color();
    pieces.slice(0, max).forEach((p, i) => m.setColorAt(i, color.set(p.color)));
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.count = Math.min(pieces.length, max);
  }, [pieces, size]);

  useFrame((_, rawDelta) => {
    const m = mesh.current;
    if (!m) return;
    const delta = Math.min(rawDelta, 1 / 30);
    let i = 0;
    for (const piece of pieces.slice(0, max)) {
      const p = particles.current.get(piece.key);
      if (!p) continue;
      if (!p.resting) {
        p.vel.y += GRAVITY * delta;
        p.pos.addScaledVector(p.vel, delta);
        p.rot.addScaledVector(p.spin, delta);
        const floor = domeSurfaceY(Math.hypot(p.pos.x, p.pos.z)) + p.size * 0.6;
        if (p.pos.y <= floor) {
          p.pos.y = floor;
          if (Math.abs(p.vel.y) > 0.6) {
            p.vel.y *= -0.32;
            p.spin.multiplyScalar(0.5);
          } else {
            p.resting = true;
          }
        }
      }
      quat
        .copy(spinX.setFromAxisAngle(AXIS_X, p.rot.x))
        .multiply(spinY.setFromAxisAngle(AXIS_Y, p.rot.y));
      scaleV.set(1, shape === "gummy" ? 1.3 : 1, 1);
      m.setMatrixAt(i++, dummy.compose(p.pos, quat, scaleV));
    }
    m.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, max]} frustumCulled={false}>
      {shape === "pearl" ? (
        <sphereGeometry args={[size, 14, 10]} />
      ) : (
        <capsuleGeometry args={[size * 0.8, size * 0.9, 3, 8]} />
      )}
      <meshStandardMaterial roughness={shape === "pearl" ? 0.15 : 0.45} metalness={0} />
    </instancedMesh>
  );
}

export interface CupProps {
  /** Color del granizado. */
  color: string;
  /** Escala por tamaño (8 oz ≈ 0.86, 16 oz ≈ 1.12). */
  scale?: number;
  toppings?: ToppingPiece[];
  /** Cambia para disparar el "escaneo alien" (el vaso se vuelve translúcido un momento). */
  scanKey?: string;
  /** Recibe el grupo del vaso para que la escena lo anime (flotar, girar). */
  groupRef?: RefObject<Group | null>;
}

const SCAN_SECONDS = 1.4;

export function Cup({ color, scale = 1, toppings = [], scanKey, groupRef }: CupProps) {
  const localGroup = useRef<Group>(null);
  const group = groupRef ?? localGroup;
  const [label, setLabel] = useState<CanvasTexture | null>(null);
  const geometry = useMemo(() => ({ cup: cupGeometry(), label: labelGeometry() }), []);
  const target = useMemo(() => new Color(color), [color]);
  const slush = useRef<MeshStandardMaterial>(null);
  const liquid = useRef<MeshStandardMaterial>(null);
  const foam = useRef<MeshStandardMaterial>(null);
  const labelMat = useRef<MeshStandardMaterial>(null);
  const scanRing = useRef<Mesh>(null);
  const scan = useRef({ t: SCAN_SECONDS, key: scanKey });

  useEffect(() => {
    let disposed = false;
    let created: CanvasTexture | null = null;
    createLabelTexture()
      .then((t) => {
        created = t;
        if (disposed) t.dispose();
        else setLabel(t);
      })
      .catch(() => setLabel(null));
    return () => {
      disposed = true;
      created?.dispose();
    };
  }, []);

  useEffect(
    () => () => {
      geometry.cup.dispose();
      geometry.label.dispose();
    },
    [geometry],
  );

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 1 / 20);
    if (scan.current.key !== scanKey) scan.current = { t: 0, key: scanKey };
    scan.current.t = Math.min(SCAN_SECONDS, scan.current.t + delta);
    // 0 → 1 → 0 a lo largo del escaneo.
    const s = Math.sin((scan.current.t / SCAN_SECONDS) * Math.PI);

    for (const mat of [slush.current, liquid.current]) {
      if (!mat) continue;
      mat.color.lerp(target, 1 - Math.exp(-6 * delta));
      mat.emissive.copy(mat.color).multiplyScalar(0.18 + s * 0.35);
    }
    if (foam.current) {
      foam.current.opacity = 1 - s * 0.78;
      foam.current.emissive.setRGB(0, 0.9 * s, 0);
    }
    if (labelMat.current) labelMat.current.opacity = 1 - s * 0.85;
    if (scanRing.current) {
      scanRing.current.visible = s > 0.02;
      const y = (scan.current.t / SCAN_SECONDS) * (HEIGHT + 0.3);
      scanRing.current.position.y = y;
      const r = radiusAt(Math.min(y, HEIGHT)) + 0.02;
      scanRing.current.scale.setScalar(r);
    }
    const g = group.current;
    if (g) g.scale.setScalar(MathUtils.damp(g.scale.x, scale, 5, delta));
  });

  const byShape = (shape: ToppingShape) => toppings.filter((t) => t.shape === shape);

  return (
    <group ref={group}>
      {/* Vaso de icopor */}
      <mesh geometry={geometry.cup}>
        <meshStandardMaterial
          ref={foam}
          color="#f3f5f2"
          roughness={0.92}
          side={DoubleSide}
          transparent
          depthWrite
        />
      </mesh>
      {/* Etiqueta */}
      <mesh geometry={geometry.label}>
        {/* key: three no recompila el shader al pasar de sin textura a con textura. */}
        <meshStandardMaterial
          key={label ? "with-label" : "plain"}
          ref={labelMat}
          map={label}
          color={label ? "#ffffff" : "#00c850"}
          roughness={0.6}
          transparent
        />
      </mesh>
      {/* Líquido interior (se ve durante el escaneo) */}
      <mesh position={[0, HEIGHT / 2, 0]}>
        <cylinderGeometry args={[TOP_R - 0.05, BOTTOM_R - 0.05, HEIGHT - 0.06, 32, 1, true]} />
        <meshStandardMaterial ref={liquid} color={color} roughness={0.35} side={DoubleSide} />
      </mesh>
      {/* Domo de granizado */}
      <mesh position={[0, HEIGHT + 0.04, 0]} scale={[1, DOME_H / DOME_R, 1]}>
        <sphereGeometry args={[DOME_R, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial ref={slush} color={color} roughness={0.5} />
      </mesh>
      {/* Pitillo */}
      <mesh position={[0.16, HEIGHT + 0.55, 0.05]} rotation={[0, 0, -0.22]}>
        <cylinderGeometry args={[0.035, 0.035, 1.1, 12]} />
        <meshStandardMaterial color="#ff4fa3" roughness={0.4} />
      </mesh>
      {/* Anillo del escaneo */}
      <mesh ref={scanRing} rotation={[Math.PI / 2, 0, 0]} visible={false}>
        <torusGeometry args={[1, 0.012, 6, 64]} />
        <meshBasicMaterial color="#00e600" toneMapped={false} />
      </mesh>
      <Toppings pieces={byShape("pearl")} shape="pearl" />
      <Toppings pieces={byShape("gummy")} shape="gummy" />
    </group>
  );
}
