import { defineConfig, devices } from "@playwright/test";

// E2E contra el build de producción (`npm run build` antes). Usa la base de datos de .env.local
// y crea pedidos de prueba a nombre de "E2E Prueba" que se borran al terminar.
const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  expect: { timeout: 20_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    ...devices["Pixel 7"],
    // Las pruebas de flujo no dependen del 3D; sin GPU en CI el render por software es lento.
    reducedMotion: "reduce",
  },
  webServer: {
    command: `npx next start -p ${PORT}`,
    port: PORT,
    reuseExistingServer: false,
    timeout: 120_000,
    env: { ORDERING_FORCE_OPEN: "1" },
  },
});
