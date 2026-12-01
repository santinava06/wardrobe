import { Empty, PageTitle } from "@/components/ui";
import { ClothingCard } from "@/modules/closet/clothing-card";
import { listClothingPage } from "@/modules/closet/queries";
import { requireUser } from "@/server/session";
import { OutfitList } from "@/modules/outfits/list";
import { Pagination } from "@/components/pagination";

export const metadata = { title: "Favoritos" };
export default async function Favorites({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; outfitPage?: string }>;
}) {
  const user = await requireUser();
  const search = await searchParams;
  const items = await listClothingPage(
    user.id,
    {},
    true,
    Math.max(1, Number(search.page) || 1),
  );
  return (
    <>
      <PageTitle
        title="Favoritos"
        description="Tus prendas elegidas, siempre a mano."
      />
      <h2>Prendas</h2>
      {items.items.length ? (
        <>
          <div className="clothing-grid">
            {items.items.map((item) => (
              <ClothingCard key={item.id} item={item} />
            ))}
          </div>
          <Pagination
            {...items}
            pathname="/favorites"
            params={{ outfitPage: search.outfitPage }}
          />
        </>
      ) : (
        <Empty
          title="Todavía no hay favoritos"
          description="Tocá el corazón de una prenda para guardarla acá."
          href="/closet"
          label="Explorar mi armario"
        />
      )}
      <section className="recent">
        <div className="section-heading">
          <h2>Outfits</h2>
        </div>
        <OutfitList
          userId={user.id}
          favorites
          page={Math.max(1, Number(search.outfitPage) || 1)}
          pathname="/favorites"
          params={{ page: search.page }}
        />
      </section>
    </>
  );
}
