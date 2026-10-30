import { CanvasTexture, LinearFilter, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

// La etiqueta envuelve todo el vaso: proporción ≈ circunferencia / alto.
// Coordenadas de dibujo en 2048×820; el lienzo real se escala para dibujar menos píxeles.
const W = 2048;
const H = 820;
const RESOLUTION = 0.625;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** PRNG con semilla para que la etiqueta salga igual siempre. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INK = "#0b2410";

function planet(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, ring: boolean) {
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, "#2f5a1f");
  g.addColorStop(1, INK);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  // bandas
  ctx.strokeStyle = "rgba(160,220,90,0.35)";
  ctx.lineWidth = r * 0.08;
  for (const k of [-0.35, 0, 0.35]) {
    ctx.beginPath();
    ctx.ellipse(x, y + k * r, r * Math.sqrt(1 - k * k) * 0.98, r * 0.1, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (ring) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = r * 0.12;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.25, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function ufo(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(0, 0, 70 * s, 18 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -12 * s, 30 * s, 24 * s, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = "#b7f36b";
  for (const dx of [-40, -14, 14, 40]) {
    ctx.beginPath();
    ctx.arc(dx * s, 2 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Silueta de alien de pie (cabeza grande, ojos almendrados), como las de la parte baja del vaso. */
function alienSilhouette(ctx: CanvasRenderingContext2D, x: number, base: number, h: number) {
  const head = h * 0.22;
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(x, base - h + head, head * 0.85, head, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - h * 0.05, base - h + head * 1.8, h * 0.1, h * 0.1);
  ctx.beginPath();
  ctx.moveTo(x - h * 0.18, base - h * 0.56);
  ctx.quadraticCurveTo(x, base - h * 0.66, x + h * 0.18, base - h * 0.56);
  ctx.lineTo(x + h * 0.14, base - h * 0.2);
  ctx.lineTo(x - h * 0.14, base - h * 0.2);
  ctx.fill();
  ctx.fillRect(x - h * 0.12, base - h * 0.22, h * 0.08, h * 0.22);
  ctx.fillRect(x + h * 0.04, base - h * 0.22, h * 0.08, h * 0.22);
  ctx.strokeStyle = INK;
  ctx.lineWidth = h * 0.06;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.17, base - h * 0.54);
  ctx.lineTo(x - h * 0.27, base - h * 0.28);
  ctx.moveTo(x + h * 0.17, base - h * 0.54);
  ctx.lineTo(x + h * 0.27, base - h * 0.28);
  ctx.stroke();
  ctx.fillStyle = "#b7f36b";
  ctx.beginPath();
  ctx.ellipse(
    x - head * 0.35,
    base - h + head * 1.05,
    head * 0.22,
    head * 0.12,
    0.5,
    0,
    Math.PI * 2,
  );
  ctx.ellipse(
    x + head * 0.35,
    base - h + head * 1.05,
    head * 0.22,
    head * 0.12,
    -0.5,
    0,
    Math.PI * 2,
  );
  ctx.fill();
}

function lightning(ctx: CanvasRenderingContext2D, rand: () => number, x: number, y: number) {
  ctx.strokeStyle = "rgba(240,255,200,0.55)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y);
  let cx = x;
  let cy = y;
  for (let i = 0; i < 7; i++) {
    cx += (rand() - 0.5) * 90;
    cy += 30 + rand() * 30;
    ctx.lineTo(cx, cy);
  }
  ctx.stroke();
}

function plate(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.08);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.roundRect(-230, -80, 460, 160, 26);
  ctx.fill();
  ctx.fillStyle = "#f5f9ee";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "900 40px 'Arial Black', Arial, sans-serif";
  ctx.fillText("SOMOS", 0, -42);
  ctx.font = "900 46px 'Arial Black', Arial, sans-serif";
  ctx.fillText("COMUNIDAD", 0, 4);
  ctx.font = "900 62px 'Arial Black', Arial, sans-serif";
  ctx.fillText("ALIEN", 0, 56);
  ctx.restore();
}

/**
 * Etiqueta verde lima del vaso, recreada de la foto real: galaxia verde, planetas, ovnis,
 * rayos, siluetas de aliens, la placa "Somos Comunidad Alien", el logo y el contacto.
 */
export async function createLabelTexture(): Promise<CanvasTexture> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(W * RESOLUTION);
  canvas.height = Math.round(H * RESOLUTION);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");
  ctx.scale(RESOLUTION, RESOLUTION);
  const rand = seeded(29);

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#b9ec5c");
  bg.addColorStop(0.55, "#8fd43f");
  bg.addColorStop(1, "#5fae25");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Nebulosa: manchas oscuras difusas.
  for (let i = 0; i < 26; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 80 + rand() * 220;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(20,70,10,0.32)");
    g.addColorStop(1, "rgba(20,70,10,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Estrellas
  ctx.fillStyle = "rgba(250,255,230,0.85)";
  for (let i = 0; i < 160; i++) {
    ctx.beginPath();
    ctx.arc(rand() * W, rand() * H * 0.8, rand() * 2.4 + 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 5; i++) lightning(ctx, rand, 150 + i * 420 + rand() * 100, 20 + rand() * 120);

  planet(ctx, 260, 210, 70, false);
  planet(ctx, 1240, 160, 54, true);
  planet(ctx, 1860, 320, 64, false);
  ufo(ctx, 640, 120, 1, -0.12);
  ufo(ctx, 1560, 110, 0.8, 0.1);
  ufo(ctx, 980, 560, 0.6, 0.18);

  // Fila de aliens en la base.
  for (let i = 0; i < 9; i++) {
    alienSilhouette(ctx, 90 + i * 232 + rand() * 40, H - 6, 150 + rand() * 60);
  }

  plate(ctx, 560, 400);

  try {
    const logo = await loadImage("/brand/logo.png");
    ctx.drawImage(logo, 1290, 170, 460, 460);
  } catch {
    // sin logo, la etiqueta sigue siendo reconocible
  }

  ctx.fillStyle = INK;
  ctx.font = "800 44px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("☎ 300 572 80 22", 560, 560);
  ctx.font = "700 30px Arial, sans-serif";
  ctx.fillText("@somoscomunidadalien", 560, 606);

  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = 4;
  return texture;
}

/** Textura de las perlitas del icopor (para el relieve del vaso). Pequeña y repetida. */
export function createFoamBumpTexture(): Texture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");
  const rand = seeded(7);
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 4;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(128,128,128,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new CanvasTexture(canvas);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(8, 4);
  return t;
}

/** Textura granulada del granizado (hielo raspado), en escala de grises para teñir con el sabor. */
export function createSlushTexture(): Texture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");
  const rand = seeded(13);
  ctx.fillStyle = "#d8d8d8";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const v = 170 + Math.floor(rand() * 85);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(rand() * size, rand() * size, 1 + rand() * 3, 1 + rand() * 3);
  }
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}
