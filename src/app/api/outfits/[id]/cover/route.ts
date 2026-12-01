import { db } from "@/server/db";
import { currentUser } from "@/server/session";
import { readImage } from "@/server/image-storage";

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await currentUser();
  if (!user) return new Response(null, { status: 401 });
  const { id } = await params;
  const outfit = await db().outfit.findFirst({
    where: { id, userId: user.id },
    select: { coverImage: true },
  });
  if (!outfit?.coverImage) return new Response(null, { status: 404 });
  try {
    const bytes = await readImage(outfit.coverImage);
    if (!bytes) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch (error) {
    console.error("Wardrobe cover read", error);
    return new Response(null, { status: 503 });
  }
}
