import Link from "next/link";
import { Plus } from "lucide-react";
import { PageTitle } from "@/components/ui";
import { Notice } from "@/components/feedback";
import { DeleteForm } from "@/modules/closet/delete-form";
import { Calendar } from "@/modules/history/calendar";
import { Statistics } from "@/modules/history/statistics";
import { deleteHistory } from "@/modules/history/actions";
import { civilLabel, monthRange, parseMonth } from "@/modules/history/dates";
import { requireUser } from "@/server/session";
import { db } from "@/server/db";

export const metadata = { title: "Calendario" };
export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; saved?: string }>;
}) {
  const user = await requireUser();
  const search = await searchParams;
  const month = parseMonth(search.month);
  const range = monthRange(month);
  const records = await db().outfitHistory.findMany({
    where: { userId: user.id, usedAt: { gte: range.start, lt: range.end } },
    orderBy: [{ usedAt: "desc" }, { id: "desc" }],
    include: {
      outfit: { select: { name: true } },
      items: { include: { clothing: { select: { name: true } } } },
    },
  });
  const counts: Record<string, number> = {};
  for (const record of records) {
    const day = record.usedAt.toISOString().slice(0, 10);
    counts[day] = (counts[day] ?? 0) + 1;
  }
  return (
    <div className="content-standard">
      <PageTitle
        title="Calendario e historial"
        description="Recordá tus outfits y descubrí cuánto usás tus prendas."
        actions={
          <Link href="/calendar/new" className="button button--primary">
            <Plus size={18} />
            Registrar outfit
          </Link>
        }
      />
      {search.saved === "1" && <Notice message="Registro guardado." />}
      <Calendar month={month} counts={counts} />
      <section className="history-section">
        <div className="section-heading">
          <h2>Historial de uso</h2>
        </div>
        {!records.length ? (
          <div className="empty">
            <h3>Todavía no hay registros</h3>
            <p>Registrá un outfit para empezar tu historial.</p>
            <Link className="button button--outline" href="/calendar/new">
              Registrar outfit
            </Link>
          </div>
        ) : (
          <ol className="history-list">
            {records.map((record) => (
              <li className="panel history-entry" key={record.id}>
                <div>
                  <time dateTime={record.usedAt.toISOString().slice(0, 10)}>
                    {civilLabel(record.usedAt)}
                  </time>
                  <h3>{record.outfit.name}</h3>
                  {record.items.length > 0 && (
                    <p>
                      {record.items
                        .map((item) => item.clothing.name)
                        .join(" · ")}
                    </p>
                  )}
                  {record.notes && (
                    <p className="history-notes">{record.notes}</p>
                  )}
                </div>
                <div className="actions">
                  <Link
                    className="button button--outline"
                    href={"/calendar/" + record.id + "/edit"}
                  >
                    Editar
                  </Link>
                  <DeleteForm
                    action={deleteHistory.bind(null, record.id)}
                    name={
                      "registro de " +
                      record.outfit.name +
                      " del " +
                      civilLabel(record.usedAt)
                    }
                  />
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
      <Statistics userId={user.id} />
    </div>
  );
}
