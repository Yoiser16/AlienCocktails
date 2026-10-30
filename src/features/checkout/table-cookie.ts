/** Cookie que deja el QR de mesa: el token firmado (el servidor lo vuelve a validar) y el número. */
export const TABLE_COOKIE = "alien_mesa";
/** Una noche de rumba: después de esto el QR se vuelve a escanear. */
export const TABLE_COOKIE_MAX_AGE = 60 * 60 * 10;

export interface TableSession {
  token: string;
  number: number;
}

export function parseTableCookie(value: string | undefined): TableSession | null {
  if (!value) return null;
  try {
    const data = JSON.parse(decodeURIComponent(value)) as Partial<TableSession>;
    return typeof data.token === "string" && typeof data.number === "number"
      ? { token: data.token, number: data.number }
      : null;
  } catch {
    return null;
  }
}
