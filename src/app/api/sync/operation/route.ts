import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { currentUser } from "@/server/session";
import { cleanImages, storeImage } from "@/server/image-storage";
import { optimizeClothingImages, optimizeImage } from "@/server/optimize-image";
import { UserError } from "@/server/errors";
import { syncSchema } from "@/modules/sync/validation";

class Conflict extends Error {}

export async function POST(request: Request) {
  const user = await currentUser();
  if (!user)
    return Response.json(
      { error: "Tu sesión venció. Volvé a iniciar sesión para sincronizar." },
      { status: 401 },
    );
  const origin = request.headers.get("origin");
  let validOrigin = false;
  try {
    const parsedOrigin = new URL(origin ?? "");
    const protocol =
      request.headers.get("x-forwarded-proto") ||
      new URL(request.url).protocol.slice(0, -1);
    validOrigin =
      ["http:", "https:"].includes(parsedOrigin.protocol) &&
      parsedOrigin.host === request.headers.get("host") &&
      parsedOrigin.protocol === protocol + ":";
  } catch {}
  if (!validOrigin)
    return Response.json({ error: "Origen inválido." }, { status: 403 });
  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 52 * 1024 * 1024)
    return Response.json(
      { error: "El cambio supera el límite de tamaño." },
      { status: 413 },
    );
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json(
      { error: "No se pudo leer el cambio." },
      { status: 400 },
    );
  }
  let input: unknown;
  try {
    input = JSON.parse(String(form.get("operation")));
  } catch {
    return Response.json(
      { error: "El cambio no tiene un formato válido." },
      { status: 400 },
    );
  }
  const parsed = syncSchema.safeParse(input);
  if (!parsed.success)
    return Response.json(
      { error: "El cambio contiene datos inválidos." },
      { status: 400 },
    );
  const op = parsed.data;
  if (op.userId !== user.id)
    return Response.json(
      { error: "Este cambio pertenece a otra cuenta." },
      { status: 403 },
    );
  if (
    op.kind === "clothing" &&
    new Set(op.images.map((image) => image.id)).size !== op.images.length
  )
    return Response.json({ error: "Hay fotos repetidas." }, { status: 400 });
  if (
    op.kind === "outfit" &&
    new Set(op.values.itemIds).size !== op.values.itemIds.length
  )
    return Response.json({ error: "Hay prendas repetidas." }, { status: 400 });
  const existingReceipt = await db().syncOperation.findUnique({
    where: { id: op.operationId },
  });
  if (existingReceipt) {
    if (
      existingReceipt.userId !== user.id ||
      existingReceipt.entityId !== op.entityId
    )
      return Response.json(
        { error: "Identificador de sincronización ocupado." },
        { status: 409 },
      );
    return Response.json(existingReceipt.result);
  }
  const uploaded: { id: string; key: string; thumbnailKey?: string }[] = [];
  const uploadedKeys = () =>
    uploaded.flatMap(({ key, thumbnailKey }) =>
      thumbnailKey ? [key, thumbnailKey] : [key],
    );
  let removed: string[] = [];
  try {
    const initial =
      op.kind === "clothing"
        ? await db().clothingItem.findUnique({
            where: { userId_id: { userId: user.id, id: op.entityId } },
            include: { images: true },
          })
        : await db().outfit.findUnique({
            where: { userId_id: { userId: user.id, id: op.entityId } },
          });
    if (
      op.baseUpdatedAt === null
        ? Boolean(initial)
        : !initial || initial.updatedAt.toISOString() !== op.baseUpdatedAt
    )
      throw new Conflict();
    if (op.kind === "clothing") {
      const existingImages =
        initial && "images" in initial ? initial.images : [];
      for (const image of op.images) {
        if (existingImages.some((old) => old.id === image.id)) continue;
        if (image.source !== "new")
          throw new UserError("Una foto ya no está disponible.");
        const file = form.get("photo:" + image.id);
        if (!(file instanceof File))
          throw new UserError("Falta una foto del cambio pendiente.");
        const key = randomUUID() + ".webp";
        const thumbnailKey = randomUUID() + ".webp";
        const variants = await optimizeClothingImages(
          file,
          Boolean(image.crop),
        );
        uploaded.push({ id: image.id, key, thumbnailKey });
        await storeImage(key, variants.original);
        await storeImage(thumbnailKey, variants.thumbnail);
      }
    } else if (op.values.cover === "new") {
      const file = form.get("cover");
      if (!(file instanceof File))
        throw new UserError("Falta la portada del outfit.");
      const key = randomUUID() + ".webp";
      const bytes = await optimizeImage(file, false);
      uploaded.push({ id: "cover", key });
      await storeImage(key, bytes);
    }
    const result = await db().$transaction(
      async (tx) => {
        const receipt = await tx.syncOperation.findUnique({
          where: { id: op.operationId },
        });
        if (receipt) {
          if (receipt.userId !== user.id || receipt.entityId !== op.entityId)
            throw new UserError("Identificador de sincronización ocupado.");
          return {
            result: receipt.result,
            duplicate: true,
            removed: [] as string[],
          };
        }
        if (op.kind === "clothing") {
          const current = await tx.clothingItem.findUnique({
            where: { userId_id: { userId: user.id, id: op.entityId } },
            include: { images: true },
          });
          if (
            op.baseUpdatedAt === null
              ? Boolean(current)
              : !current || current.updatedAt.toISOString() !== op.baseUpdatedAt
          )
            throw new Conflict();
          const category = await tx.category.findUnique({
            where: { userId_id: { userId: user.id, id: op.values.categoryId } },
          });
          if (!category)
            throw new UserError("La categoría ya no está disponible.");
          const { secondaryColors, ...values } = op.values;
          const data = {
            ...values,
            secondaryColors: [
              ...new Set(
                secondaryColors
                  .split(",")
                  .map((color) => color.trim())
                  .filter(Boolean),
              ),
            ],
          };
          const item = current
            ? await tx.clothingItem.update({
                where: { userId_id: { userId: user.id, id: op.entityId } },
                data,
              })
            : await tx.clothingItem.create({
                data: { ...data, id: op.entityId, userId: user.id },
              });
          const keys = op.images.map((image) => {
            const found =
              current?.images.find((old) => old.id === image.id) ??
              uploaded.find((photo) => photo.id === image.id);
            if (!found) throw new UserError("Una foto ya no está disponible.");
            return {
              id: image.id,
              key: found.key,
              thumbnailKey: found.thumbnailKey,
            };
          });
          await tx.clothingImage.deleteMany({
            where: { userId: user.id, itemId: item.id },
          });
          await tx.clothingImage.createMany({
            data: keys.map(({ id, key, thumbnailKey }, position) => ({
              id,
              key,
              thumbnailKey,
              position,
              itemId: item.id,
              userId: user.id,
            })),
          });
          const response = {
            operationId: op.operationId,
            entityId: item.id,
            updatedAt: item.updatedAt.toISOString(),
          };
          await tx.syncOperation.create({
            data: {
              id: op.operationId,
              userId: user.id,
              entityId: item.id,
              result: response,
            },
          });
          return {
            result: response,
            duplicate: false,
            removed: (current?.images ?? [])
              .filter((image) => !keys.some((key) => key.id === image.id))
              .flatMap((image) =>
                image.thumbnailKey
                  ? [image.key, image.thumbnailKey]
                  : [image.key],
              ),
          };
        }
        const current = await tx.outfit.findUnique({
          where: { userId_id: { userId: user.id, id: op.entityId } },
        });
        if (
          op.baseUpdatedAt === null
            ? Boolean(current)
            : !current || current.updatedAt.toISOString() !== op.baseUpdatedAt
        )
          throw new Conflict();
        const { itemIds, cover, ...values } = op.values;
        const count = await tx.clothingItem.count({
          where: { userId: user.id, id: { in: itemIds } },
        });
        if (count !== itemIds.length)
          throw new UserError("Una prenda del outfit ya no está disponible.");
        const coverImage =
          cover === "new"
            ? uploaded[0].key
            : cover === "remove"
              ? null
              : (current?.coverImage ?? null);
        const data = { ...values, coverImage };
        const outfit = current
          ? await tx.outfit.update({
              where: { userId_id: { userId: user.id, id: op.entityId } },
              data,
            })
          : await tx.outfit.create({
              data: { ...data, id: op.entityId, userId: user.id },
            });
        await tx.outfitItem.deleteMany({
          where: { userId: user.id, outfitId: outfit.id },
        });
        await tx.outfitItem.createMany({
          data: itemIds.map((clothingItemId, position) => ({
            userId: user.id,
            outfitId: outfit.id,
            clothingItemId,
            position,
          })),
        });
        const response = {
          operationId: op.operationId,
          entityId: outfit.id,
          updatedAt: outfit.updatedAt.toISOString(),
        };
        await tx.syncOperation.create({
          data: {
            id: op.operationId,
            userId: user.id,
            entityId: outfit.id,
            result: response,
          },
        });
        return {
          result: response,
          duplicate: false,
          removed:
            current?.coverImage && current.coverImage !== coverImage
              ? [current.coverImage]
              : [],
        };
      },
      { isolationLevel: "Serializable" },
    );
    removed = result.removed;
    if (result.duplicate) await cleanImages(uploadedKeys());
    await cleanImages(removed);
    revalidatePath("/", "layout");
    return Response.json(result.result);
  } catch (error) {
    if (error instanceof Conflict || error instanceof UserError) {
      await cleanImages(uploadedKeys());
      return error instanceof Conflict
        ? Response.json(
            {
              error: "Esta prenda u outfit cambió en otro dispositivo.",
              conflict: true,
            },
            { status: 409 },
          )
        : Response.json({ error: error.message }, { status: 422 });
    }
    try {
      const receipt = await db().syncOperation.findUnique({
        where: { id: op.operationId },
      });
      if (
        receipt &&
        receipt.userId === user.id &&
        receipt.entityId === op.entityId
      ) {
        const live =
          op.kind === "clothing"
            ? (
                await db().clothingImage.findMany({
                  where: { userId: user.id, itemId: op.entityId },
                  select: { key: true, thumbnailKey: true },
                })
              ).flatMap((image) =>
                image.thumbnailKey
                  ? [image.key, image.thumbnailKey]
                  : [image.key],
              )
            : [
                (
                  await db().outfit.findUnique({
                    where: { userId_id: { userId: user.id, id: op.entityId } },
                    select: { coverImage: true },
                  })
                )?.coverImage,
              ];
        await cleanImages(uploadedKeys().filter((key) => !live.includes(key)));
        return Response.json(receipt.result);
      }
      await cleanImages(uploadedKeys());
    } catch (lookupError) {
      console.error("Wardrobe sync reconciliation", lookupError);
    }
    console.error("Wardrobe sync", error);
    return Response.json(
      { error: "No se pudo sincronizar. Volvé a intentarlo." },
      { status: 503 },
    );
  }
}
