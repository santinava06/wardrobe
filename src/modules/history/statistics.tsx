import Link from "next/link";
import { db } from "@/server/db";

type Entry = { id: string; name: string; count: number };

export async function Statistics({ userId }: { userId: string }) {
  const [recordCount, dayGroups, outfitGroups, clothingGroups, items] =
    await Promise.all([
      db().outfitHistory.count({ where: { userId } }),
      db().outfitHistory.groupBy({ by: ["usedAt"], where: { userId } }),
      db().outfitHistory.groupBy({
        by: ["outfitId"],
        where: { userId },
        _count: { _all: true },
        orderBy: { _count: { outfitId: "desc" } },
        take: 5,
      }),
      db().outfitHistoryItem.groupBy({
        by: ["clothingItemId"],
        where: { userId },
        _count: { _all: true },
        orderBy: { _count: { clothingItemId: "desc" } },
      }),
      db().clothingItem.findMany({
        where: { userId },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    ]);
  const outfitIds = outfitGroups.map(({ outfitId }) => outfitId);
  const outfits = outfitIds.length
    ? await db().outfit.findMany({
        where: { userId, id: { in: outfitIds } },
        select: { id: true, name: true },
      })
    : [];
  const outfitNames = new Map(
    outfits.map((outfit) => [outfit.id, outfit.name]),
  );
  const clothingCounts = new Map(
    clothingGroups.map((group) => [group.clothingItemId, group._count._all]),
  );
  const mostOutfits: Entry[] = outfitGroups
    .map((group) => ({
      id: group.outfitId,
      name: outfitNames.get(group.outfitId) ?? "Outfit eliminado",
      count: group._count._all,
    }))
    .filter((entry) => entry.name !== "Outfit eliminado");
  const ranked = items.map((item) => ({
    ...item,
    count: clothingCounts.get(item.id) ?? 0,
  }));
  const mostItems = ranked
    .filter((item) => item.count > 0)
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, 5);
  const leastItems = [...ranked]
    .sort((a, b) => a.count - b.count || a.name.localeCompare(b.name))
    .slice(0, 5);
  const days = dayGroups.length;
  const ranking = (entries: Entry[], kind: "closet" | "outfits") =>
    entries.length ? (
      <ul className="usage-ranking">
        {entries.map((entry) => (
          <li key={entry.id}>
            {kind === "closet" ? (
              <Link href={`/closet/${entry.id}`}>{entry.name}</Link>
            ) : (
              <span>{entry.name}</span>
            )}
            <strong>
              {entry.count} {entry.count === 1 ? "uso" : "usos"}
            </strong>
          </li>
        ))}
      </ul>
    ) : (
      <p>Sin registros todavía.</p>
    );
  return (
    <section className="usage-section">
      <div className="section-heading">
        <h2>Estadísticas de uso</h2>
      </div>
      <div className="stats usage-totals">
        <div className="stat">
          <span>
            <strong>{recordCount}</strong>
            <span>Registros</span>
          </span>
        </div>
        <div className="stat">
          <span>
            <strong>{days}</strong>
            <span>Días con uso</span>
          </span>
        </div>
        <div className="stat">
          <span>
            <strong>
              {days
                ? (recordCount / days).toLocaleString("es-AR", {
                    maximumFractionDigits: 1,
                  })
                : "0"}
            </strong>
            <span>Outfits por día registrado</span>
          </span>
        </div>
      </div>
      <div className="usage-grid">
        <section className="panel">
          <h2>Outfits más usados</h2>
          {ranking(mostOutfits, "outfits")}
        </section>
        <section className="panel">
          <h2>Prendas más usadas</h2>
          {ranking(mostItems, "closet")}
        </section>
        <section className="panel">
          <h2>Prendas menos usadas</h2>
          {ranking(leastItems, "closet")}
        </section>
      </div>
    </section>
  );
}
