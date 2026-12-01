"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function NavigationExperience({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, setNavigating] = useState(false);
  useEffect(() => {
    const complete = window.setTimeout(() => setNavigating(false), 0);
    return () => window.clearTimeout(complete);
  }, [pathname, searchParams]);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target instanceof Element ? event.target.closest("a") : null;
      if (!target || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const href = target.getAttribute("href");
      if (!href || href.startsWith("#") || target.target || target.hasAttribute("download")) return;
      const url = new URL(href, window.location.href);
      if (url.origin === window.location.origin && url.href !== window.location.href) setNavigating(true);
    };
    const onPopState = () => setNavigating(true);
    window.addEventListener("popstate", onPopState);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener("click", onClick, true);
    };
  }, []);
  const routeKey = `${pathname}?${searchParams}`;
  return <div className={navigating ? "page-experience is-navigating" : "page-experience"}><span className="navigation-progress" aria-hidden="true" /><div className="page-experience-content" key={routeKey}>{children}</div></div>;
}
