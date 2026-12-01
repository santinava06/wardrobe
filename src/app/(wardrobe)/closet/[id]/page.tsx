import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Pencil } from "lucide-react";
import { PageTitle } from "@/components/ui";
import { Notice } from "@/components/feedback";
import { deleteClothing } from "@/modules/closet/actions";
import { DeleteForm } from "@/modules/closet/delete-form";
import { FavoriteButton } from "@/modules/closet/favorite-button";
import { getClothing } from "@/modules/closet/queries";
import { statuses } from "@/modules/closet/validation";
import { requireUser } from "@/server/session";

export default async function Details({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string; from?: string }>;
}) {
  const user = await requireUser();
  const [{ id }, { saved, from }] = await Promise.all([params, searchParams]);
  const item = await getClothing(user.id, id);
  if (!item) notFound();
  const returnTo = from && /^\/closet(?:\?|$)/.test(from) ? from : "/closet";
  const editHref = `/closet/${id}/edit${returnTo !== "/closet" ? `?from=${encodeURIComponent(returnTo)}` : ""}`;
  const details = [
    [
      "Categoría",
      item.category.parent
        ? item.category.parent.name + " / " + item.category.name
        : item.category.name,
    ],
    ["Color principal", item.primaryColor],
    ["Colores secundarios", item.secondaryColors.join(", ")],
    ["Marca", item.brand],
    ["Temporada", item.season],
    ["Estilo", item.style],
    ["Ocasión", item.occasion],
    ["Disponibilidad", statuses[item.status]],
  ];
  return (
    <>
      <nav className="breadcrumbs" aria-label="Ruta de navegación">
        <Link className="text-link back-link" href={returnTo}>
        <ArrowLeft size={16} />
        Mi armario
        </Link>
        <span aria-hidden="true">/</span>
        <span>{item.category.name}</span>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{item.name}</span>
      </nav>
      <PageTitle
        title={item.name}
        actions={
          <>
            <Link className="button button--primary" href={editHref}>
              <Pencil size={16} />
              Editar
            </Link>
            <DeleteForm
              action={deleteClothing.bind(null, id)}
              name={item.name}
            />
          </>
        }
      />
      {saved === "1" && <Notice message="Prenda guardada." />}
      <div className="detail-grid">
        <div className="detail-photos">
          {item.images.map(({ id: photoId }, index) => (
            <div className="detail-photo" key={photoId}>
              <Image
                src={"/api/images/" + photoId}
                alt={item.name + " · foto " + (index + 1)}
                fill
                unoptimized
                className="contain"
              />
              {index === 0 && (
                <FavoriteButton
                  id={id}
                  favorite={item.isFavorite}
                  name={item.name}
                />
              )}
            </div>
          ))}
        </div>
        <section className="panel">
          <h2>Detalles</h2>
          {item.description && (
            <p className="item-description">{item.description}</p>
          )}
          <dl>
            {details
              .filter(([, value]) => value)
              .map(([label, value]) => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
          </dl>
        </section>
      </div>
    </>
  );
}
