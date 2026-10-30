import { expect, test } from "@playwright/test";
import { cleanupOrders, confirmAge, confirmOrder, db, E2E_NAME, tableQrPath } from "./helpers";

test.beforeAll(cleanupOrders);
test.afterAll(cleanupOrders);

test.beforeEach(async ({ page }) => confirmAge(page));

test("pedido a domicilio: precio calculado en el servidor y seguimiento en vivo", async ({
  page,
}) => {
  await page.goto("/menu/granizado-galactico");
  await page.getByText("Mora Azul", { exact: true }).click();
  await page.getByText("16 oz", { exact: true }).first().click();
  await page.getByRole("button", { name: "Agregar cantidad" }).click();
  await page
    .getByRole("button", { name: /Agregar/ })
    .last()
    .click();
  await page.getByRole("link", { name: "Ver mi pedido" }).click();
  await page.getByRole("link", { name: "Continuar" }).click();

  await page.getByLabel("Nombre").fill(E2E_NAME);
  await page.getByLabel("Celular").fill("300 123 4567");
  await page.getByLabel("Barrio").selectOption({ label: "Niquía" });
  await page.getByLabel("Dirección").fill("Calle 54 # 60-12");
  await page.getByRole("checkbox").check();
  // 2 × $15.000 + $4.000 de envío (sin 2x1 si no es miércoles; con 2x1 serían $19.000).
  await expect(
    page.getByRole("button", { name: /Confirmar pedido por \$(34|19)\.000/ }),
  ).toBeVisible();
  await confirmOrder(page);

  await expect(page.locator("#estado-title")).toHaveText(/Recibimos tu pedido/i);

  // La barra mueve el estado: el cliente lo ve sin recargar.
  const token = page.url().split("/pedido/")[1];
  const client = db();
  await client.connect();
  await client.query("update orders set status = 'preparing' where public_token = $1", [token]);
  await client.end();
  await expect(page.locator("#estado-title")).toHaveText(/Preparando tu pedido/i);
});

test("pedido desde la mesa por QR", async ({ page }) => {
  await page.goto(await tableQrPath(1));
  await expect(page).toHaveURL(/\/menu$/);
  await expect(page.getByText("Mesa 1", { exact: true })).toBeVisible();

  await page.goto("/menu/combo-3-shots");
  for (const shot of ["meteorito", "alien", "fuego de marte"]) {
    await page.getByRole("button", { name: `Agregar ${shot}` }).click();
  }
  await page
    .getByRole("button", { name: /Agregar/ })
    .last()
    .click();
  await page.goto("/checkout");
  await expect(page.getByText("Te lo llevamos a la mesa")).toBeVisible();
  await page.getByLabel(/Nombre/).fill(E2E_NAME);
  await page.getByRole("checkbox").check();
  await confirmOrder(page);

  await expect(page.getByText(/Pedido #\d+, mesa 1/)).toBeVisible();
});

test("un QR alterado no asigna mesa", async ({ page }) => {
  const valid = await tableQrPath(1);
  await page.goto(valid.replace(/\.[^.]+$/, ".AAAAAAAAAAAAAAAAAAAAAA"));
  await expect(page).toHaveURL(/mesa=invalida/);
  await expect(page.getByText(/Ese código QR ya no funciona/)).toBeVisible();
});

test("un carrito manipulado no se puede confirmar", async ({ page }) => {
  // Variante inventada: el servidor no la encuentra en la carta y no cotiza.
  await page.addInitScript(() => {
    localStorage.setItem(
      "alien-cart-v1",
      JSON.stringify({
        state: {
          lines: [
            {
              key: "x",
              productId: "00000000-0000-4000-8000-000000000001",
              variantId: "00000000-0000-4000-8000-000000000002",
              quantity: 1,
              selections: [],
              display: {
                unitPrice: 1,
                productName: "Granizado regalado",
                variantName: "16 oz",
                optionNames: [],
                accentHex: null,
                slug: "granizado-galactico",
              },
            },
          ],
        },
        version: 0,
      }),
    );
  });
  await page.goto("/checkout");
  await expect(page.getByText(/ya no está en la carta/)).toBeVisible();
  await expect(page.getByRole("button", { name: /Confirmar pedido/ })).toBeDisabled();
});
