/** Montos en pesos colombianos, siempre enteros (sin centavos). */
export type COP = number;

const groupThousands = (n: number): string =>
  Math.abs(Math.trunc(n))
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".");

/** 12000 → "$12.000" · -2000 → "-$2.000" */
export function formatCOP(amount: COP): string {
  return `${amount < 0 ? "-" : ""}$${groupThousands(amount)}`;
}

export function assertCOP(amount: number): asserts amount is COP {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError(`Monto COP inválido: ${amount}`);
  }
}
