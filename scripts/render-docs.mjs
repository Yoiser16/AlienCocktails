// Genera el PDF de documentación desde docs/fuente/documentacion.html con Chromium (Playwright).
// Uso: npm run docs:pdf  → docs/Documentacion-Alien-Ice-Cocktails.pdf
// Las fuentes vienen de Google Fonts, así que necesita internet.
import { chromium } from "@playwright/test";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const source = fileURLToPath(new URL("../docs/fuente/documentacion.html", import.meta.url));
const output = fileURLToPath(
  new URL("../docs/Documentacion-Alien-Ice-Cocktails.pdf", import.meta.url),
);

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.goto(pathToFileURL(source).href, { waitUntil: "networkidle", timeout: 120_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: output, preferCSSPageSize: true, printBackground: true });
} finally {
  await browser.close();
}

const pages = (readFileSync(output, "latin1").match(/\/Type \/Page$/gm) ?? []).length;
const kb = Math.round(statSync(output).size / 1024);
console.log(`✓ PDF listo: docs/Documentacion-Alien-Ice-Cocktails.pdf (${pages} páginas, ${kb} KB)`);
