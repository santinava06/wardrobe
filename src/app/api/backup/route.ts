import { db } from "@/server/db";
import { currentUser } from "@/server/session";
import { readImage } from "@/server/image-storage";
import { backupMaxBytes } from "@/modules/backup/schema";

export async function GET() {
  const user = await currentUser();
  if (!user)
    return new Response("Iniciá sesión para descargar tus datos.", {
      status: 401,
    });
  try {
    const data = await db().$transaction(
      async (tx) => {
        const [profile, categories, clothing, outfits, history, wishlist] =
          await Promise.all([
            tx.user.findUniqueOrThrow({
              where: { id: user.id },
              select: {
                name: true,
                theme: true,
                avatar: true,
                stylePreferences: true,
                city: true,
                temperatureUnit: true,
                notificationsEnabled: true,
              },
            }),
            tx.category.findMany({
              where: { userId: user.id },
              select: { id: true, name: true, parentId: true, createdAt: true },
            }),
            tx.clothingItem.findMany({
              where: { userId: user.id },
              select: {
                id: true,
                categoryId: true,
                name: true,
                description: true,
                primaryColor: true,
                secondaryColors: true,
                brand: true,
                season: true,
                style: true,
                occasion: true,
                status: true,
                isFavorite: true,
                createdAt: true,
                updatedAt: true,
                images: { orderBy: { position: "asc" }, select: { key: true } },
              },
            }),
            tx.outfit.findMany({
              where: { userId: user.id },
              select: {
                id: true,
                name: true,
                description: true,
                coverImage: true,
                occasion: true,
                season: true,
                style: true,
                isFavorite: true,
                createdAt: true,
                updatedAt: true,
                items: {
                  orderBy: { position: "asc" },
                  select: { clothingItemId: true },
                },
              },
            }),
            tx.outfitHistory.findMany({
              where: { userId: user.id },
              select: {
                id: true,
                outfitId: true,
                usedAt: true,
                notes: true,
                updatedAt: true,
                items: { select: { clothingItemId: true } },
              },
            }),
            tx.wishlistItem.findMany({
              where: { userId: user.id },
              select: {
                id: true,
                name: true,
                imageUrl: true,
                category: true,
                notes: true,
                createdAt: true,
              },
            }),
          ]);
        return { profile, categories, clothing, outfits, history, wishlist };
      },
      { isolationLevel: "RepeatableRead" },
    );
    let imageBytes = 0;
    async function encode(key: string | null) {
      if (!key) return null;
      const bytes = await readImage(key);
      if (!bytes) throw new Error("Falta una imagen.");
      imageBytes += bytes.length;
      if (imageBytes > backupMaxBytes * 0.75)
        throw new Error("La copia supera el límite de 50 MB.");
      return Buffer.from(bytes).toString("base64");
    }
    const clothing: Array<
      Omit<(typeof data.clothing)[number], "images"> & { images: string[] }
    > = [];
    for (const { images, ...item } of data.clothing) {
      const encodedImages: string[] = [];
      for (const { key } of images) encodedImages.push((await encode(key))!);
      clothing.push({ ...item, images: encodedImages });
    }
    const outfits: Array<
      Omit<(typeof data.outfits)[number], "items"> & { itemIds: string[] }
    > = [];
    for (const { items, coverImage, ...outfit } of data.outfits) {
      outfits.push({
        ...outfit,
        coverImage: await encode(coverImage),
        itemIds: items.map((item) => item.clothingItemId),
      });
    }
    const archive = {
      format: "wardrobe-backup",
      version: 1,
      exportedAt: new Date().toISOString(),
      profile: { ...data.profile, avatar: await encode(data.profile.avatar) },
      categories: data.categories,
      clothing,
      outfits,
      history: data.history.map(({ items, usedAt, ...record }) => ({
        ...record,
        usedAt: usedAt.toISOString().slice(0, 10),
        itemIds: items.map((item) => item.clothingItemId),
      })),
      wishlist: data.wishlist,
    };
    const json = JSON.stringify(archive);
    if (Buffer.byteLength(json) > backupMaxBytes)
      throw new Error("La copia supera el límite de 50 MB.");
    return new Response(json, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": 'attachment; filename="wardrobe-copia.json"',
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Wardrobe backup export", error);
    return new Response(
      error instanceof Error && error.message.includes("límite")
        ? error.message
        : "No pudimos crear la copia. Verificá que todas las imágenes estén disponibles.",
      { status: 500 },
    );
  }
}
