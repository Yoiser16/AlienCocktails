import { createHmac, timingSafeEqual } from "node:crypto";

export type StaffRole = "admin" | "bar";

export interface StaffSession {
  staffId: string;
  role: StaffRole;
  /** Expiración en segundos epoch. */
  exp: number;
}

/** Turno de la barra: la sesión de PIN dura 12 horas. */
export const STAFF_SESSION_SECONDS = 12 * 60 * 60;

const sign = (payload: string, secret: string) =>
  createHmac("sha256", secret).update(`staff:${payload}`).digest("base64url");

/** Sesión del PIN de barra firmada con HMAC: `<payload base64url>.<firma>`. */
export function encodeStaffSession(session: StaffSession, secret: string): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export function decodeStaffSession(
  token: string | undefined,
  secret: string,
  nowSeconds: number,
): StaffSession | null {
  if (!token) return null;
  const [payload, given] = token.split(".");
  if (!payload || !given) return null;
  const expected = Buffer.from(sign(payload, secret));
  const actual = Buffer.from(given);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString()) as Partial<StaffSession>;
    if (
      typeof data.staffId !== "string" ||
      (data.role !== "admin" && data.role !== "bar") ||
      typeof data.exp !== "number" ||
      data.exp <= nowSeconds
    ) {
      return null;
    }
    return { staffId: data.staffId, role: data.role, exp: data.exp };
  } catch {
    return null;
  }
}

/** Bloqueo tras varios PIN errados: 5 intentos, luego 15 minutos. */
export const PIN_MAX_ATTEMPTS = 5;
export const PIN_LOCK_MINUTES = 15;

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}
