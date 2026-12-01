import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { ItemForm } from "@/modules/closet/item-form";
import { categories, getClothing } from "@/modules/closet/queries";
import { requireUser } from "@/server/session";

export const metadata = { title: "Editar prenda" };
export default async function EditClothing({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const user = await requireUser();
  const [{ id }, { from }] = await Promise.all([params, searchParams]);
  const [item, options] = await Promise.all([
    getClothing(user.id, id),
    categories(user.id),
  ]);
  if (!item) notFound();
  return (
    <>
      <PageTitle title="Editar prenda" description={item.name} />
      <ItemForm item={item} categories={options} returnTo={from && /^\/closet(?:\?|$)/.test(from) ? from : undefined} />
    </>
  );
}
