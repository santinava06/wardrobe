import { db } from "@/server/db";
import { currentUser } from "@/server/session";
import { createHash } from "node:crypto";

async function catalogVersion(userId: string) {
  const [clothing, outfits, categories] = await Promise.all([
    db().clothingItem.aggregate({
      where: { userId },
      _count: true,
      _max: { updatedAt: true },
    }),
    db().outfit.aggregate({
      where: { userId },
      _count: true,
      _max: { updatedAt: true },
    }),
    db().category.findMany({
      where: { userId },
      select: { id: true, name: true, parentId: true, createdAt: true },
      orderBy: { id: "asc" },
    }),
  ]);
  return createHash("sha256")
    .update(
      JSON.stringify({
        clothing: [clothing._count, clothing._max.updatedAt?.toISOString()],
        outfits: [outfits._count, outfits._max.updatedAt?.toISOString()],
        categories,
      }),
    )
    .digest("base64url");
}

export async function GET(request: Request) {
  const user = await currentUser();
  if (!user)
    return Response.json(
      { error: "Iniciá sesión para sincronizar." },
      { status: 401 },
    );
  try {
    const version = await catalogVersion(user.id);
    if (new URL(request.url).searchParams.get("version") === version)
      return new Response(null, {
        status: 204,
        headers: { "Cache-Control": "private, no-store" },
      });
    const data = await db().$transaction(
      async (tx) => {
        const [categories, clothing, outfits] = await Promise.all([
          tx.category.findMany({
            where: { userId: user.id },
            select: { id: true, name: true, parentId: true },
            orderBy: { name: "asc" },
          }),
          tx.clothingItem.findMany({
            where: { userId: user.id },
            include: {
              images: { orderBy: { position: "asc" }, select: { id: true } },
            },
            orderBy: { createdAt: "desc" },
          }),
          tx.outfit.findMany({
            where: { userId: user.id },
            include: {
              items: {
                orderBy: { position: "asc" },
                select: { clothingItemId: true },
              },
            },
            orderBy: { createdAt: "desc" },
          }),
        ]);
        return {
          categories,
          clothing,
          outfits: outfits.map(({ coverImage, items, ...outfit }) => ({
            ...outfit,
            hasCover: Boolean(coverImage),
            itemIds: items.map((item) => item.clothingItemId),
          })),
        };
      },
      { isolationLevel: "RepeatableRead" },
    );
    return Response.json(
      { userId: user.id, name: user.name, syncVersion: version, ...data },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    console.error("Wardrobe offline snapshot", error);
    return Response.json(
      { error: "No pudimos actualizar los datos locales." },
      { status: 503 },
    );
  }
}
