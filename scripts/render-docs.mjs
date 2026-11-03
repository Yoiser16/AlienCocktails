// Genera los PDF de docs/ desde su HTML con Chromium (Playwright).
//   npm run docs:pdf        → docs/Documentacion-Alien-Ice-Cocktails.pdf (desde docs/fuente)
//   npm run propuesta:pdf   → docs/Propuesta-Alien-Ice-Cocktails.pdf (desde docs/propuesta)
// Las fuentes vienen de Google Fonts, así que necesita internet.
import { chromium } from "@playwright/test";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const DOCS = {
  documentacion: ["fuente/documentacion.html", "Documentacion-Alien-Ice-Cocktails.pdf"],
  propuesta: ["propuesta/propuesta.html", "Propuesta-Alien-Ice-Cocktails.pdf"],
};

const which = process.argv[2] ?? "documentacion";
const entry = DOCS[which];
if (!entry) {
  console.error(`Documento desconocido "${which}". Opciones: ${Object.keys(DOCS).join(", ")}`);
  process.exit(1);
}
const [from, to] = entry;
const source = fileURLToPath(new URL(`../docs/${from}`, import.meta.url));
const output = fileURLToPath(new URL(`../docs/${to}`, import.meta.url));

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(source).href, { waitUntil: "networkidle", timeout: 120_000 });
  // Sin esto, a veces imprime antes de que lleguen las fuentes o las imágenes y el PDF sale cortado.
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((img) =>
        img.complete ? null : new Promise((ok) => img.addEventListener("load", ok, { once: true })),
      ),
    );
  });
  await page.pdf({ path: output, preferCSSPageSize: true, printBackground: true });
} finally {
  await browser.close();
}

const pages = (readFileSync(output, "latin1").match(/\/Type \/Page$/gm) ?? []).length;
const kb = Math.round(statSync(output).size / 1024);
console.log(`✓ PDF listo: docs/${to} (${pages} páginas, ${kb} KB)`);
