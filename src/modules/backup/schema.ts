import { z } from "zod";

const id = z.uuid();
const timestamp = z.iso.datetime({ offset: true });
const image = z.string().min(1).max(14_000_000);
const optionalImage = image.nullable();
const bounded = (max: number) => z.string().max(max);
const common = { id, createdAt: timestamp };
export const backupSchema = z.object({
  format: z.literal("wardrobe-backup"),
  version: z.literal(1),
  exportedAt: timestamp,
  profile: z.object({
    name: z.string().min(2).max(80),
    theme: z.enum(["system", "light", "dark"]),
    stylePreferences: z.array(bounded(300)).max(100),
    city: bounded(100),
    temperatureUnit: z.enum(["C", "F"]),
    notificationsEnabled: z.boolean(),
    avatar: optionalImage,
  }),
  categories: z
    .array(
      z.object({
        ...common,
        name: z.string().min(2).max(60),
        parentId: id.nullable(),
      }),
    )
    .max(5000),
  clothing: z
    .array(
      z.object({
        ...common,
        updatedAt: timestamp,
        categoryId: id,
        name: z.string().min(2).max(100),
        description: bounded(1200),
        primaryColor: bounded(100),
        secondaryColors: z.array(bounded(200)).max(100),
        brand: bounded(100),
        season: bounded(80),
        style: bounded(80),
        occasion: bounded(100),
        status: z.enum(["AVAILABLE", "LAUNDRY", "UNAVAILABLE"]),
        isFavorite: z.boolean(),
        images: z.array(image).max(5),
      }),
    )
    .max(10000),
  outfits: z
    .array(
      z.object({
        ...common,
        updatedAt: timestamp,
        name: z.string().min(2).max(100),
        description: bounded(1200),
        coverImage: optionalImage,
        occasion: bounded(100),
        season: bounded(80),
        style: bounded(80),
        isFavorite: z.boolean(),
        itemIds: z.array(id).max(50),
      }),
    )
    .max(10000),
  history: z
    .array(
      z.object({
        id,
        outfitId: id,
        usedAt: z.iso.date(),
        notes: bounded(1200),
        updatedAt: timestamp,
        itemIds: z.array(id).max(50),
      }),
    )
    .max(100000),
  wishlist: z
    .array(
      z.object({
        ...common,
        name: bounded(100),
        imageUrl: bounded(2048).nullable(),
        category: bounded(100),
        notes: bounded(1200),
      }),
    )
    .max(10000),
});
export type Backup = z.infer<typeof backupSchema>;
export const backupMaxBytes = 50 * 1024 * 1024;
