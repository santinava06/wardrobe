"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const key = (path: string) => `wardrobe:scroll:${path}`;

export function rememberClosetScroll(path: string) {
  sessionStorage.setItem(key(path), String(window.scrollY));
}

export function ClosetScrollRestoration() {
  const pathname = usePathname();
  const search = useSearchParams();
  useEffect(() => {
    const path = search.size ? `${pathname}?${search}` : pathname;
    const saved = sessionStorage.getItem(key(path));
    if (!saved) return;
    const frame = requestAnimationFrame(() => window.scrollTo({ top: Number(saved), behavior: "auto" }));
    return () => cancelAnimationFrame(frame);
  }, [pathname, search]);
  return null;
}
