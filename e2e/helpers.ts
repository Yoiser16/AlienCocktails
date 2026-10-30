import { createHmac } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import pg from "pg";

export const E2E_NAME = "E2E Prueba";

export function db() {
  return new pg.Client({
    connectionString: process.env.SUPABASE_DB_URL,
    ssl: { rejectUnauthorized: false },
  });
}

/** Borra los pedidos creados por las pruebas (y sus filas hijas por cascada). */
export async function cleanupOrders() {
  const client = db();
  await client.connect();
  await client.query("delete from orders where customer_name = $1", [E2E_NAME]);
  await client.query("delete from rate_limits where key like 'order:%'");
  await client.end();
}

/** Mismo formato que src/domains/tables/table-token.logic.ts. */
export async function tableQrPath(number: number): Promise<string> {
  const client = db();
  await client.connect();
  const { rows } = await client.query<{ id: string; token_version: number }>(
    "select id, token_version from dining_tables where number = $1",
    [number],
  );
  await client.end();
  const table = rows[0];
  if (!table) throw new Error(`No existe la mesa ${number}`);
  const sig = createHmac("sha256", process.env.TABLE_TOKEN_SECRET ?? "")
    .update(`table:${table.id}:${table.token_version}`)
    .digest("base64url")
    .slice(0, 22);
  return `/mesa/${table.id}.${table.token_version}.${sig}`;
}

export async function confirmAge(page: Page) {
  await page.addInitScript(() => localStorage.setItem("alien-age-ok-v1", "1"));
}

/** Espera a que el servidor cotice y el botón de confirmar quede habilitado. */
export async function confirmOrder(page: Page) {
  const button = page.getByRole("button", { name: /Confirmar pedido/ });
  await expect(button).toBeEnabled();
  await button.click();
  await page.waitForURL("**/pedido/**");
}
