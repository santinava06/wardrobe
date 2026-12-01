import { notFound } from "next/navigation";
import { PageTitle } from "@/components/ui";
import { listClothing } from "@/modules/closet/queries";
import { OutfitForm } from "@/modules/outfits/form";
import { requireUser } from "@/server/session";
import { db } from "@/server/db";
export default async function EditOutfit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const [outfit, clothing] = await Promise.all([
    db().outfit.findUnique({
      where: { userId_id: { userId: user.id, id } },
      include: { items: true },
    }),
    listClothing(user.id),
  ]);
  if (!outfit) notFound();
  return (
    <>
      <PageTitle title="Editar outfit" />
      <OutfitForm
        clothing={clothing}
        outfit={{
          ...outfit,
          itemIds: outfit.items.map((item) => item.clothingItemId),
        }}
      />
    </>
  );
}
