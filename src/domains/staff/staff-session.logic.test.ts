import { describe, expect, it } from "vitest";
import { decodeStaffSession, encodeStaffSession, isValidPin } from "./staff-session.logic";

const secret = "secreto-de-prueba-de-al-menos-32-caracteres";
const session = { staffId: "abc", role: "bar" as const, exp: 2_000 };

describe("sesión de barra", () => {
  it("firma y lee la sesión vigente", () => {
    expect(decodeStaffSession(encodeStaffSession(session, secret), secret, 1_000)).toEqual(session);
  });

  it("rechaza sesiones vencidas", () => {
    expect(decodeStaffSession(encodeStaffSession(session, secret), secret, 2_000)).toBeNull();
  });

  it("rechaza sesiones alteradas (subir de barra a admin)", () => {
    const token = encodeStaffSession(session, secret);
    const [, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ ...session, role: "admin" })).toString("base64url");
    expect(decodeStaffSession(`${forged}.${sig}`, secret, 1_000)).toBeNull();
    expect(decodeStaffSession(token, "otro-secreto", 1_000)).toBeNull();
    expect(decodeStaffSession("basura", secret, 1_000)).toBeNull();
  });

  it("PIN de 4 dígitos", () => {
    expect(isValidPin("1234")).toBe(true);
    expect(isValidPin("123")).toBe(false);
    expect(isValidPin("12a4")).toBe(false);
  });
});
