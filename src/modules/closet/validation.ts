import { z } from "zod";

export const defaultCategories = [
  "Remeras",
  "Camisas",
  "Pantalones",
  "Jeans",
  "Shorts",
  "Buzos",
  "Sweaters",
  "Camperas",
  "Abrigos",
  "Zapatillas",
  "Zapatos",
  "Botas",
  "Accesorios",
  "Ropa deportiva",
];
export const seasons = [
  "Todo el año",
  "Primavera",
  "Verano",
  "Otoño",
  "Invierno",
] as const;
export const statuses = {
  AVAILABLE: "Disponible",
  LAUNDRY: "En lavado",
  UNAVAILABLE: "No disponible",
} as const;
export const colors = [
  "Blanco",
  "Negro",
  "Gris",
  "Beige",
  "Marrón",
  "Azul",
  "Verde",
  "Rojo",
  "Rosa",
  "Violeta",
  "Amarillo",
  "Naranja",
  "Multicolor",
] as const;
export const maxPhotos = 5;
export const maxImageBytes = 10 * 1024 * 1024;
export const acceptedTypes = ["image/jpeg", "image/png", "image/webp"];

export const itemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ingresá un nombre de al menos 2 caracteres.")
    .max(100),
  description: z.string().trim().max(1200),
  categoryId: z.uuid("Elegí una categoría."),
  primaryColor: z.enum(colors, { error: "Elegí un color." }),
  secondaryColors: z.string().trim().max(200),
  brand: z.string().trim().max(100),
  season: z.enum(seasons),
  style: z.string().trim().min(1, "Ingresá un estilo.").max(80),
  occasion: z.string().trim().max(100),
  status: z.enum(["AVAILABLE", "LAUNDRY", "UNAVAILABLE"]),
});

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ingresá un nombre de al menos 2 caracteres.")
    .max(60),
  parentId: z.union([z.uuid(), z.literal("")]),
});
