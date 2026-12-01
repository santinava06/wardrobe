import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { HistoryForm } from "@/modules/history/form";
import { todayCivil } from "@/modules/history/dates";
import { requireUser } from "@/server/session";
import { db } from "@/server/db";

export default async function EditHistory({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const [record, outfits] = await Promise.all([
    db().outfitHistory.findFirst({ where: { id, userId: user.id } }),
    db().outfit.findMany({
      where: { userId: user.id },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ]);
  if (!record) notFound();
  return (
    <>
      <PageTitle title="Editar registro" />
      <HistoryForm
        outfits={outfits}
        initialDate={todayCivil()}
        history={{
          ...record,
          usedAt: record.usedAt.toISOString().slice(0, 10),
          updatedAt: record.updatedAt.toISOString(),
        }}
      />
    </>
  );
}
