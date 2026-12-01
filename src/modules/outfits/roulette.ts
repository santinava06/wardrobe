import type { RecommendationClothing } from "@/modules/closet/queries";

type Group = "top" | "bottom" | "shoes" | "outer";
const groups: Record<string, Group> = {
  remeras: "top",
  camisas: "top",
  buzos: "top",
  sweaters: "top",
  pantalones: "bottom",
  jeans: "bottom",
  shorts: "bottom",
  zapatillas: "shoes",
  zapatos: "shoes",
  botas: "shoes",
  camperas: "outer",
  abrigos: "outer",
};
const aliases: Record<Group, string[]> = {
  top: [
    "top",
    "superior",
    "remera",
    "camisa",
    "blusa",
    "polo",
    "buzo",
    "sweater",
    "sueter",
    "hoodie",
    "cardigan",
  ],
  bottom: [
    "bottom",
    "inferior",
    "pantal",
    "jean",
    "short",
    "falda",
    "pollera",
    "calza",
    "legging",
  ],
  shoes: ["shoe", "calzado", "zapat", "zapato", "bota", "sandalia", "mocas"],
  outer: [
    "outer",
    "abrigo",
    "campera",
    "chaqueta",
    "tapado",
    "piloto",
    "parka",
  ],
};
export function clothingGroup(item: RecommendationClothing): Group | undefined {
  const category = item.category.parent?.name ?? item.category.name;
  const value = category.trim().toLocaleLowerCase("es-AR");
  if (groups[value]) return groups[value];
  return (["top", "shoes", "bottom", "outer"] as Group[]).find((group) =>
    aliases[group].some((alias) => value.includes(alias)),
  );
}

export function roulette(
  items: RecommendationClothing[],
  random = Math.random,
): RecommendationClothing[] | null {
  const available = items.filter((item) => item.status === "AVAILABLE");
  const seasons = ["Todo el año", "Primavera", "Verano", "Otoño", "Invierno"];
  const candidates = seasons
    .map((season) => {
      const compatible = available.filter(
        (item) => item.season === "Todo el año" || item.season === season,
      );
      return (["top", "bottom", "shoes"] as const).map((group) =>
        compatible.filter((item) => clothingGroup(item) === group),
      );
    })
    .filter((groups) => groups.every((group) => group.length));
  if (!candidates.length) return null;
  const choose = <T>(options: T[]) =>
    options[Math.floor(random() * options.length)];
  const selected = choose(candidates).map(choose);
  return selected;
}
