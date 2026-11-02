import { describe, expect, it } from "vitest";
import { catalog } from "./pricing.fixtures";
import { priceLine, PricingError, type CartLineInput } from "./pricing.logic";

const line = (overrides: Partial<CartLineInput> = {}): CartLineInput => ({
  productId: "granizado",
  variantId: "g12",
  quantity: 1,
  selections: [{ optionId: "uva", quantity: 1 }],
  ...overrides,
});

const expectCode = (fn: () => unknown, code: PricingError["code"]) => {
  try {
    fn();
  } catch (e) {
    expect(e).toBeInstanceOf(PricingError);
    expect((e as PricingError).code).toBe(code);
    return;
  }
  throw new Error(`Se esperaba ${code}`);
};

describe("priceLine", () => {
  it.each([
    ["g8", 8000],
    ["g12", 12000],
    ["g16", 15000],
  ])("cobra el tamaño %s a %i", (variantId, price) => {
    expect(priceLine(line({ variantId }), catalog, "delivery").unitPrice).toBe(price);
  });

  it("incluye hasta 3 toppings sin costo", () => {
    const priced = priceLine(
      line({
        selections: [
          { optionId: "uva", quantity: 1 },
          { optionId: "perlas-rojas", quantity: 1 },
          { optionId: "gomitas", quantity: 1 },
          { optionId: "chicles", quantity: 1 },
        ],
      }),
      catalog,
      "pickup",
    );
    expect(priced.unitPrice).toBe(12000);
  });

  it("cobra cada topping por encima de 3", () => {
    const priced = priceLine(
      line({
        selections: [
          { optionId: "uva", quantity: 1 },
          { optionId: "perlas-rojas", quantity: 1 },
          { optionId: "perlas-verdes", quantity: 1 },
          { optionId: "gomitas", quantity: 1 },
          { optionId: "chicles", quantity: 1 },
          { optionId: "mentas", quantity: 1 },
        ],
      }),
      catalog,
      "pickup",
    );
    expect(priced.unitPrice).toBe(12000 + 2 * 1000);
    expect(priced.options.filter((o) => o.charge > 0).map((o) => o.optionId)).toEqual([
      "chicles",
      "mentas",
    ]);
  });

  it("cobra $2.000 por jeringa y multiplica por la cantidad de la línea", () => {
    const priced = priceLine(
      line({
        quantity: 2,
        selections: [
          { optionId: "uva", quantity: 1 },
          { optionId: "jeringa", quantity: 3 },
        ],
      }),
      catalog,
      "table",
    );
    expect(priced.unitPrice).toBe(12000 + 6000);
    expect(priced.lineTotal).toBe(36000);
  });

  it("exige elegir sabor", () => {
    expectCode(() => priceLine(line({ selections: [] }), catalog, "delivery"), "GROUP_BELOW_MIN");
  });

  it("no permite dos sabores", () => {
    const fake = {
      ...line(),
      selections: [
        { optionId: "uva", quantity: 1 },
        { optionId: "uva", quantity: 1 },
      ],
    };
    expectCode(() => priceLine(fake, catalog, "delivery"), "OPTION_REPEAT_NOT_ALLOWED");
  });

  it("rechaza opciones agotadas", () => {
    expectCode(
      () =>
        priceLine(line({ selections: [{ optionId: "mora", quantity: 1 }] }), catalog, "delivery"),
      "OPTION_UNAVAILABLE",
    );
  });

  it("rechaza opciones de otro producto o inventadas", () => {
    expectCode(
      () =>
        priceLine(
          line({
            selections: [
              { optionId: "uva", quantity: 1 },
              { optionId: "hack", quantity: 1 },
            ],
          }),
          catalog,
          "delivery",
        ),
      "OPTION_NOT_FOUND",
    );
  });

  it("rechaza cantidades inválidas", () => {
    expectCode(() => priceLine(line({ quantity: 0 }), catalog, "delivery"), "INVALID_QUANTITY");
    expectCode(() => priceLine(line({ quantity: 1.5 }), catalog, "delivery"), "INVALID_QUANTITY");
    expectCode(
      () =>
        priceLine(
          line({
            selections: [
              { optionId: "uva", quantity: 1 },
              { optionId: "gomitas", quantity: 2 },
            ],
          }),
          catalog,
          "delivery",
        ),
      "INVALID_QUANTITY",
    );
  });

  it("respeta el máximo de jeringas", () => {
    expectCode(
      () =>
        priceLine(
          line({
            selections: [
              { optionId: "uva", quantity: 1 },
              { optionId: "jeringa", quantity: 6 },
            ],
          }),
          catalog,
          "delivery",
        ),
      "INVALID_QUANTITY",
    );
  });

  it("solo vende narguile en la mesa", () => {
    const narguile = { productId: "narguile", variantId: "n1", quantity: 1, selections: [] };
    expectCode(() => priceLine(narguile, catalog, "delivery"), "MODE_NOT_ALLOWED");
    expect(priceLine(narguile, catalog, "table").lineTotal).toBe(35000);
  });

  it("rechaza productos y variantes que no existen", () => {
    expectCode(() => priceLine(line({ productId: "x" }), catalog, "delivery"), "PRODUCT_NOT_FOUND");
    expectCode(
      () => priceLine(line({ variantId: "g99" }), catalog, "delivery"),
      "VARIANT_NOT_FOUND",
    );
  });
});
