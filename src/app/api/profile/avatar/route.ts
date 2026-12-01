import { currentUser } from "@/server/session";
import { readImage } from "@/server/image-storage";

export async function GET() {
  const user = await currentUser();
  if (!user) return new Response(null, { status: 401 });
  if (!user.avatar) return new Response(null, { status: 404 });
  try {
    const bytes = await readImage(user.avatar);
    if (!bytes) return new Response(null, { status: 404 });
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "private, no-store",
        "Cross-Origin-Resource-Policy": "same-origin",
      },
    });
  } catch (error) {
    console.error("Wardrobe avatar read", error);
    return new Response(null, { status: 503 });
  }
}
