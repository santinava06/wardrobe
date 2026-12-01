import { db } from "@/server/db";
import { currentUser } from "@/server/session";
import { readImage } from "@/server/image-storage";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return new Response(null, { status: 401 });
  const { id } = await params;
  const image = await db().clothingImage.findFirst({
    where: { id, userId: user.id },
    select: { key: true, thumbnailKey: true },
  });
  if (!image) return new Response(null, { status: 404 });
  try {
    const wantsThumbnail =
      new URL(request.url).searchParams.get("size") === "thumb";
    const isThumbnail = wantsThumbnail && Boolean(image.thumbnailKey);
    const bytes = await readImage(
      isThumbnail ? image.thumbnailKey! : image.key,
    );
    if (!bytes) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "private, no-store",
        "Cross-Origin-Resource-Policy": "same-origin",
        "X-Wardrobe-Image-Variant": isThumbnail ? "thumbnail" : "original",
      },
    });
  } catch (error) {
    console.error("Wardrobe image read", error);
    return new Response(null, { status: 503 });
  }
}
