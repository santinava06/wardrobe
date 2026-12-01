"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { requireUser } from "@/server/session";
import { UserError, reportError, type FormState } from "@/server/errors";
import { cleanImages, storeImage } from "@/server/image-storage";
import { optimizeClothingImages } from "@/server/optimize-image";
import { categorySchema, itemSchema, maxPhotos } from "./validation";

function refreshCloset() {
  revalidatePath("/");
  revalidatePath("/closet", "layout");
  revalidatePath("/favorites");
}

export async function saveClothing(
  id: string | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const result = itemSchema.safeParse(Object.fromEntries(form));
  if (!result.success) return { error: result.error.issues[0].message };
  const files = form
    .getAll("photos")
    .filter((file): file is File => file instanceof File && file.size > 0);
  const keep = [...new Set(form.getAll("keep").map(String))];
  if (
    files.length + keep.length < 1 ||
    files.length + keep.length > maxPhotos
  ) {
    return { error: "Agregá entre 1 y 5 fotos." };
  }
  const uploaded: { key: string; thumbnailKey: string; id: string }[] = [];
  let removed: string[] = [];
  let itemId = id;
  try {
    const category = await db().category.findUnique({
      where: { userId_id: { userId: user.id, id: result.data.categoryId } },
    });
    if (!category) throw new UserError("La categoría ya no está disponible.");
    if (
      id &&
      !(await db().clothingItem.findUnique({
        where: { userId_id: { userId: user.id, id } },
      }))
    ) {
      throw new UserError("La prenda ya no está disponible.");
    }
    for (const [index, file] of files.entries()) {
      const imageId = randomUUID();
      const key = imageId + ".webp";
      const thumbnailKey = randomUUID() + ".webp";
      const image = await optimizeClothingImages(
        file,
        form.getAll("crop").includes(String(index)),
      );
      uploaded.push({ key, thumbnailKey, id: imageId });
      await storeImage(key, image.original);
      await storeImage(thumbnailKey, image.thumbnail);
    }
    const data = {
      ...result.data,
      secondaryColors: [
        ...new Set(
          result.data.secondaryColors
            .split(",")
            .map((color) => color.trim())
            .filter(Boolean),
        ),
      ],
    };
    const saved = await db().$transaction(
      async (tx) => {
        const existing = id
          ? await tx.clothingItem.findUnique({
              where: { userId_id: { userId: user.id, id } },
              include: { images: { orderBy: { position: "asc" } } },
            })
          : null;
        if (
          id &&
          (!existing ||
            existing.updatedAt.toISOString() !== form.get("updatedAt"))
        ) {
          throw new UserError(
            "La prenda cambió. Volvé a abrirla y aplicá tus cambios nuevamente.",
          );
        }
        const previous = existing?.images ?? [];
        const retained = previous.filter((image) => keep.includes(image.id));
        if (retained.length !== keep.length)
          throw new UserError("Alguna foto ya no está disponible.");
        const item = existing
          ? await tx.clothingItem.update({
              where: { userId_id: { userId: user.id, id: existing.id } },
              data,
            })
          : await tx.clothingItem.create({
              data: { ...data, userId: user.id },
            });
        await tx.clothingImage.deleteMany({
          where: { itemId: item.id, userId: user.id },
        });
        await tx.clothingImage.createMany({
          data: [...retained, ...uploaded].map(
            ({ id: photoId, key, thumbnailKey }, position) => ({
              id: photoId,
              key,
              thumbnailKey,
              position,
              userId: user.id,
              itemId: item.id,
            }),
          ),
        });
        return {
          id: item.id,
          removed: previous
            .filter((image) => !keep.includes(image.id))
            .flatMap(({ key, thumbnailKey }) =>
              thumbnailKey ? [key, thumbnailKey] : [key],
            ),
        };
      },
      { isolationLevel: "Serializable" },
    );
    itemId = saved.id;
    removed = saved.removed;
  } catch (error) {
    await cleanImages(
      uploaded.flatMap(({ key, thumbnailKey }) => [key, thumbnailKey]),
    );
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "P2034"
    ) {
      return {
        error: "Hubo otro cambio al mismo tiempo. Volvé a abrir la prenda.",
      };
    }
    return reportError(error, "No pudimos guardar la prenda.");
  }
  await cleanImages(removed);
  refreshCloset();
  const returnTo = String(form.get("returnTo") ?? "");
  const safeReturnTo = /^\/closet(?:\?|$)/.test(returnTo) ? returnTo : "";
  redirect(`/closet/${itemId}?saved=1${safeReturnTo ? `&from=${encodeURIComponent(safeReturnTo)}` : ""}`);
}

export async function deleteClothing(id: string): Promise<FormState> {
  const user = await requireUser();
  try {
    const keys = await db().$transaction(
      async (tx) => {
        const item = await tx.clothingItem.findUnique({
          where: { userId_id: { userId: user.id, id } },
          include: { images: true },
        });
        if (!item) throw new UserError("La prenda ya no está disponible.");
        await tx.clothingItem.delete({
          where: { userId_id: { userId: user.id, id } },
        });
        return item.images.flatMap(({ key, thumbnailKey }) =>
          thumbnailKey ? [key, thumbnailKey] : [key],
        );
      },
      { isolationLevel: "Serializable" },
    );
    await cleanImages(keys);
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "P2003"
    ) {
      return {
        error:
          "Esta prenda está en un outfit o en un registro de uso. Quitá esas referencias antes de eliminarla.",
      };
    }
    return reportError(error, "No pudimos eliminar la prenda.");
  }
  refreshCloset();
  redirect("/closet?deleted=1");
}

export async function setFavorite(
  id: string,
  favorite: boolean,
): Promise<FormState> {
  const user = await requireUser();
  try {
    const updated = await db().clothingItem.updateMany({
      where: { id, userId: user.id },
      data: { isFavorite: favorite },
    });
    if (!updated.count) throw new UserError("La prenda ya no está disponible.");
    refreshCloset();
    return {
      success: favorite ? "Guardada en favoritos." : "Quitada de favoritos.",
    };
  } catch (error) {
    return reportError(error, "No pudimos cambiar el favorito.");
  }
}

export async function saveCategory(
  id: string | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const result = categorySchema.safeParse(Object.fromEntries(form));
  if (!result.success) return { error: result.error.issues[0].message };
  try {
    const { name, parentId } = result.data;
    if (id) {
      const updated = await db().category.updateMany({
        where: { id, userId: user.id },
        data: { name },
      });
      if (!updated.count) throw new UserError("La categoría ya no existe.");
    } else {
      const parent = parentId
        ? await db().category.findFirst({
            where: { id: parentId, userId: user.id, parentId: null },
          })
        : null;
      if (parentId && !parent)
        throw new UserError("Elegí una categoría principal.");
      await db().category.create({
        data: { userId: user.id, name, parentId: parent?.id },
      });
    }
    refreshCloset();
    return { success: "Categoría guardada." };
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return { error: "Ya existe una categoría con ese nombre en este nivel." };
    }
    return reportError(error, "No pudimos guardar la categoría.");
  }
}

export async function deleteCategory(id: string): Promise<FormState> {
  const user = await requireUser();
  try {
    const deleted = await db().category.deleteMany({
      where: {
        id,
        userId: user.id,
        clothing: { none: {} },
        children: { none: {} },
      },
    });
    if (!deleted.count)
      throw new UserError(
        "La categoría debe estar vacía para poder eliminarla.",
      );
    refreshCloset();
    return { success: "Categoría eliminada." };
  } catch (error) {
    return reportError(error, "No pudimos eliminar la categoría.");
  }
}
