import Link from "next/link";

export function Pagination({
  page,
  pageCount,
  total,
  pathname,
  params = {},
}: {
  page: number;
  pageCount: number;
  total: number;
  pathname: string;
  params?: Record<string, string | string[] | undefined>;
}) {
  if (pageCount <= 1) return null;
  const href = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (key !== "page" && typeof value === "string" && value)
        query.set(key, value);
    }
    if (target > 1) query.set("page", String(target));
    const search = query.toString();
    return search ? `${pathname}?${search}` : pathname;
  };
  return (
    <nav className="pagination" aria-label="Paginación">
      <Link
        className="button button--outline"
        href={href(page - 1)}
        aria-disabled={page <= 1}
        tabIndex={page <= 1 ? -1 : undefined}
      >
        Anterior
      </Link>
      <span>
        Página {page} de {pageCount} · {total} resultados
      </span>
      <Link
        className="button button--outline"
        href={href(page + 1)}
        aria-disabled={page >= pageCount}
        tabIndex={page >= pageCount ? -1 : undefined}
      >
        Siguiente
      </Link>
    </nav>
  );
}
