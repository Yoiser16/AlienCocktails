import { describe, expect, it } from "vitest";
import { categoryRowSchema, type CategoryRow } from "./catalog.schema";
import { indexCatalog, toMenu } from "./catalog.logic";

const id = (n: number) => `00000000-0000-4000-8000-${n.toString().padStart(12, "0")}`;

const row: CategoryRow = {
  id: id(1),
  slug: "granizados",
  name: "Granizados Galácticos",
  description: null,
  sort: 1,
  products: [
    {
      id: id(10),
      category_id: id(1),
      slug: "granizado-galactico",
      name: "Granizado Galáctico",
      description: null,
      image_path: null,
      contains_alcohol: true,
      liquor_note: null,
      accent_hex: "#00E600",
      modes: ["delivery", "pickup", "table"],
      configurable: true,
      featured: true,
      available: true,
      sort: 1,
      product_variants: [
        { id: id(22), name: "16 oz", size_oz: 16, price: 15000, available: true, sort: 3 },
        { id: id(20), name: "8 oz", size_oz: 8, price: 8000, available: false, sort: 1 },
        { id: id(21), name: "12 oz", size_oz: 12, price: 12000, available: true, sort: 2 },
      ],
      option_groups: [
        {
          id: id(31),
          name: "Toppings",
          min_select: 0,
          max_select: 6,
          free_quantity: 3,
          extra_unit_price: 1000,
          allow_repeat: false,
          sort: 2,
          options: [],
        },
        {
          id: id(30),
          name: "Sabor",
          min_select: 1,
          max_select: 1,
          free_quantity: 1,
          extra_unit_price: 0,
          allow_repeat: false,
          sort: 1,
          options: [
            {
              id: id(40),
              group_id: id(30),
              name: "Uva",
              description: "Ginebra & vodka",
              price_delta: 0,
              color_hex: "#7B2DBE",
              contains_alcohol: true,
              available: true,
              sort: 1,
            },
          ],
        },
      ],
    },
  ],
};

describe("toMenu", () => {
  it("ordena variantes y grupos, y calcula el precio desde con variantes disponibles", () => {
    const [category] = toMenu([categoryRowSchema.parse(row)]);
    const product = category!.products[0]!;
    expect(product.variants.map((v) => v.name)).toEqual(["8 oz", "12 oz", "16 oz"]);
    expect(product.optionGroups.map((g) => g.name)).toEqual(["Sabor", "Toppings"]);
    expect(product.fromPrice).toBe(12000);
    expect(product.optionGroups[0]!.options[0]!.description).toBe("Ginebra & vodka");
  });

  it("marca agotado un producto sin variantes disponibles", () => {
    const soldOut = structuredClone(row);
    soldOut.products[0]!.product_variants.forEach((v) => (v.available = false));
    const product = toMenu([soldOut])[0]!.products[0]!;
    expect(product.available).toBe(false);
    expect(product.fromPrice).toBeNull();
  });

  it("omite categorías vacías e indexa por id", () => {
    const menu = toMenu([row, { ...row, id: id(2), slug: "vacia", products: [] }]);
    expect(menu).toHaveLength(1);
    expect(indexCatalog(menu).get(id(10))?.slug).toBe("granizado-galactico");
  });

  it("rechaza filas mal formadas", () => {
    expect(() => categoryRowSchema.parse({ ...row, products: [{ slug: 1 }] })).toThrow();
  });
});
