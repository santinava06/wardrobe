import Link from "next/link";
import { CalendarDays, Heart, Settings } from "lucide-react";
import { PageTitle } from "@/components/ui";

const links = [
  { href: "/calendar", label: "Calendario", description: "Historial y estadísticas de uso.", icon: CalendarDays },
  { href: "/favorites", label: "Favoritos", description: "Prendas y outfits elegidos.", icon: Heart },
  { href: "/settings", label: "Ajustes", description: "Perfil, preferencias y copias de seguridad.", icon: Settings },
];

export default function MorePage() {
  return <div className="content-standard"><PageTitle title="Más" description="Accesos y ajustes de tu armario." /><div className="more-links">{links.map(({ href, label, description, icon: Icon }) => <Link className="panel more-link" href={href} key={href}><span><Icon size={22} /></span><div><h2>{label}</h2><p className="panel-description">{description}</p></div></Link>)}</div></div>;
}
