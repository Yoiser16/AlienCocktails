import "server-only";
import { z } from "zod";

const secret = z.string().min(32, "Debe tener al menos 32 caracteres");

const serverSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_URL: z.url(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  TABLE_TOKEN_SECRET: secret,
  STAFF_SESSION_SECRET: secret,
  IP_HASH_SALT: secret,
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1),
  TURNSTILE_SECRET_KEY: z.string().min(1),
  /**
   * Ambiente donde corre la app. El servidor real lleva `production`; no se puede deducir de
   * NODE_ENV porque las pruebas E2E también corren el build de producción.
   */
  APP_ENV: z.enum(["development", "production"]).default("development"),
  /** Solo pruebas E2E: permite pedir aunque el local esté cerrado. Ignorado con APP_ENV=production. */
  ORDERING_FORCE_OPEN: z
    .enum(["0", "1"])
    .optional()
    .transform((v) => v === "1" && process.env.APP_ENV !== "production"),
});

export type ServerEnv = z.infer<typeof serverSchema>;

let cached: ServerEnv | undefined;

/** Variables de entorno del servidor, validadas una sola vez. Falla rápido si falta algo. */
export function serverEnv(): ServerEnv {
  if (cached) return cached;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  · ${i.path.join(".")}: ${i.message}`);
    throw new Error(`Variables de entorno inválidas (revisa .env.local):\n${issues.join("\n")}`);
  }
  cached = parsed.data;
  return cached;
}
