import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { hashPassword, verifyPassword } from "../src/server/password";
import { itemSchema, categorySchema } from "../src/modules/closet/validation";
import { registrationSchema } from "../src/modules/account/validation";
import {
  optimizeClothingImages,
  optimizeImage,
} from "../src/server/optimize-image";

test("normaliza el correo y valida credenciales de registro", () => {
  assert.equal(
    registrationSchema.parse({
      name: " Ana ",
      email: "ANA@example.com",
      password: "correct-horse",
    }).email,
    "ana@example.com",
  );
  assert.equal(
    registrationSchema.safeParse({ name: "A", email: "ana", password: "123" })
      .success,
    false,
  );
});

test("guarda contraseñas con sales distintas y verifica coincidencias", async () => {
  const hash = await hashPassword("correct-horse");
  assert.notEqual(hash, await hashPassword("correct-horse"));
  assert.ok(await verifyPassword("correct-horse", hash));
  assert.equal(await verifyPassword("wrong", hash), false);
  assert.equal(await verifyPassword("correct-horse"), false);
});

test("valida campos del catálogo y rechaza categorías y disponibilidad inválidas", () => {
  const input = {
    name: " Camisa ",
    description: "",
    categoryId: "facba935-95b9-4621-b1f1-04132ed38ce1",
    primaryColor: "Beige",
    secondaryColors: "",
    brand: "",
    season: "Verano",
    style: "Casual",
    occasion: "",
    status: "AVAILABLE",
  };
  assert.equal(itemSchema.parse(input).name, "Camisa");
  assert.equal(
    itemSchema.safeParse({ ...input, status: "other" }).success,
    false,
  );
  assert.equal(
    itemSchema.safeParse({ ...input, categoryId: "other" }).success,
    false,
  );
  assert.equal(
    categorySchema.safeParse({ name: "Lino", parentId: "" }).success,
    true,
  );
});

test("verifica contenido de imágenes y genera WebP con recorte opcional", async () => {
  const png = await sharp({
    create: { width: 300, height: 100, channels: 3, background: "white" },
  })
    .png()
    .toBuffer();
  const file = new File([new Uint8Array(png)], "garment.png", {
    type: "image/png",
  });
  const optimized = await sharp(await optimizeImage(file, true)).metadata();
  assert.equal(optimized.format, "webp");
  assert.equal(optimized.width, optimized.height);
  const variants = await optimizeClothingImages(file, false);
  const thumbnail = await sharp(variants.thumbnail).metadata();
  assert.equal(thumbnail.format, "webp");
  assert.ok((thumbnail.width ?? 0) <= 420);
  assert.ok((thumbnail.height ?? 0) <= 525);
  await assert.rejects(
    optimizeImage(
      new File(["spoof"], "garment.png", { type: "image/png" }),
      false,
    ),
    /procesar/,
  );
});
