"use server";

import { createHash, randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/password";
import {
  currentUser,
  endSession,
  requireUser,
  startSession,
} from "@/server/session";
import { reportError, type FormState } from "@/server/errors";
import { defaultCategories } from "@/modules/closet/validation";
import { loginSchema, profileSchema, registrationSchema } from "./validation";
import { cleanImages, storeImage } from "@/server/image-storage";
import { optimizeImage } from "@/server/optimize-image";

export async function authenticate(
  mode: "login" | "register",
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const schema = mode === "register" ? registrationSchema : loginSchema;
  const result = schema.safeParse(Object.fromEntries(form));
  if (!result.success) return { error: result.error.issues[0].message };
  const { email, password } = result.data;
  try {
    const bucket = Math.floor(Date.now() / 600_000);
    const key = createHash("sha256")
      .update(mode + ":" + email + ":" + bucket)
      .digest("hex");
    const attempt = await db().authAttempt.upsert({
      where: { key },
      create: { key, expiresAt: new Date((bucket + 1) * 600_000) },
      update: { count: { increment: 1 } },
    });
    if (attempt.count > 10)
      return { error: "Demasiados intentos. Volvé a probar en unos minutos." };
    if (attempt.count === 1) {
      await db().authAttempt.deleteMany({
        where: { expiresAt: { lt: new Date() } },
      });
      await db().session.deleteMany({
        where: { expiresAt: { lt: new Date() } },
      });
    }
    if (mode === "register" && "name" in result.data) {
      const user = await db().user.create({
        data: {
          email,
          name: String(result.data.name),
          passwordHash: await hashPassword(password),
          categories: { create: defaultCategories.map((name) => ({ name })) },
        },
      });
      await startSession(user.id);
    } else {
      const user = await db().user.findUnique({ where: { email } });
      if (!(await verifyPassword(password, user?.passwordHash)) || !user) {
        return { error: "Revisá tu correo y contraseña." };
      }
      await startSession(user.id);
    }
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return { error: "Ya hay una cuenta con ese correo." };
    }
    return reportError(
      error,
      "No pudimos abrir la sesión. Intentá nuevamente.",
    );
  }
  redirect("/");
}

export async function updateProfile(
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const result = profileSchema.safeParse({
    ...Object.fromEntries(form),
    notificationsEnabled: form.get("notificationsEnabled") === "on",
  });
  if (!result.success) return { error: result.error.issues[0].message };
  const photo = form.get("avatar");
  const file = photo instanceof File && photo.size ? photo : null;
  let uploaded: string | null = null;
  let previous: string | null = null;
  try {
    if (file) {
      const bytes = await optimizeImage(file, true);
      uploaded = randomUUID() + ".webp";
      await storeImage(uploaded, bytes);
    }
    await db().$transaction(
      async (tx) => {
        const current = await tx.user.findUniqueOrThrow({
          where: { id: user.id },
          select: { avatar: true },
        });
        previous = current.avatar;
        const { stylePreferences, ...data } = result.data;
        await tx.user.update({
          where: { id: user.id },
          data: {
            ...data,
            stylePreferences: [
              ...new Set(
                stylePreferences
                  .split(",")
                  .map((value) => value.trim())
                  .filter(Boolean),
              ),
            ],
            avatar:
              uploaded ??
              (form.get("removeAvatar") === "on" ? null : current.avatar),
          },
        });
      },
      { isolationLevel: "Serializable" },
    );
    if (previous && (uploaded || form.get("removeAvatar") === "on"))
      await cleanImages([previous]);
    revalidatePath("/", "layout");
    return { success: "Perfil actualizado." };
  } catch (error) {
    if (uploaded) await cleanImages([uploaded]);
    return reportError(error, "No pudimos guardar tus preferencias.");
  }
}

export async function signOut() {
  if (await currentUser()) await endSession();
  redirect("/login");
}
