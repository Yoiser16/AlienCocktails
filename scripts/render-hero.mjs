// Fotografía la escena 3D del inicio (alien, nave y vaso) para usarla como imagen de espera
// mientras carga el 3D: public/hero/<hex>.webp + src/three/hero-posters.json.
// Requiere el sitio corriendo (npm run dev o start) en RENDER_BASE_URL (por defecto :3000).
// Uso: npm run render:hero  (volver a correrlo si cambia el sabor del vaso del inicio).
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const BASE = process.env.RENDER_BASE_URL ?? "http://localhost:3000";
const OUT_DIR = "public/hero";
const MANIFEST = "src/three/hero-posters.json";

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
    deviceScaleFactor: 2,
  });
  await context.addInitScript(() => localStorage.setItem("alien-age-ok-v1", "1"));
  const page = await context.newPage();
  await page.goto(BASE, { waitUntil: "load", timeout: 240_000 });
  const hero = page.locator("[data-hero-color]");
  await hero.and(page.locator('[data-hero-ready="true"]')).waitFor({ timeout: 240_000 });
  // La etiqueta del vaso se genera aparte y el alien termina de entrar: unos segundos más.
  await page.waitForTimeout(4000);
  const hex = await hero.getAttribute("data-hero-color");
  // Se mide antes de ocultar la página (un elemento invisible no se puede fotografiar).
  const clip = await page.locator("[data-hero-frame]").boundingBox();

  // Solo los píxeles del 3D: todo lo demás invisible y sin fondo, para obtener transparencia.
  await page.addStyleTag({
    content: `* { visibility: hidden !important; transition: none !important; }
      canvas { visibility: visible !important; }
      html, body, main, .ambient { background: transparent !important; }
      .ambient::before, .ambient::after { display: none !important; }`,
  });
  await page.waitForTimeout(500);
  const png = await page.screenshot({ clip, omitBackground: true, timeout: 60_000 });

  await mkdir(OUT_DIR, { recursive: true });
  const file = `${OUT_DIR}/${hex.slice(1)}.webp`;
  await sharp(png).webp({ quality: 80, alphaQuality: 90 }).toFile(file);
  console.log(`✓ ${file}`);

  const current = JSON.parse(await readFile(MANIFEST, "utf8"));
  const colors = [...new Set([...current, hex])].sort();
  await writeFile(MANIFEST, `${JSON.stringify(colors, null, 2)}\n`);
  console.log(`✓ ${MANIFEST}`);
} finally {
  await browser.close();
}
