import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { serverEnv } from "@/lib/env";

/**
 * IP del cliente para límites y Turnstile. En producción el tráfico entra por Cloudflare, que
 * escribe la IP real en `cf-connecting-ip` y reemplaza cualquier valor que mande el visitante;
 * `x-forwarded-for` sí lo puede inventar el visitante, así que solo se usa sin Cloudflare (local y
 * pruebas). Requisito del servidor: el firewall acepta solo IPs de Cloudflare, para que nadie
 * llegue directo y falsifique también `cf-connecting-ip`.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("cf-connecting-ip")?.trim() ||
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "desconocida"
  );
}

/** Hash con sal de la IP: sirve para límites y auditoría sin guardar la IP en claro. */
export function hashIp(ip: string): string {
  return createHash("sha256")
    .update(`${serverEnv().IP_HASH_SALT}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}
