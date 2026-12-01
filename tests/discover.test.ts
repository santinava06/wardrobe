import test from "node:test";
import assert from "node:assert/strict";
import { recommendations } from "@/modules/discover/recommendations";

const item = (id: string, category: string, season = "Todo el año", extra = {}) => ({
  id, name: id, season, style: "Casual", occasion: "Trabajo", status: "AVAILABLE", category: { name: category, parent: null }, images: [], ...extra,
}) as never;

test("discover only uses available seasonal clothing and adds an outer layer in cold rain", () => {
  const results = recommendations([
    item("top", "Remeras", "Invierno"), item("bottom", "Pantalones", "Invierno"), item("shoes", "Botas", "Invierno"), item("coat", "Camperas", "Invierno"), item("summer", "Remeras", "Verano"), item("laundry", "Jeans", "Invierno", { status: "LAUNDRY" }),
  ], { month: 7, occasion: "Trabajo", styles: ["Casual"], excluded: [], weather: { city: "X", temperature: 8, apparentTemperature: 6, precipitation: 2, weatherCode: 61, windSpeed: 10, isDay: true } });
  assert.equal(results.length, 1);
  assert.deepEqual(results[0].items.map((value) => value.id), ["top", "bottom", "shoes", "coat"]);
});

test("discover honors excluded clothing", () => {
  const results = recommendations([item("top", "Remeras", "Verano"), item("bottom", "Shorts", "Verano"), item("shoes", "Zapatillas", "Verano")], { month: 1, occasion: "", styles: [], excluded: ["top"], weather: null });
  assert.equal(results.length, 0);
});
