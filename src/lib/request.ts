import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { serverEnv } from "@/lib/env";

/** IP del cliente según el proxy (Vercel pone la real primero en x-forwarded-for). */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "desconocida";
}

/** Hash con sal de la IP: sirve para límites y auditoría sin guardar la IP en claro. */
export function hashIp(ip: string): string {
  return createHash("sha256")
    .update(`${serverEnv().IP_HASH_SALT}:${ip}`)
    .digest("hex")
    .slice(0, 32);
}
