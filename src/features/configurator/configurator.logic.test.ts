import { describe, expect, it } from "vitest";
import { granizado } from "@/domains/pricing/pricing.fixtures";
import { initialPicks, toSelections, updatePicks } from "./configurator.logic";

const [sabor, toppings, jeringas] = granizado.optionGroups as [
  (typeof granizado.optionGroups)[number],
  (typeof granizado.optionGroups)[number],
  (typeof granizado.optionGroups)[number],
];

describe("configurador", () => {
  it("preselecciona el primer sabor disponible o el pedido por URL", () => {
    expect(initialPicks(granizado)).toEqual({ uva: 1 });
    // "mora" está agotada: se ignora la preferencia.
    expect(initialPicks(granizado, "mora")).toEqual({ uva: 1 });
  });

  it("un grupo de sabor reemplaza la elección", () => {
    const picks = updatePicks(sabor, { uva: 1, gomitas: 1 }, "mora", 1);
    expect(picks).toEqual({ gomitas: 1, mora: 1 });
  });

  it("toppings: no deja pasar del máximo", () => {
    let picks = {};
    for (const id of ["perlas-rojas", "perlas-verdes", "gomitas", "chicles", "mentas"]) {
      picks = updatePicks(toppings, picks, id, 1);
    }
    expect(Object.keys(picks)).toHaveLength(5);
    expect(updatePicks({ ...toppings, maxSelect: 5 }, picks, "otro", 1)).toEqual(picks);
  });

  it("jeringas: contador limitado por el máximo del grupo", () => {
    expect(updatePicks(jeringas, {}, "jeringa", 9)).toEqual({ jeringa: 5 });
    expect(updatePicks(jeringas, { jeringa: 2 }, "jeringa", 0)).toEqual({});
  });

  it("convierte a selecciones del carrito", () => {
    expect(toSelections({ uva: 1, jeringa: 2 })).toEqual([
      { optionId: "uva", quantity: 1 },
      { optionId: "jeringa", quantity: 2 },
    ]);
  });
});
