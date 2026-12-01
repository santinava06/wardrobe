import { test } from "node:test";
import assert from "node:assert/strict";
import type { Clothing } from "../src/modules/closet/queries";
import { roulette, clothingGroup } from "../src/modules/outfits/roulette";

function item(
  name: string,
  category: string,
  season = "Todo el año",
  status = "AVAILABLE",
  parent?: string,
): Clothing {
  return {
    id: name,
    name,
    season,
    status,
    category: { name: category, parent: parent ? { name: parent } : null },
  } as Clothing;
}

test("ruleta utiliza categorías principales y subcategorías disponibles de temporada compatible", () => {
  const items = [
    item("Remera", "Lino", "Verano", "AVAILABLE", "Remeras"),
    item("Jeans", "Jeans", "Todo el año"),
    item("Botas", "Botas", "Verano"),
    item("Lavado", "Camisas", "Verano", "LAUNDRY"),
  ];
  assert.equal(clothingGroup(items[0]), "top");
  assert.deepEqual(
    roulette(items, () => 0)?.map((item) => item.id),
    ["Remera", "Jeans", "Botas"],
  );
});

test("ruleta evita combinaciones incompatibles, incompletas o no disponibles", () => {
  assert.equal(
    roulette([
      item("Camisa", "Camisas", "Verano"),
      item("Jeans", "Jeans", "Invierno"),
      item("Zapatos", "Zapatos"),
    ]),
    null,
  );
  assert.equal(
    roulette([
      item("Remera", "Remeras"),
      item("Jeans", "Jeans"),
      item("Zapatos", "Zapatos", "Todo el año", "LAUNDRY"),
    ]),
    null,
  );
  assert.equal(
    roulette([
      item("Vestido", "Personalizada"),
      item("Jeans", "Jeans"),
      item("Zapatos", "Zapatos"),
    ]),
    null,
  );
});

test("ruleta reconoce alias habituales en categorías personalizadas", () => {
  assert.deepEqual(
    roulette([
      item("Básica", "Tops diarios"),
      item("Sastrero", "Prendas inferiores"),
      item("Urbanas", "Calzado urbano"),
    ], () => 0)?.map((item) => item.id),
    ["Básica", "Sastrero", "Urbanas"],
  );
});
