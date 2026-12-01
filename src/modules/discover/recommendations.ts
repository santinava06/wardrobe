import type { RecommendationClothing } from "@/modules/closet/queries";
import { clothingGroup } from "@/modules/outfits/roulette";
import type { Weather } from "./weather";

export type RecommendationInput = {
  weather: Weather | null;
  occasion: string;
  styles: string[];
  excluded: string[];
  month?: number;
};
export type Recommendation = {
  items: RecommendationClothing[];
  reason: string;
  season: string;
};

function norm(value: string) {
  return value.trim().toLocaleLowerCase("es-AR");
}
function seasonFor(month: number) {
  if ([12, 1, 2].includes(month)) return "Verano";
  if ([3, 4, 5].includes(month)) return "Otoño";
  if ([6, 7, 8].includes(month)) return "Invierno";
  return "Primavera";
}
function compatibleSeason(item: RecommendationClothing, season: string) {
  return (
    norm(item.season) === "todo el año" || norm(item.season) === norm(season)
  );
}
function choose<T>(items: T[], offset: number) {
  return items.length ? items[offset % items.length] : undefined;
}

export function recommendations(
  items: RecommendationClothing[],
  input: RecommendationInput,
): Recommendation[] {
  const season = seasonFor(input.month ?? new Date().getMonth() + 1);
  const feels = input.weather?.apparentTemperature;
  const rainy = Boolean(
    input.weather &&
    (input.weather.precipitation > 0 || input.weather.weatherCode >= 51),
  );
  const styles = input.styles.map(norm).filter(Boolean);
  const occasion = norm(input.occasion);
  const allowed = items.filter(
    (item) =>
      item.status === "AVAILABLE" &&
      !input.excluded.includes(item.id) &&
      compatibleSeason(item, season) &&
      (!styles.length ||
        !item.style.trim() ||
        styles.includes(norm(item.style))) &&
      (!occasion || !item.occasion.trim() || norm(item.occasion) === occasion),
  );
  const group = (name: "top" | "bottom" | "shoes" | "outer") =>
    allowed.filter((item) => clothingGroup(item) === name);
  const tops = group("top"),
    bottoms = group("bottom"),
    shoes = group("shoes"),
    outer = group("outer");
  if (!tops.length || !bottoms.length || !shoes.length) return [];
  const needsOuter = feels !== undefined && feels < 18;
  const result: Recommendation[] = [];
  for (let index = 0; index < 3; index++) {
    const picked = [
      choose(tops, index),
      choose(bottoms, index),
      choose(shoes, index),
    ].filter(Boolean) as RecommendationClothing[];
    const layer = needsOuter || rainy ? choose(outer, index) : undefined;
    if (layer) picked.push(layer);
    const key = picked.map((item) => item.id).join("|");
    if (
      result.every(
        (entry) => entry.items.map((item) => item.id).join("|") !== key,
      )
    ) {
      const climate =
        feels === undefined
          ? `temporada ${season.toLocaleLowerCase("es-AR")}`
          : `${Math.round(feels)} °C de sensación térmica`;
      result.push({
        items: picked,
        season,
        reason:
          rainy && !layer
            ? `Hay lluvia y no encontré una capa disponible. Selección por ${climate}.`
            : `Selección por ${climate}${rainy ? ", con opción de lluvia" : ""}.`,
      });
    }
  }
  return result;
}
