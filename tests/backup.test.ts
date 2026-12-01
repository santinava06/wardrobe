import { test } from "node:test";
import assert from "node:assert/strict";
import { backupSchema } from "../src/modules/backup/schema";

const archive = {
  format: "wardrobe-backup",
  version: 1,
  exportedAt: "2026-11-16T12:00:00.000Z",
  profile: {
    name: "Ana",
    theme: "system",
    stylePreferences: ["Casual"],
    city: "Rosario",
    temperatureUnit: "C",
    notificationsEnabled: false,
    avatar: null,
  },
  categories: [],
  clothing: [],
  outfits: [],
  history: [],
  wishlist: [],
};

test("valida formato, versión y fechas de las copias", () => {
  assert.equal(backupSchema.safeParse(archive).success, true);
  assert.equal(
    backupSchema.safeParse({ ...archive, version: 2 }).success,
    false,
  );
  assert.equal(
    backupSchema.safeParse({ ...archive, exportedAt: "ayer" }).success,
    false,
  );
  assert.equal(
    backupSchema.safeParse({
      ...archive,
      profile: { ...archive.profile, temperatureUnit: "K" },
    }).success,
    false,
  );
});
