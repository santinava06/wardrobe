"use client";

import Link, { type LinkProps } from "next/link";
import { useRouter } from "next/navigation";
import type { AnchorHTMLAttributes, ReactNode } from "react";

export function PrefetchLink({ href, imageSrc, children, onMouseEnter, onFocus, onTouchStart, ...props }: LinkProps & AnchorHTMLAttributes<HTMLAnchorElement> & { imageSrc?: string; children: ReactNode }) {
  const router = useRouter();
  const prefetch = () => {
    router.prefetch(typeof href === "string" ? href : "/");
    if (imageSrc) { const image = new Image(); image.src = imageSrc; }
  };
  return <Link href={href} {...props} onMouseEnter={(event) => { prefetch(); onMouseEnter?.(event); }} onFocus={(event) => { prefetch(); onFocus?.(event); }} onTouchStart={(event) => { prefetch(); onTouchStart?.(event); }}>{children}</Link>;
}
