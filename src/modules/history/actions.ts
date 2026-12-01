"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/server/db";
import { requireUser } from "@/server/session";
import { reportError, UserError, type FormState } from "@/server/errors";
import { parseCivilDate } from "./dates";

const schema = z.object({
  outfitId: z.uuid("Elegí un outfit."),
  usedAt: z
    .string()
    .refine(
      (value) => parseCivilDate(value) !== null,
      "Ingresá una fecha válida.",
    ),
  notes: z
    .string()
    .trim()
    .max(1200, "Las notas pueden tener hasta 1200 caracteres."),
});

export async function saveHistory(
  id: string | null,
  _: FormState,
  form: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const result = schema.safeParse(Object.fromEntries(form));
  if (!result.success) return { error: result.error.issues[0].message };
  const { outfitId, usedAt, notes } = result.data;
  try {
    await db().$transaction(
      async (tx) => {
        const outfit = await tx.outfit.findUnique({
          where: { userId_id: { userId: user.id, id: outfitId } },
          include: { items: { select: { clothingItemId: true } } },
        });
        if (!outfit) throw new UserError("El outfit ya no está disponible.");
        if (id) {
          const current = await tx.outfitHistory.findFirst({
            where: { id, userId: user.id },
          });
          if (!current)
            throw new UserError("El registro ya no está disponible.");
          if (current.updatedAt.toISOString() !== form.get("updatedAt"))
            throw new UserError(
              "El registro cambió. Volvé a abrirlo para editarlo.",
            );
          await tx.outfitHistory.update({
            where: { id },
            data: { outfitId, usedAt: parseCivilDate(usedAt)!, notes },
          });
          if (current.outfitId !== outfitId) {
            await tx.outfitHistoryItem.deleteMany({
              where: { historyId: id, userId: user.id },
            });
            await tx.outfitHistoryItem.createMany({
              data: outfit.items.map((item) => ({
                historyId: id,
                userId: user.id,
                clothingItemId: item.clothingItemId,
              })),
            });
          }
        } else {
          const saved = await tx.outfitHistory.create({
            data: {
              userId: user.id,
              outfitId,
              usedAt: parseCivilDate(usedAt)!,
              notes,
            },
          });
          await tx.outfitHistoryItem.createMany({
            data: outfit.items.map((item) => ({
              historyId: saved.id,
              userId: user.id,
              clothingItemId: item.clothingItemId,
            })),
          });
        }
      },
      { isolationLevel: "Serializable" },
    );
  } catch (error) {
    return reportError(
      error,
      "No pudimos guardar el registro. Intentá nuevamente.",
    );
  }
  revalidatePath("/calendar");
  revalidatePath("/outfits");
  redirect("/calendar?month=" + usedAt.slice(0, 7) + "&saved=1");
}

export async function deleteHistory(id: string): Promise<FormState> {
  const user = await requireUser();
  try {
    const result = await db().outfitHistory.deleteMany({
      where: { id, userId: user.id },
    });
    if (!result.count)
      throw new UserError("El registro ya no está disponible.");
    revalidatePath("/calendar");
    revalidatePath("/outfits");
    return { success: "Registro eliminado." };
  } catch (error) {
    return reportError(error, "No pudimos eliminar el registro.");
  }
}
