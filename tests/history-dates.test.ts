import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parseCivilDate,
  parseMonth,
  monthKey,
} from "../src/modules/history/dates";

test("valida fechas civiles, incluidos años bisiestos y fechas inexistentes", () => {
  assert.equal(
    parseCivilDate("2024-02-29")?.toISOString(),
    "2024-02-29T00:00:00.000Z",
  );
  assert.equal(parseCivilDate("2025-02-29"), null);
  assert.equal(parseCivilDate("2026-04-31"), null);
  assert.equal(parseCivilDate("0999-01-01"), null);
  assert.equal(parseCivilDate("2026-1-01"), null);
});
test("parsea meses válidos sin cambios de zona horaria", () => {
  assert.equal(monthKey(parseMonth("2026-11")), "2026-11");
  assert.notEqual(monthKey(parseMonth("2026-13")), "2026-13");
});
