import { PageTitle } from "@/components/ui";
import { recommendationClothing } from "@/modules/closet/queries";
import { DiscoverPanel } from "@/modules/discover/discover-panel";
import { requireUser } from "@/server/session";

export default async function Discover() {
  const user = await requireUser();
  const clothing = await recommendationClothing(user.id);
  return (
    <>
      <PageTitle
        title="Discover"
        description="Sugerencias pensadas para tu armario y el día de hoy."
      />
      <DiscoverPanel
        clothing={clothing}
        weather={null}
        cityConfigured={Boolean(user.city.trim())}
        temperatureUnit={user.temperatureUnit}
        stylePreferences={user.stylePreferences}
      />
    </>
  );
}
