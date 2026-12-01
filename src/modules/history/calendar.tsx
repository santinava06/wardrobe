import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { monthKey } from "./dates";

export function Calendar({
  month,
  counts,
}: {
  month: Date;
  counts: Record<string, number>;
}) {
  const year = month.getUTCFullYear(),
    index = month.getUTCMonth();
  const days = new Date(Date.UTC(year, index + 1, 0)).getUTCDate();
  const offset = (month.getUTCDay() + 6) % 7;
  const label = new Intl.DateTimeFormat("es-AR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(month);
  const prev =
    year === 1000 && index === 0
      ? null
      : monthKey(new Date(Date.UTC(year, index - 1, 1)));
  const next =
    year === 9999 && index === 11
      ? null
      : monthKey(new Date(Date.UTC(year, index + 1, 1)));
  return (
    <section className="panel calendar-panel">
      <div className="calendar-header">
        <h2>{label}</h2>
        <nav aria-label="Cambiar mes" className="actions">
          {prev && (
            <Link
              className="icon-button"
              href={"/calendar?month=" + prev}
              aria-label="Mes anterior"
            >
              <ChevronLeft size={18} />
            </Link>
          )}
          {next && (
            <Link
              className="icon-button"
              href={"/calendar?month=" + next}
              aria-label="Mes siguiente"
            >
              <ChevronRight size={18} />
            </Link>
          )}
        </nav>
      </div>
      <div className="calendar-grid" aria-label={"Calendario de " + label}>
        {["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"].map((day, index) => (
          <span className="calendar-weekday" key={index}>
            {day}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={"blank" + i} />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const date = monthKey(month) + "-" + String(i + 1).padStart(2, "0");
          const count = counts[date] ?? 0;
          return (
            <Link
              className={"calendar-day" + (count ? " has-uses" : "")}
              key={date}
              href={"/calendar/new?date=" + date}
              aria-label={
                date +
                ", " +
                (count === 1 ? "1 registro" : count + " registros") +
                ". Agregar registro"
              }
            >
              <span>{i + 1}</span>
              {count > 0 && (
                <small>
                  {count} {count === 1 ? "uso" : "usos"}
                </small>
              )}
              <Plus className="calendar-add" size={13} />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
