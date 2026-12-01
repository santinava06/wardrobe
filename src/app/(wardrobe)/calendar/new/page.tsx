import { PageTitle } from "@/components/ui";
import { HistoryForm } from "@/modules/history/form";
import { parseCivilDate, todayCivil } from "@/modules/history/dates";
import { requireUser } from "@/server/session";
import { db } from "@/server/db";

export default async function NewHistory({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await requireUser();
  const { date } = await searchParams;
  const outfits = await db().outfit.findMany({
    where: { userId: user.id },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return (
    <>
      <PageTitle
        title="Registrar outfit"
        description="Guardá lo que usaste en una fecha."
      />
      <HistoryForm
        outfits={outfits}
        initialDate={date && parseCivilDate(date) ? date : todayCivil()}
      />
    </>
  );
}
