"use client";

import Image from "next/image";
import { useState } from "react";
import { GarmentPlaceholder } from "./visual";

export function GarmentImage({ src, category, alt, sizes, compact = false, fit = "cover" }: {
  src?: string;
  category: string;
  alt: string;
  sizes: string;
  compact?: boolean;
  fit?: "cover" | "contain";
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!src || failedSrc === src) return <GarmentPlaceholder category={category} compact={compact} unavailable={Boolean(src)} />;
  return <Image src={src} alt={alt} fill unoptimized sizes={sizes} className={fit} onError={() => setFailedSrc(src)} />;
}
