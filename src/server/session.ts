import { createHash, randomBytes } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

const cookieName = "wardrobe_session";
const digest = (token: string) =>
  createHash("sha256").update(token).digest("hex");

export const currentUser = cache(async () => {
  const token = (await cookies()).get(cookieName)?.value;
  if (!token || !/^[a-f0-9]{64}$/.test(token)) return null;
  const session = await db().session.findUnique({
    where: { tokenHash: digest(token) },
    select: {
      expiresAt: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          theme: true,
          avatar: true,
          city: true,
          temperatureUnit: true,
          stylePreferences: true,
          notificationsEnabled: true,
        },
      },
    },
  });
  return session && session.expiresAt > new Date()
    ? { ...session.user, offlineSession: digest("offline:" + token) }
    : null;
});

export async function requireUser() {
  const user = await currentUser();
  if (!user) redirect("/login");
  return user;
}

export async function startSession(userId: string) {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  await db().session.create({
    data: { userId, expiresAt: expires, tokenHash: digest(token) },
  });
  (await cookies()).set(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(cookieName)?.value;
  if (token)
    await db().session.deleteMany({ where: { tokenHash: digest(token) } });
  jar.delete(cookieName);
}
