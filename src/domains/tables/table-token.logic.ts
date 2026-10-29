import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Token del QR de mesa: `<tableId>.<version>.<firma>`.
 * Subir `version` en la mesa invalida los QR impresos anteriores.
 */
export function signTableToken(tableId: string, version: number, secret: string): string {
  return `${tableId}.${version}.${signature(tableId, version, secret)}`;
}

export function verifyTableToken(
  token: string,
  secret: string,
): { tableId: string; version: number } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [tableId, rawVersion, given] = parts as [string, string, string];
  const version = Number(rawVersion);
  if (!tableId || !Number.isSafeInteger(version) || version < 0) return null;

  const expected = Buffer.from(signature(tableId, version, secret));
  const actual = Buffer.from(given);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return { tableId, version };
}

function signature(tableId: string, version: number, secret: string): string {
  return createHmac("sha256", secret)
    .update(`table:${tableId}:${version}`)
    .digest("base64url")
    .slice(0, 22);
}
