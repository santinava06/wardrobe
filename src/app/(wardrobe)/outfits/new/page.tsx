import { PageTitle } from "@/components/ui";
import { listClothing } from "@/modules/closet/queries";
import { OutfitForm } from "@/modules/outfits/form";
import { requireUser } from "@/server/session";
export default async function NewOutfit({
  searchParams,
}: {
  searchParams: Promise<{ item?: string | string[]; name?: string; season?: string; occasion?: string; style?: string }>;
}) {
  const user = await requireUser();
  const { item, name, season, occasion, style } = await searchParams;
  const selected = typeof item === "string" ? item.split(",") : (item ?? []);
  return (
    <>
      <PageTitle title="Crear outfit" />
      <OutfitForm
        clothing={await listClothing(user.id)}
        initialItemIds={selected.slice(0, 50)}
        defaults={{ name: typeof name === "string" ? name : "", season: typeof season === "string" ? season : "", occasion: typeof occasion === "string" ? occasion : "", style: typeof style === "string" ? style : "" }}
      />
    </>
  );
}
