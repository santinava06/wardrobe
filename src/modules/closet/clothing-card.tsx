"use client";

import { ArrowUpRight } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { FavoriteButton } from "./favorite-button";
import type { Clothing } from "./queries";
import { Badge } from "@/components/visual";
import { GarmentImage } from "@/components/garment-image";
import { PrefetchLink } from "@/components/prefetch-link";
import { rememberClosetScroll } from "./scroll-restoration";

export function ClothingCard({ item }: { item: Clothing }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const source = pathname === "/closet"
    ? `${pathname}${search.size ? `?${search}` : ""}`
    : null;
  const href = `/closet/${item.id}${source ? `?from=${encodeURIComponent(source)}` : ""}`;
  const imageSrc = item.images[0] ? `/api/images/${item.images[0].id}` : undefined;
  return (
    <article className="clothing-card">
      <PrefetchLink
        className="card-link"
        href={href}
        imageSrc={imageSrc}
        aria-label={"Ver " + item.name}
        onClick={() => source && rememberClosetScroll(source)}
      >
        <div className="card-image">
            <GarmentImage
              src={item.images[0] ? "/api/images/" + item.images[0].id + "?size=thumb" : undefined}
              alt={item.name}
              sizes="(max-width: 680px) 45vw, 24vw"
              category={item.category.parent?.name ?? item.category.name}
            />
        </div>
        <div className="card-caption">
          <div>
            <h3>{item.name}</h3>
            <p>
              {item.category.name} · {item.primaryColor}
            </p>
          </div>
          <ArrowUpRight size={17} aria-hidden />
        </div>
        <div className="card-badges">
          {item.isFavorite && <Badge tone="accent">Favorita</Badge>}
          <Badge>{item.season}</Badge>
          <Badge tone={item.status === "AVAILABLE" ? "success" : "warning"}>
            {item.status === "AVAILABLE"
              ? "Disponible"
              : item.status === "LAUNDRY"
                ? "En lavado"
                : "No disponible"}
          </Badge>
        </div>
      </PrefetchLink>
      <FavoriteButton
        id={item.id}
        favorite={item.isFavorite}
        name={item.name}
      />
    </article>
  );
}
