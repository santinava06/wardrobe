import { getWeather } from "@/modules/discover/weather";
import { currentUser } from "@/server/session";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Iniciá sesión." }, { status: 401 });
  const weather = await getWeather(user.city);
  return Response.json({ weather }, { headers: { "Cache-Control": "private, no-store" } });
}
