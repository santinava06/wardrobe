"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { requireUser } from "@/server/session";
import { reportError, UserError, type FormState } from "@/server/errors";
import { randomUUID } from "node:crypto";
import { cleanImages, storeImage } from "@/server/image-storage";
import { optimizeImage } from "@/server/optimize-image";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Ingresá un nombre de al menos 2 caracteres.")
    .max(100),
  description: z.string().trim().max(1200),
  occasion: z.string().trim().max(100),
  season: z.string().trim().max(80),
  style: z.string().trim().max(80),
  items: z.array(z.uuid()).min(1, "Elegí al menos una prenda.").max(50),
});

export async function saveOutfit(
  id: string | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = schema.safeParse({
    ...Object.fromEntries(form),
    items: form.getAll("items"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { items, ...data } = parsed.data;
  if (new Set(items).size !== items.length)
    return { error: "Una prenda aparece más de una vez." };
  const photo = form.get("cover");
  const file = photo instanceof File && photo.size ? photo : null;
  const removeCover = form.get("removeCover") === "on";
  let uploadedKey: string | null = null;
  let oldKey: string | null = null;
  try {
    if (file) {
      const optimized = await optimizeImage(file, false);
      uploadedKey = randomUUID() + ".webp";
      await storeImage(uploadedKey, optimized);
    }
    await db().$transaction(
      async (tx) => {
        const owned = await tx.clothingItem.count({
          where: { userId: user.id, id: { in: items } },
        });
        if (owned !== items.length)
          throw new UserError("Una prenda ya no está disponible.");
        if (id) {
          const old = await tx.outfit.findUnique({
            where: { userId_id: { userId: user.id, id } },
          });
          if (!old) throw new UserError("El outfit ya no existe.");
          if (old.updatedAt.toISOString() !== form.get("updatedAt"))
            throw new UserError(
              "El outfit cambió. Volvé a abrirlo para editarlo.",
            );
          oldKey = old.coverImage;
          await tx.outfit.update({
            where: { userId_id: { userId: user.id, id } },
            data: {
              ...data,
              coverImage: uploadedKey ?? (removeCover ? null : old.coverImage),
            },
          });
          await tx.outfitItem.deleteMany({
            where: { userId: user.id, outfitId: id },
          });
          await tx.outfitItem.createMany({
            data: items.map((clothingItemId, position) => ({
              userId: user.id,
              outfitId: id,
              clothingItemId,
              position,
            })),
          });
        } else {
          const created = await tx.outfit.create({
            data: { ...data, userId: user.id, coverImage: uploadedKey },
          });
          await tx.outfitItem.createMany({
            data: items.map((clothingItemId, position) => ({
              userId: user.id,
              outfitId: created.id,
              clothingItemId,
              position,
            })),
          });
        }
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    if (uploadedKey) await cleanImages([uploadedKey]);
    return reportError(
      error,
      "No pudimos guardar el outfit. Volvé a intentarlo.",
    );
  }
  if (oldKey && (uploadedKey || removeCover)) await cleanImages([oldKey]);
  revalidatePath("/outfits");
  revalidatePath("/favorites");
  revalidatePath("/");
  redirect("/outfits");
}

export async function deleteOutfit(id: string): Promise<FormState> {
  const user = await requireUser();
  try {
    const oldKey = await db().$transaction(
      async (tx) => {
        const outfit = await tx.outfit.findUnique({
          where: { userId_id: { userId: user.id, id } },
        });
        const deleted = await tx.outfit.deleteMany({
          where: { id, userId: user.id, history: { none: {} } },
        });
        if (!deleted.count)
          throw new UserError(
            "El outfit no existe o tiene registros de uso. Eliminá esos registros primero.",
          );
        return outfit?.coverImage;
      },
      { isolationLevel: "Serializable" },
    );
    if (oldKey) await cleanImages([oldKey]);
  } catch (error) {
    return reportError(error, "No pudimos eliminar el outfit.");
  }
  revalidatePath("/outfits");
  revalidatePath("/favorites");
  return { success: "Outfit eliminado." };
}

export async function favoriteOutfit(
  id: string,
  favorite: boolean,
): Promise<FormState> {
  const user = await requireUser();
  try {
    const result = await db().outfit.updateMany({
      where: { id, userId: user.id },
      data: { isFavorite: favorite },
    });
    if (!result.count) throw new UserError("El outfit ya no existe.");
  } catch (error) {
    return reportError(error, "No pudimos actualizar el favorito.");
  }
  revalidatePath("/outfits");
  revalidatePath("/favorites");
  return {
    success: favorite
      ? "Outfit agregado a favoritos."
      : "Outfit quitado de favoritos.",
  };
}

export async function saveSuggestedOutfit(form: FormData) {
  const user = await requireUser();
  const parsed = schema.safeParse({
    name: form.get("name"),
    description: "Sugerido desde Discover.",
    occasion: form.get("occasion"),
    season: form.get("season"),
    style: form.get("style"),
    items: form.getAll("items"),
  });
  if (!parsed.success) throw new UserError("La sugerencia ya no es válida.");
  const { items, ...data } = parsed.data;
  if (new Set(items).size !== items.length)
    throw new UserError("La sugerencia contiene prendas repetidas.");
  const available = await db().clothingItem.count({
    where: { userId: user.id, id: { in: items }, status: "AVAILABLE" },
  });
  if (available !== items.length)
    throw new UserError("Una prenda de la sugerencia ya no está disponible.");
  await db().$transaction(async (tx) => {
    const outfit = await tx.outfit.create({ data: { ...data, userId: user.id } });
    await tx.outfitItem.createMany({
      data: items.map((clothingItemId, position) => ({
        userId: user.id,
        outfitId: outfit.id,
        clothingItemId,
        position,
      })),
    });
  }, { isolationLevel: "Serializable" });
  revalidatePath("/outfits");
  revalidatePath("/discover");
  revalidatePath("/");
  redirect("/outfits");
}
