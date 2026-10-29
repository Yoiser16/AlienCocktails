import { describe, expect, it } from "vitest";
import { toLocalClock } from "@/lib/time";
import { isOpen, nextOpening, type BusinessHours } from "./schedule.logic";

// Horario de ejemplo: lun–jue y dom 16:00–00:00 · vie–sáb 16:00–03:00
const schedule: BusinessHours[] = [0, 1, 2, 3, 4].map((weekday) => ({
  weekday: weekday as BusinessHours["weekday"],
  opens: "16:00",
  closes: "00:00",
}));
schedule.push(
  { weekday: 5, opens: "16:00", closes: "03:00" },
  { weekday: 6, opens: "16:00", closes: "03:00" },
);

// Bogotá es UTC-5 sin horario de verano.
const bogota = (iso: string) => toLocalClock(new Date(`${iso}-05:00`));

describe("horario de atención", () => {
  it("abierto dentro del turno", () => {
    expect(isOpen(schedule, [], bogota("2026-10-29T20:00:00"))).toBe(true); // jueves
  });

  it("cerrado antes de abrir y justo al cierre", () => {
    expect(isOpen(schedule, [], bogota("2026-10-29T15:59:00"))).toBe(false);
    expect(isOpen(schedule, [], bogota("2026-10-30T00:00:00"))).toBe(false); // jueves → medianoche
  });

  it("turno que cruza la medianoche (sábado 2 a. m. sigue siendo el turno del viernes)", () => {
    expect(isOpen(schedule, [], bogota("2026-10-31T02:30:00"))).toBe(true);
    expect(isOpen(schedule, [], bogota("2026-10-31T03:00:00"))).toBe(false);
  });

  it("un cierre especial cierra el turno completo, incluida la madrugada", () => {
    const closures = [{ date: "2026-10-30" }];
    expect(isOpen(schedule, closures, bogota("2026-10-30T20:00:00"))).toBe(false);
    expect(isOpen(schedule, closures, bogota("2026-10-31T01:00:00"))).toBe(false);
  });

  it("calcula la próxima apertura", () => {
    expect(nextOpening(schedule, [], bogota("2026-10-29T10:00:00"))).toEqual({
      weekday: 4,
      opens: "16:00",
      inDays: 0,
    });
    expect(nextOpening(schedule, [], bogota("2026-10-29T23:00:00"))).toMatchObject({
      weekday: 5,
      inDays: 1,
    });
  });

  it("usa la hora de Bogotá aunque el servidor esté en UTC", () => {
    // 2026-10-30T01:00Z = jueves 8 p. m. en Bogotá
    expect(toLocalClock(new Date("2026-10-30T01:00:00Z"))).toMatchObject({
      weekday: 4,
      minutes: 20 * 60,
      date: "2026-10-29",
    });
  });
});
