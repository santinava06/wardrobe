"use server";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { requireUser } from "@/server/session";
import { cleanImages, storeImage } from "@/server/image-storage";
import { reportError, UserError, type FormState } from "@/server/errors";
import { backupMaxBytes, backupSchema } from "./schema";

export async function restoreBackup(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const file = form.get("backup");
  if (!(file instanceof File) || !file.size || file.size > backupMaxBytes)
    return { error: "Elegí una copia JSON de hasta 50 MB." };
  let parsed: unknown;
  try {
    parsed = JSON.parse(await file.text());
  } catch {
    return { error: "El archivo no contiene JSON válido." };
  }
  const validated = backupSchema.safeParse(parsed);
  if (!validated.success)
    return {
      error:
        "El archivo no es una copia válida de Wardrobe o contiene datos fuera de los límites admitidos.",
    };
  const data = validated.data;
  const distinct = (values: string[]) => new Set(values).size === values.length;
  const categories = new Map(data.categories.map((item) => [item.id, item]));
  const clothingIds = new Set(data.clothing.map((item) => item.id));
  const outfitIds = new Set(data.outfits.map((item) => item.id));
  if (
    !distinct(data.categories.map((x) => x.id)) ||
    !distinct(data.clothing.map((x) => x.id)) ||
    !distinct(data.outfits.map((x) => x.id)) ||
    !distinct(data.history.map((x) => x.id)) ||
    !distinct(data.wishlist.map((x) => x.id)) ||
    data.categories.some(
      (x) =>
        x.parentId &&
        (!categories.has(x.parentId) || categories.get(x.parentId)?.parentId),
    ) ||
    data.clothing.some((x) => !categories.has(x.categoryId)) ||
    data.outfits.some(
      (x) =>
        !distinct(x.itemIds) || x.itemIds.some((id) => !clothingIds.has(id)),
    ) ||
    data.history.some(
      (x) =>
        !outfitIds.has(x.outfitId) ||
        !distinct(x.itemIds) ||
        x.itemIds.some((id) => !clothingIds.has(id)),
    )
  ) {
    return { error: "La copia tiene relaciones inválidas o repetidas." };
  }
  const uploaded: string[] = [];
  let previousAvatar: string | null = null;
  try {
    async function saveImage(encoded: string | null): Promise<string | null> {
      if (!encoded) return null;
      if (
        !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
          encoded,
        )
      )
        throw new UserError("La copia contiene una imagen inválida.");
      const bytes = Buffer.from(encoded, "base64");
      try {
        const meta = await sharp(bytes, {
          limitInputPixels: 36_000_000,
        }).metadata();
        if (meta.format !== "webp" || (meta.pages ?? 1) > 1)
          throw new Error("formato");
        await sharp(bytes, { limitInputPixels: 36_000_000 }).stats();
      } catch {
        throw new UserError("La copia contiene una imagen inválida.");
      }
      const key = randomUUID() + ".webp";
      uploaded.push(key);
      await storeImage(key, bytes);
      return key;
    }
    const avatar = await saveImage(data.profile.avatar);
    const images = new Map<string, string[]>();
    for (const item of data.clothing) {
      const keys: string[] = [];
      for (const image of item.images) keys.push((await saveImage(image))!);
      images.set(item.id, keys);
    }
    const covers = new Map<string, string | null>();
    for (const outfit of data.outfits)
      covers.set(outfit.id, await saveImage(outfit.coverImage));
    await db().$transaction(
      async (tx) => {
        const current = await tx.user.findUniqueOrThrow({
          where: { id: user.id },
          select: { avatar: true },
        });
        previousAvatar = current.avatar;
        const categoryMap = new Map<string, string>();
        const sorted = [...data.categories].sort(
          (a, b) => Number(Boolean(a.parentId)) - Number(Boolean(b.parentId)),
        );
        for (const category of sorted) {
          const parentId = category.parentId
            ? categoryMap.get(category.parentId)
            : null;
          if (category.parentId && !parentId)
            throw new UserError("La copia contiene una categoría inválida.");
          const existing = await tx.category.findFirst({
            where: {
              userId: user.id,
              parentId: parentId ?? null,
              name: { equals: category.name, mode: "insensitive" },
            },
          });
          const target =
            existing ??
            (await tx.category.create({
              data: {
                userId: user.id,
                name: category.name,
                parentId: parentId ?? null,
                createdAt: new Date(category.createdAt),
              },
            }));
          categoryMap.set(category.id, target.id);
        }
        const clothingMap = new Map<string, string>();
        for (const item of data.clothing) {
          const {
            id,
            images: imageData,
            createdAt,
            updatedAt,
            categoryId,
            ...details
          } = item;
          const saved = await tx.clothingItem.create({
            data: {
              ...details,
              userId: user.id,
              categoryId: categoryMap.get(categoryId)!,
              createdAt: new Date(createdAt),
              updatedAt: new Date(updatedAt),
            },
          });
          clothingMap.set(id, saved.id);
          const keys = images.get(id) ?? [];
          if (keys.length !== imageData.length)
            throw new UserError("Faltan imágenes en la copia.");
          await tx.clothingImage.createMany({
            data: keys.map((key, position) => ({
              key,
              position,
              userId: user.id,
              itemId: saved.id,
            })),
          });
        }
        const outfitMap = new Map<string, string>();
        for (const outfit of data.outfits) {
          const { id, itemIds, createdAt, updatedAt, coverImage, ...details } =
            outfit;
          const saved = await tx.outfit.create({
            data: {
              ...details,
              userId: user.id,
              coverImage: coverImage ? covers.get(id) : null,
              createdAt: new Date(createdAt),
              updatedAt: new Date(updatedAt),
            },
          });
          outfitMap.set(id, saved.id);
          await tx.outfitItem.createMany({
            data: itemIds.map((itemId, position) => ({
              userId: user.id,
              outfitId: saved.id,
              clothingItemId: clothingMap.get(itemId)!,
              position,
            })),
          });
        }
        for (const history of data.history) {
          const saved = await tx.outfitHistory.create({
            data: {
              userId: user.id,
              outfitId: outfitMap.get(history.outfitId)!,
              usedAt: new Date(history.usedAt + "T00:00:00.000Z"),
              notes: history.notes,
              updatedAt: new Date(history.updatedAt),
            },
          });
          await tx.outfitHistoryItem.createMany({
            data: history.itemIds.map((itemId) => ({
              userId: user.id,
              historyId: saved.id,
              clothingItemId: clothingMap.get(itemId)!,
            })),
          });
        }
        for (const item of data.wishlist) {
          await tx.wishlistItem.create({
            data: {
              name: item.name,
              imageUrl: item.imageUrl,
              category: item.category,
              notes: item.notes,
              userId: user.id,
              createdAt: new Date(item.createdAt),
            },
          });
        }
        await tx.user.update({
          where: { id: user.id },
          data: { ...data.profile, avatar },
        });
      },
      { isolationLevel: "Serializable", timeout: 120000 },
    );
  } catch (error) {
    await cleanImages(uploaded);
    return reportError(
      error,
      "No pudimos restaurar la copia. No se guardaron cambios.",
    );
  }
  if (previousAvatar) await cleanImages([previousAvatar]);
  revalidatePath("/", "layout");
  return { success: "Copia restaurada." };
}
