import { afterEach, describe, expect, it, vi } from "vitest";

const BASE = {
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_SUPABASE_URL: "https://ejemplo.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
  SUPABASE_SERVICE_ROLE_KEY: "service",
  TABLE_TOKEN_SECRET: "x".repeat(32),
  STAFF_SESSION_SECRET: "y".repeat(32),
  IP_HASH_SALT: "z".repeat(32),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site",
  TURNSTILE_SECRET_KEY: "secret",
};

/** serverEnv guarda el resultado: cada caso carga el módulo de cero con su propio entorno. */
async function loadEnv(extra: Record<string, string>) {
  for (const [k, v] of Object.entries({ ...BASE, ...extra })) vi.stubEnv(k, v);
  vi.resetModules();
  const { serverEnv } = await import("./env");
  return serverEnv();
}

afterEach(() => vi.unstubAllEnvs());

describe("ORDERING_FORCE_OPEN", () => {
  it("se respeta en desarrollo y pruebas", async () => {
    expect((await loadEnv({ ORDERING_FORCE_OPEN: "1" })).ORDERING_FORCE_OPEN).toBe(true);
  });

  it("se ignora en el servidor real (APP_ENV=production)", async () => {
    const env = await loadEnv({ ORDERING_FORCE_OPEN: "1", APP_ENV: "production" });
    expect(env.APP_ENV).toBe("production");
    expect(env.ORDERING_FORCE_OPEN).toBe(false);
  });

  it("APP_ENV es development si no se define", async () => {
    expect((await loadEnv({})).APP_ENV).toBe("development");
  });
});
