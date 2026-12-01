import { test } from "node:test";
import assert from "node:assert/strict";
import { syncSchema } from "../src/modules/sync/validation";

const id = "0631c376-bc9f-49c3-9e92-28f461d3ed68";
const base = { operationId: id, userId: id, entityId: id, baseUpdatedAt: null };
test("valida la operación y los campos de una prenda sin conexión", () => {
  const item = {
    ...base,
    kind: "clothing",
    values: {
      name: "Camisa",
      description: "",
      categoryId: id,
      primaryColor: "Blanco",
      secondaryColors: "",
      brand: "",
      season: "Verano",
      style: "Casual",
      occasion: "",
      status: "AVAILABLE",
    },
    images: [{ id, source: "new" }],
  };
  assert.equal(syncSchema.safeParse(item).success, true);
  assert.equal(syncSchema.safeParse({ ...item, images: [] }).success, false);
  assert.equal(
    syncSchema.safeParse({ ...item, userId: "ajeno" }).success,
    false,
  );
  assert.equal(
    syncSchema.safeParse({
      ...item,
      values: { ...item.values, status: "otro" },
    }).success,
    false,
  );
});
test("valida las referencias y la versión base de un outfit", () => {
  const outfit = {
    ...base,
    kind: "outfit",
    values: {
      name: "Diario",
      description: "",
      occasion: "",
      season: "Verano",
      style: "",
      itemIds: [id],
      cover: "keep",
    },
  };
  assert.equal(syncSchema.safeParse(outfit).success, true);
  assert.equal(
    syncSchema.safeParse({ ...outfit, baseUpdatedAt: "ayer" }).success,
    false,
  );
  assert.equal(
    syncSchema.safeParse({
      ...outfit,
      values: { ...outfit.values, itemIds: [] },
    }).success,
    false,
  );
});
