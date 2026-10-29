import { parseHHMM, type LocalClock, type Weekday } from "@/lib/time";

export interface BusinessHours {
  weekday: Weekday;
  /** "HH:MM" en hora de Bogotá. */
  opens: string;
  /** "HH:MM"; si es menor o igual que `opens`, el turno termina al día siguiente. */
  closes: string;
}

export interface Closure {
  /** YYYY-MM-DD local. Cierra el turno que empieza ese día. */
  date: string;
}

interface Shift {
  start: number;
  end: number;
}

const DAY = 24 * 60;

function shiftFor(hours: BusinessHours): Shift {
  const start = parseHHMM(hours.opens);
  let end = parseHHMM(hours.closes);
  if (end <= start) end += DAY;
  return { start, end };
}

function previousDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** ¿Está abierto el local en este instante local? Considera turnos que cruzan la medianoche. */
export function isOpen(
  schedule: readonly BusinessHours[],
  closures: readonly Closure[],
  clock: LocalClock,
): boolean {
  const closed = new Set(closures.map((c) => c.date));
  const yesterday = ((clock.weekday + 6) % 7) as Weekday;

  return schedule.some((h) => {
    const shift = shiftFor(h);
    if (h.weekday === clock.weekday && !closed.has(clock.date)) {
      return clock.minutes >= shift.start && clock.minutes < shift.end;
    }
    if (h.weekday === yesterday && !closed.has(previousDate(clock.date))) {
      return clock.minutes + DAY < shift.end;
    }
    return false;
  });
}

export interface NextOpening {
  weekday: Weekday;
  opens: string;
  /** Días a partir de hoy (0 = hoy). */
  inDays: number;
}

/** Próxima apertura a partir de este instante (ignora cierres especiales más allá de una semana). */
export function nextOpening(
  schedule: readonly BusinessHours[],
  closures: readonly Closure[],
  clock: LocalClock,
): NextOpening | null {
  const closed = new Set(closures.map((c) => c.date));
  for (let inDays = 0; inDays <= 7; inDays++) {
    const weekday = ((clock.weekday + inDays) % 7) as Weekday;
    const date = new Date(`${clock.date}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() + inDays);
    if (closed.has(date.toISOString().slice(0, 10))) continue;

    const candidates = schedule
      .filter((h) => h.weekday === weekday)
      .filter((h) => inDays > 0 || parseHHMM(h.opens) > clock.minutes)
      .sort((a, b) => parseHHMM(a.opens) - parseHHMM(b.opens));
    const first = candidates[0];
    if (first) return { weekday, opens: first.opens, inDays };
  }
  return null;
}
