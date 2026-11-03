import { expect, test } from "@playwright/test";
import { cleanupOrders, confirmAge, confirmOrder, db, E2E_NAME, tableQrPath } from "./helpers";

const STAFF = "E2E Barra";
const TABLET = "E2E Tablet";
const PIN = "4321";

async function cleanupPanel() {
  const client = db();
  await client.connect();
  await client.query("delete from staff_members where name = $1", [STAFF]);
  // Borrar el usuario de Auth de la tablet elimina su fila en devices (cascade).
  await client.query(
    "delete from auth.users where id in (select auth_user_id from devices where name = $1)",
    [TABLET],
  );
  await client.query("delete from rate_limits where key like 'pin:%' or key like 'login:%'");
  await client.end();
}

test.beforeAll(async () => {
  await cleanupOrders();
  await cleanupPanel();
});
test.afterAll(async () => {
  await cleanupOrders();
  await cleanupPanel();
});

test("la barra recibe el pedido en vivo y al moverlo el cliente lo ve", async ({ browser }) => {
  test.setTimeout(150_000);
  const tablet = await (
    await browser.newContext({ viewport: { width: 1280, height: 800 } })
  ).newPage();

  // El admin entra, crea a una persona de barra y vincula la tablet.
  await tablet.goto("/panel/ingresar?siguiente=/barra/vincular");
  await tablet.getByLabel("Correo").fill(process.env.E2E_ADMIN_EMAIL ?? "");
  await tablet.getByLabel("Contraseña").fill(process.env.E2E_ADMIN_PASSWORD ?? "");
  await tablet.getByRole("button", { name: "Entrar" }).click();
  await expect(tablet.getByRole("heading", { name: /Vincular esta tablet/i })).toBeVisible();

  await tablet.goto("/panel/personal");
  await tablet.locator('input[name="name"]').last().fill(STAFF);
  await tablet.locator('input[name="pin"]').last().fill(PIN);
  await tablet.getByRole("button", { name: "Crear" }).click();
  await expect(tablet.getByText("Persona creada")).toBeVisible();

  await tablet.goto("/barra/vincular");
  await tablet.getByLabel("Nombre de la tablet").fill(TABLET);
  await tablet.getByRole("button", { name: "Vincular" }).click();
  await tablet.waitForURL(/\/barra$/);

  // Ingreso con PIN (si hay una sola persona con PIN, el teclado ya la tiene elegida). Se espera a
  // que cargue una de las dos pantallas antes de decidir.
  const chooser = tablet.getByRole("button", { name: STAFF });
  await chooser.or(tablet.getByRole("button", { name: "1", exact: true })).first().waitFor();
  if (await chooser.isVisible()) await chooser.click();
  for (const digit of PIN) await tablet.getByRole("button", { name: digit, exact: true }).click();
  await tablet.waitForURL("**/barra/pedidos");
  await expect(tablet.getByText("En vivo")).toBeVisible();

  // Un cliente pide desde la mesa 2.
  const phone = await browser.newContext({
    viewport: { width: 412, height: 860 },
    reducedMotion: "reduce",
  });
  const customer = await phone.newPage();
  await confirmAge(customer);
  await customer.goto(await tableQrPath(2));
  await customer.goto("/menu/shot");
  await customer.getByText("Meteorito", { exact: true }).click();
  await customer
    .getByRole("button", { name: /Agregar/ })
    .last()
    .click();
  await customer.goto("/checkout");
  await customer.getByLabel(/Nombre/).fill(E2E_NAME);
  await customer.getByRole("checkbox").check();
  await confirmOrder(customer);
  const tracked = customer.getByText(/Pedido #\d+, mesa 2/);
  const number = (await tracked.innerText()).match(/#(\d+)/)?.[1];

  // Aparece en la barra y un toque lo pasa a preparación.
  const card = tablet.locator(`[data-order="${number}"]`);
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Aceptar y preparar" }).click();
  await expect(customer.locator("#estado-title")).toHaveText(/Preparando tu pedido/i);

  // Queda registrado quién lo movió.
  const client = db();
  await client.connect();
  const { rows } = await client.query<{ to_status: string; name: string | null }>(
    `select e.to_status, s.name from order_events e
       join orders o on o.id = e.order_id left join staff_members s on s.id = e.staff_id
     where o.number = $1 order by e.id`,
    [Number(number)],
  );
  await client.end();
  expect(rows.map((r) => `${r.to_status}:${r.name ?? "-"}`)).toEqual([
    "received:-",
    `preparing:${STAFF}`,
  ]);
});

test("sin sesión, el panel y la barra no se dejan ver", async ({ page }) => {
  await page.goto("/panel/menu");
  await expect(page).toHaveURL(/\/panel\/ingresar/);
  await page.goto("/barra/pedidos");
  await expect(page).toHaveURL(/\/barra$/);
  await expect(page.getByText("Esta tablet todavía no está vinculada")).toBeVisible();
});
