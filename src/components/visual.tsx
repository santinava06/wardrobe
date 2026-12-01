import { Footprints, Layers3, Shirt, Watch } from "lucide-react";
import type { ReactNode } from "react";

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "accent" | "success" | "warning";
}) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}

export function GarmentPlaceholder({
  category,
  compact = false,
  unavailable = false,
}: {
  category: string;
  compact?: boolean;
  unavailable?: boolean;
}) {
  const normalized = category.toLocaleLowerCase("es-AR");
  const Icon = /zapat|zapato|bota|sandalia|calzado/.test(normalized)
    ? Footprints
    : /accesorio|reloj|joya/.test(normalized)
      ? Watch
      : /campera|abrigo|buzo|sweater|top|remera|camisa|blusa/.test(normalized)
        ? Shirt
        : Layers3;
  return (
    <span
      className={`garment-placeholder${compact ? " garment-placeholder--compact" : ""}`}
      role="img"
      aria-label={unavailable ? `Foto de ${category} no disponible` : `Sin foto de ${category}`}
    >
      <Icon aria-hidden size={compact ? 17 : 31} strokeWidth={1.35} />
      {!compact && <small>{unavailable ? "Foto no disponible" : "Sin foto"}</small>}
    </span>
  );
}
