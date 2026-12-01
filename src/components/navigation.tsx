"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Heart,
  House,
  Settings,
  Shirt,
  UserRound,
  Layers,
  CalendarDays,
  Compass,
  Menu,
} from "lucide-react";
import { Brand } from "./brand";
import { PrefetchLink } from "./prefetch-link";

const entries = [
  { href: "/", label: "Inicio", icon: House },
  { href: "/closet", label: "Mi armario", mobile: "Armario", icon: Shirt },
  { href: "/outfits", label: "Outfits", icon: Layers },
  { href: "/calendar", label: "Calendario", icon: CalendarDays },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/favorites", label: "Favoritos", icon: Heart },
  {
    href: "/settings",
    label: "Ajustes",
    mobile: "Perfil",
    icon: Settings,
    mobileIcon: UserRound,
  },
];
const mobileEntries = [
  entries[0],
  entries[1],
  entries[2],
  entries[4],
  { href: "/more", label: "Más", icon: Menu },
];

export function Navigation({
  name,
  email,
  avatar,
}: {
  name: string;
  email: string;
  avatar: boolean;
}) {
  const pathname = usePathname();
  function links(mobile = false) {
    return (mobile ? mobileEntries : entries).map(
      ({ href, label, mobile: mobileLabel, icon, mobileIcon }) => {
        const active =
          mobile && href === "/more"
            ? ["/more", "/calendar", "/favorites", "/settings"].some(
                (path) => pathname === path || pathname.startsWith(path + "/"),
              )
            : href === "/"
              ? pathname === href
              : pathname === href || pathname.startsWith(href + "/");
        const Icon = mobile && mobileIcon ? mobileIcon : icon;
        return (
          <PrefetchLink
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={active ? "active" : ""}
          >
            <Icon size={19} strokeWidth={1.7} aria-hidden />
            {mobile ? (mobileLabel ?? label) : label}
          </PrefetchLink>
        );
      },
    );
  }
  return (
    <>
      <header className="sidebar studio-navigation">
        <Link className="brand-link" href="/">
          <Brand />
        </Link>
        <nav aria-label="Navegación principal">{links()}</nav>
        <Link href="/settings" className="account-link">
          {avatar ? (
            <Image
              src="/api/profile/avatar"
              alt=""
              width={36}
              height={36}
              unoptimized
              className="nav-avatar"
            />
          ) : (
            <span className="avatar">
              {name.trim().slice(0, 1).toUpperCase()}
            </span>
          )}
          <span>
            <strong>{name}</strong>
            <small>{email}</small>
          </span>
        </Link>
      </header>
      <header className="mobile-header">
        <Link href="/">
          <Brand />
        </Link>
      </header>
      <nav className="bottom-nav" aria-label="Navegación móvil">
        {links(true)}
      </nav>
    </>
  );
}
