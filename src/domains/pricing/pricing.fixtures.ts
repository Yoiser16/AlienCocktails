import type { CatalogProduct } from "@/domains/catalog/catalog.types";

const ALL_MODES = ["delivery", "pickup", "table"] as const;

export const granizado: CatalogProduct = {
  id: "granizado",
  slug: "granizado-galactico",
  categoryId: "granizados",
  name: "Granizado Galáctico",
  available: true,
  containsAlcohol: true,
  modes: ALL_MODES,
  variants: [
    { id: "g8", name: "8 oz", price: 8000, sizeOz: 8, available: true },
    { id: "g12", name: "12 oz", price: 12000, sizeOz: 12, available: true },
    { id: "g16", name: "16 oz", price: 15000, sizeOz: 16, available: true },
  ],
  optionGroups: [
    {
      id: "sabor",
      name: "Sabor",
      minSelect: 1,
      maxSelect: 1,
      freeQuantity: 1,
      extraUnitPrice: 0,
      allowRepeat: false,
      options: [
        {
          id: "uva",
          groupId: "sabor",
          name: "Uva",
          priceDelta: 0,
          description: null,
          available: true,
          colorHex: "#7B2D8E",
          containsAlcohol: true,
        },
        {
          id: "mora",
          groupId: "sabor",
          name: "Mora Azul",
          priceDelta: 0,
          description: null,
          available: false,
          colorHex: "#2B4FD8",
          containsAlcohol: true,
        },
      ],
    },
    {
      id: "toppings",
      name: "Toppings",
      minSelect: 0,
      maxSelect: 6,
      freeQuantity: 3,
      extraUnitPrice: 1000,
      allowRepeat: false,
      options: ["perlas-rojas", "perlas-verdes", "gomitas", "chicles", "mentas"].map((id) => ({
        id,
        groupId: "toppings",
        name: id,
        priceDelta: 0,
        description: null,
        available: true,
        colorHex: null,
        containsAlcohol: false,
      })),
    },
    {
      id: "jeringas",
      name: "Jeringas",
      minSelect: 0,
      maxSelect: 5,
      freeQuantity: 0,
      extraUnitPrice: 0,
      allowRepeat: true,
      options: [
        {
          id: "jeringa",
          groupId: "jeringas",
          name: "Jeringa shot",
          priceDelta: 2000,
          description: null,
          available: true,
          colorHex: null,
          containsAlcohol: true,
        },
      ],
    },
  ],
};

export const narguile: CatalogProduct = {
  id: "narguile",
  slug: "narguile",
  categoryId: "narguile",
  name: "Narguile",
  available: true,
  containsAlcohol: false,
  modes: ["table"],
  variants: [{ id: "n1", name: "1 hora", price: 35000, sizeOz: null, available: true }],
  optionGroups: [],
};

export const catalog: ReadonlyMap<string, CatalogProduct> = new Map(
  [granizado, narguile].map((p) => [p.id, p]),
);
