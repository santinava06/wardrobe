import Link from "next/link";
import { Plus } from "lucide-react";
import { PageTitle } from "@/components/ui";
import { OutfitList } from "@/modules/outfits/list";
import { requireUser } from "@/server/session";
import { recommendationClothing } from "@/modules/closet/queries";
import { RoulettePanel } from "@/modules/outfits/roulette-panel";
export const metadata = { title: "Outfits" };
export default async function OutfitsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const user = await requireUser();
  const { page } = await searchParams;
  return (
    <>
      <PageTitle
        title="Outfits"
        description="Tus combinaciones guardadas."
        actions={
          <Link href="/outfits/new" className="button button--primary">
            <Plus size={18} />
            Crear outfit
          </Link>
        }
      />
      <RoulettePanel clothing={await recommendationClothing(user.id)} />
      <OutfitList userId={user.id} page={Math.max(1, Number(page) || 1)} />
    </>
  );
}
