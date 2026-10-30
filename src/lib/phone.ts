/** "573005728022" → "300 572 8022" (celulares de Colombia). */
export function formatPhone(international: string): string {
  const digits = international.replace(/\D/g, "").replace(/^57(?=\d{10}$)/, "");
  const match = /^(\d{3})(\d{3})(\d{4})$/.exec(digits);
  return match ? `${match[1]} ${match[2]} ${match[3]}` : international;
}

/** Normaliza un celular colombiano escrito por el cliente a 10 dígitos, o null si no es válido. */
export function normalizeMobile(input: string): string | null {
  const digits = input.replace(/\D/g, "").replace(/^57(?=\d{10}$)/, "");
  return /^3\d{9}$/.test(digits) ? digits : null;
}
