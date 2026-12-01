import Link from "next/link";
import { Plus, Tags } from "lucide-react";
import { Empty, PageTitle } from "@/components/ui";
import { Notice } from "@/components/feedback";
import { ClothingCard } from "@/modules/closet/clothing-card";
import { Pagination } from "@/components/pagination";
import { Filters } from "@/modules/closet/filters";
import {
  categories,
  closetStyles,
  listClothingPage,
  type Filters as FilterValues,
} from "@/modules/closet/queries";
import { requireUser } from "@/server/session";
import { ClosetScrollRestoration } from "@/modules/closet/scroll-restoration";

export const metadata = { title: "Mi armario" };
export default async function Closet({
  searchParams,
}: {
  searchParams: Promise<FilterValues>;
}) {
  const user = await requireUser();
  const filters = await searchParams;
  const requestedPage = Math.max(1, Number(filters.page) || 1);
  const [listing, categoryList, styles] = await Promise.all([
    listClothingPage(user.id, filters, false, requestedPage),
    categories(user.id),
    closetStyles(user.id),
  ]);
  const filtered = ["q", "category", "color", "season", "style"].some(
    (key) => filters[key],
  );
  const { deleted, ...filterValues } = filters;
  return (
    <div className="content-dashboard">
      <ClosetScrollRestoration />
      <PageTitle
        title="Mi armario"
        description="Buscá y organizá las prendas de tu colección."
        actions={
          <>
            <Link className="button button--outline" href="/closet/categories">
              <Tags size={17} />
              Categorías
            </Link>
            <Link className="button button--primary" href="/closet/new">
              <Plus size={18} />
              Agregar prenda
            </Link>
          </>
        }
      />
      {deleted === "1" && <Notice message="Prenda eliminada." />}
      <Filters
        current={filterValues}
        categories={categoryList}
        styles={styles}
      />
      <p className="results-count">
        {listing.total} {listing.total === 1 ? "prenda" : "prendas"}
      </p>
      {listing.items.length ? (
        <>
          <div className="clothing-grid">
            {listing.items.map((item) => (
              <ClothingCard key={item.id} item={item} />
            ))}
          </div>
          <Pagination
            page={listing.page}
            pageCount={listing.pageCount}
            total={listing.total}
            pathname="/closet"
            params={filterValues}
          />
        </>
      ) : filtered ? (
        <Empty
          title="Sin resultados"
          description="Probá con otros filtros o buscá otro nombre."
          href="/closet"
          label="Limpiar filtros"
        />
      ) : (
        <Empty
          title="Tu colección empieza acá"
          description="Agregá una prenda para empezar a organizar tu armario."
          href="/closet/new"
          label="Agregar prenda"
        />
      )}
    </div>
  );
}
