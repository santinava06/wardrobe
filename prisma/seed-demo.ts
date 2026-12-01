import "dotenv/config";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword } from "../src/server/password";
import { cleanImages, storeImage } from "../src/server/image-storage";
import { defaultCategories } from "../src/modules/closet/validation";

const email = "demo@wardrobe.local";
const password = "WardrobeDemo2026!";
if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL.");
const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const garments = [
  {
    name: "Camisa de lino",
    category: "Camisas",
    file: "camisa.webp",
    primaryColor: "Blanco",
    season: "Verano",
    style: "Casual",
    occasion: "Salida",
    brand: "",
    description: "Camisa liviana de lino para días cálidos.",
    favorite: true,
  },
  {
    name: "Remera de algodón",
    category: "Remeras",
    file: "remera.webp",
    primaryColor: "Blanco",
    season: "Todo el año",
    style: "Casual",
    occasion: "Diario",
    brand: "",
    description: "Remera básica de algodón.",
    favorite: false,
  },
  {
    name: "Jean azul recto",
    category: "Jeans",
    file: "jeans.webp",
    primaryColor: "Azul",
    season: "Todo el año",
    style: "Casual",
    occasion: "Diario",
    brand: "",
    description: "Jean de corte recto.",
    favorite: true,
  },
  {
    name: "Pantalón beige",
    category: "Pantalones",
    file: "pantalon.webp",
    primaryColor: "Beige",
    season: "Todo el año",
    style: "Clásico",
    occasion: "Trabajo",
    brand: "",
    description: "Pantalón de algodón con corte clásico.",
    favorite: false,
  },
  {
    name: "Campera verde oliva",
    category: "Camperas",
    file: "campera.webp",
    primaryColor: "Verde",
    season: "Otoño",
    style: "Casual",
    occasion: "Diario",
    brand: "",
    description: "Campera liviana para sumar una capa.",
    favorite: false,
  },
  {
    name: "Zapatillas blancas",
    category: "Zapatillas",
    file: "zapatillas.webp",
    primaryColor: "Blanco",
    season: "Todo el año",
    style: "Casual",
    occasion: "Diario",
    brand: "",
    description: "Zapatillas cómodas para todos los días.",
    favorite: true,
  },
];

async function main() {
  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    console.log(
      "La cuenta de demostración ya existe. No se modificaron sus datos.",
    );
    return;
  }
  const uploaded: string[] = [];
  try {
    const photos: string[] = [];
    for (const garment of garments) {
      const key = randomUUID() + ".webp";
      const bytes = await readFile(
        join(process.cwd(), "prisma", "demo-images", garment.file),
      );
      uploaded.push(key);
      await storeImage(key, bytes);
      photos.push(key);
    }
    const passwordHash = await hashPassword(password);
    const today = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Argentina/Buenos_Aires",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const start = new Date(today + "T00:00:00.000Z");
    const dateAt = (days: number) =>
      new Date(start.getTime() - days * 86_400_000);
    await prisma.$transaction(
      async (tx) => {
        const user = await tx.user.create({
          data: {
            email,
            name: "Demo",
            passwordHash,
            city: "Buenos Aires",
            stylePreferences: ["Casual", "Clásico"],
            categories: { create: defaultCategories.map((name) => ({ name })) },
          },
          include: { categories: true },
        });
        const itemIds: string[] = [];
        for (const [index, garment] of garments.entries()) {
          const category = user.categories.find(
            (entry) => entry.name === garment.category,
          );
          if (!category)
            throw new Error("Falta la categoría " + garment.category);
          const item = await tx.clothingItem.create({
            data: {
              userId: user.id,
              categoryId: category.id,
              name: garment.name,
              description: garment.description,
              primaryColor: garment.primaryColor,
              season: garment.season,
              style: garment.style,
              occasion: garment.occasion,
              brand: garment.brand,
              isFavorite: garment.favorite,
              createdAt: new Date(
                start.getTime() - (garments.length - index) * 86_400_000,
              ),
            },
          });
          itemIds.push(item.id);
          await tx.clothingImage.create({
            data: {
              userId: user.id,
              itemId: item.id,
              key: photos[index],
              position: 0,
            },
          });
        }
        const looks = [
          {
            name: "Lino para salir",
            description: "Una combinación liviana en tonos neutros.",
            style: "Casual",
            season: "Verano",
            occasion: "Salida",
            favorite: true,
            indexes: [0, 3, 5],
          },
          {
            name: "Todos los días",
            description: "Básicos cómodos para una jornada informal.",
            style: "Casual",
            season: "Todo el año",
            occasion: "Diario",
            favorite: false,
            indexes: [1, 2, 5],
          },
          {
            name: "Capas de otoño",
            description: "Una capa liviana sobre prendas de todos los días.",
            style: "Casual",
            season: "Otoño",
            occasion: "Diario",
            favorite: false,
            indexes: [1, 2, 4, 5],
          },
        ];
        const outfitIds: string[] = [];
        for (const look of looks) {
          const outfit = await tx.outfit.create({
            data: {
              userId: user.id,
              name: look.name,
              description: look.description,
              style: look.style,
              season: look.season,
              occasion: look.occasion,
              isFavorite: look.favorite,
            },
          });
          outfitIds.push(outfit.id);
          await tx.outfitItem.createMany({
            data: look.indexes.map((itemIndex, position) => ({
              userId: user.id,
              outfitId: outfit.id,
              clothingItemId: itemIds[itemIndex],
              position,
            })),
          });
        }
        for (const entry of [
          { days: 1, look: 1 },
          { days: 3, look: 0 },
          { days: 5, look: 1 },
          { days: 8, look: 2 },
          { days: 13, look: 0 },
          { days: 21, look: 1 },
        ]) {
          const history = await tx.outfitHistory.create({
            data: {
              userId: user.id,
              outfitId: outfitIds[entry.look],
              usedAt: dateAt(entry.days),
              notes: "",
            },
          });
          await tx.outfitHistoryItem.createMany({
            data: looks[entry.look].indexes.map((index) => ({
              userId: user.id,
              historyId: history.id,
              clothingItemId: itemIds[index],
            })),
          });
        }
      },
      { isolationLevel: "Serializable", timeout: 30000 },
    );
    console.log(
      "Cuenta de demostración creada con 6 prendas, 3 outfits y 6 registros.",
    );
    console.log("Correo: " + email);
    console.log("Contraseña: " + password);
  } catch (error) {
    await cleanImages(uploaded);
    throw error;
  }
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
