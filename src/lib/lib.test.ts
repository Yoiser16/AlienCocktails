import { describe, expect, it } from "vitest";
import { verifyTableToken, signTableToken } from "@/domains/tables/table-token.logic";
import { formatCOP } from "./money";
import { formatMinutes } from "./time";

describe("formatCOP", () => {
  it.each([
    [0, "$0"],
    [800, "$800"],
    [12000, "$12.000"],
    [1250000, "$1.250.000"],
    [-2000, "-$2.000"],
  ])("%i → %s", (n, expected) => expect(formatCOP(n)).toBe(expected));
});

describe("formatMinutes", () => {
  it.each([
    [0, "12:00 a. m."],
    [16 * 60, "4:00 p. m."],
    [3 * 60 + 5, "3:05 a. m."],
  ])("%i → %s", (n, expected) => expect(formatMinutes(n)).toBe(expected));
});

describe("token de mesa", () => {
  const secret = "s3cr3t-de-prueba-con-longitud-suficiente";

  it("firma y verifica", () => {
    const token = signTableToken("mesa-12", 1, secret);
    expect(verifyTableToken(token, secret)).toEqual({ tableId: "mesa-12", version: 1 });
  });

  it("rechaza mesas inventadas o firmas alteradas", () => {
    const token = signTableToken("mesa-12", 1, secret);
    expect(verifyTableToken(token.replace("mesa-12", "mesa-13"), secret)).toBeNull();
    expect(verifyTableToken(`${token}x`, secret)).toBeNull();
    expect(verifyTableToken("mesa-12", secret)).toBeNull();
    expect(verifyTableToken(token, "otro-secreto")).toBeNull();
  });
});
