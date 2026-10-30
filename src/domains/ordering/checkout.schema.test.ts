import { describe, expect, it } from "vitest";
import { checkoutSchema } from "./checkout.schema";

const line = {
  productId: "00000000-0000-4000-8000-000000000001",
  variantId: "00000000-0000-4000-8000-000000000002",
  quantity: 1,
  selections: [],
};
const base = { lines: [line], consent: true, payment: "cash" };

describe("checkoutSchema", () => {
  it("normaliza el celular colombiano (espacios, +57)", () => {
    const r = checkoutSchema.parse({
      ...base,
      mode: "pickup",
      name: "Ana",
      phone: "+57 300 123 4567",
    });
    expect(r.mode === "pickup" && r.phone).toBe("3001234567");
  });

  it("rechaza celulares que no son móviles colombianos", () => {
    const r = checkoutSchema.safeParse({
      ...base,
      mode: "pickup",
      name: "Ana",
      phone: "6044445566",
    });
    expect(r.success).toBe(false);
  });

  it("domicilio exige zona y dirección", () => {
    const r = checkoutSchema.safeParse({
      ...base,
      mode: "delivery",
      name: "Ana",
      phone: "3001234567",
    });
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path[0])).toEqual(
      expect.arrayContaining(["zoneId", "neighborhood", "address"]),
    );
  });

  it("en la mesa el nombre es opcional y no pide celular", () => {
    const r = checkoutSchema.safeParse({ ...base, mode: "table", tableToken: "abc", name: "" });
    expect(r.success).toBe(true);
  });

  it("sin consentimiento no hay pedido", () => {
    const r = checkoutSchema.safeParse({
      ...base,
      consent: false,
      mode: "table",
      tableToken: "abc",
    });
    expect(r.success).toBe(false);
  });

  it("no acepta pedidos vacíos ni cantidades absurdas", () => {
    expect(
      checkoutSchema.safeParse({ ...base, lines: [], mode: "table", tableToken: "a" }).success,
    ).toBe(false);
    expect(
      checkoutSchema.safeParse({
        ...base,
        lines: [{ ...line, quantity: 500 }],
        mode: "table",
        tableToken: "a",
      }).success,
    ).toBe(false);
  });
});
