import Link from "next/link";
import { db } from "@/server/db";
import { DeleteForm } from "@/modules/closet/delete-form";
import { deleteOutfit } from "./actions";
import { OutfitFavorite } from "./favorite";
import { Badge } from "@/components/visual";
import { GarmentImage } from "@/components/garment-image";
import { Pagination } from "@/components/pagination";

const pageSize = 12;

export async function OutfitList({
  userId,
  favorites = false,
  page = 1,
  pathname = "/outfits",
  params,
}: {
  userId: string;
  favorites?: boolean;
  page?: number;
  pathname?: string;
  params?: Record<string, string | string[] | undefined>;
}) {
  const where = { userId, ...(favorites ? { isFavorite: true } : {}) };
  const total = await db().outfit.count({ where });
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(Math.max(1, page), pageCount);
  const outfits = await db().outfit.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (currentPage - 1) * pageSize,
    take: pageSize,
    include: {
      items: {
        orderBy: { position: "asc" },
        include: {
          clothing: {
            include: {
              images: { orderBy: { position: "asc" }, take: 1 },
              category: {
                select: { name: true, parent: { select: { name: true } } },
              },
            },
          },
        },
      },
    },
  });
  if (!outfits.length)
    return (
      <p className="outfit-empty">
        {favorites
          ? "Todavía no tenés outfits favoritos."
          : "Todavía no creaste outfits. Elegí prendas de tu armario para armar el primero."}
      </p>
    );
  return (
    <>
      <div className="outfit-list">
        {outfits.map((outfit) => (
          <article className="panel outfit-card" key={outfit.id}>
            {outfit.coverImage && (
              <div className="outfit-cover">
                <GarmentImage
                  src={"/api/outfits/" + outfit.id + "/cover"}
                  alt={"Portada de " + outfit.name}
                  category="outfit"
                  sizes="(max-width: 700px) 90vw, 400px"
                />
              </div>
            )}
            <div className="outfit-images">
              {outfit.items.map(({ clothing }) => (
                <div className="outfit-image" key={clothing.id}>
                  <GarmentImage compact sizes="140px" src={clothing.images[0] ? "/api/images/" + clothing.images[0].id + "?size=thumb" : undefined} alt={clothing.name} category={clothing.category.parent?.name ?? clothing.category.name} />
                </div>
              ))}
            </div>
            <h2>{outfit.name}</h2>
            <p>{outfit.description}</p>
            <div className="outfit-badges">
              {outfit.isFavorite && <Badge tone="accent">Favorito</Badge>}
              {[outfit.season, outfit.style, outfit.occasion]
                .filter(Boolean)
                .map((value) => (
                  <Badge key={value}>{value}</Badge>
                ))}
            </div>
            <div className="actions">
              <Link
                className="button button--outline"
                href={"/outfits/" + outfit.id + "/edit"}
              >
                Editar
              </Link>
              <OutfitFavorite
                id={outfit.id}
                favorite={outfit.isFavorite}
                name={outfit.name}
              />
              <DeleteForm
                action={deleteOutfit.bind(null, outfit.id)}
                name={outfit.name}
              />
            </div>
          </article>
        ))}
      </div>
      <Pagination
        page={currentPage}
        pageCount={pageCount}
        total={total}
        pathname={pathname}
        params={params}
      />
    </>
  );
}
