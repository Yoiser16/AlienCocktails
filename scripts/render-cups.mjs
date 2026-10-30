// Genera las imágenes de vaso por color (public/cups/<hex>.webp) a partir del vaso 3D real.
// Requiere `npm run dev` corriendo en http://localhost:3000 y la base de datos en .env.local.
// Uso: npm run render:cups
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import pg from "pg";
import sharp from "sharp";

const BASE = process.env.RENDER_BASE_URL ?? "http://localhost:3000";
const OUT_DIR = "public/cups";
const MANIFEST = "src/three/cup-renders.json";

const db = new pg.Client({
  connectionString: process.env.SUPABASE_DB_URL,
  ssl: { rejectUnauthorized: false },
});
await db.connect();
// Colores de sabores (grupos de elección única) y acentos de producto.
const { rows } = await db.query(`
  select distinct lower(c) as hex from (
    select o.color_hex as c from options o
    join option_groups g on g.id = o.group_id
    where g.min_select = 1 and g.max_select = 1 and o.color_hex is not null
    union
    select accent_hex from products where accent_hex is not null and active
  ) t order by 1`);
await db.end();

const colors = rows.map((r) => r.hex);
console.log(`Renderizando ${colors.length} colores…`);
await mkdir(OUT_DIR, { recursive: true });

const browser = await chromium.launch({
  args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 700, height: 850 } });
for (const hex of colors) {
  await page.goto(`${BASE}/render/vaso?color=${encodeURIComponent(hex)}`, {
    waitUntil: "networkidle",
  });
  await page.waitForSelector("#cup-stage canvas", { timeout: 60000 });
  // La etiqueta se genera de forma asíncrona; damos tiempo a que aparezca.
  await page.waitForTimeout(2500);
  const png = await page.locator("#cup-stage").screenshot({ omitBackground: true, timeout: 60000 });
  const file = `${OUT_DIR}/${hex.slice(1)}.webp`;
  await sharp(png).trim({ threshold: 1 }).resize({ width: 360 }).webp({ quality: 82 }).toFile(file);
  console.log(`✓ ${file}`);
}
await browser.close();

await writeFile(MANIFEST, `${JSON.stringify(colors, null, 2)}\n`);
console.log(`✓ ${MANIFEST}`);
