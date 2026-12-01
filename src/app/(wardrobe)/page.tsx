import { GarmentImage } from "@/components/garment-image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ArrowUpRight, Plus, Shuffle } from "lucide-react";
import { ClothingCard } from "@/modules/closet/clothing-card";
import { listClothing } from "@/modules/closet/queries";
import { db } from "@/server/db";
import { requireUser } from "@/server/session";
import { civilLabel } from "@/modules/history/dates";
import { HomeWeather, HomeWeatherFallback } from "@/modules/home/weather-card";

export default async function Home() {
  const user = await requireUser();
  const [recent, count, favorites, outfitCount, featured, recentUses] = await Promise.all([
    listClothing(user.id, {}, false, 4),
    db().clothingItem.count({ where: { userId: user.id } }),
    db().clothingItem.count({ where: { userId: user.id, isFavorite: true } }),
    db().outfit.count({ where: { userId: user.id } }),
    db().outfit.findFirst({ where: { userId: user.id }, orderBy: [{ isFavorite: "desc" }, { updatedAt: "desc" }], include: { items: { orderBy: { position: "asc" }, include: { clothing: { include: { category: { include: { parent: true } }, images: { orderBy: { position: "asc" }, take: 1 } } } } } } }),
    db().outfitHistory.findMany({ where: { userId: user.id }, orderBy: [{ usedAt: "desc" }, { updatedAt: "desc" }], take: 4, include: { outfit: { include: { items: { orderBy: { position: "asc" }, take: 3, include: { clothing: { include: { category: { include: { parent: true } }, images: { orderBy: { position: "asc" }, take: 1 } } } } } } } } }),
  ]);
  const date = new Intl.DateTimeFormat("es-AR", { dateStyle: "full", timeZone: "America/Argentina/Buenos_Aires" }).format(new Date());
  return (
    <div className="studio-home">
      <div className="studio-date">{date}<span> / TU ESTUDIO DE ESTILO</span></div>
      <section className="studio-hero">
        <div className="studio-intro">
          <span className="studio-eyebrow">TU ARMARIO, A TU MANERA</span>
          <h1>Hola, {user.name.split(/\s+/)[0]}.<br /><em>¿Qué te vas a poner hoy?</em></h1>
          <p>Inspiración para cada día, con las prendas que ya son tuyas.</p>
          <div className="studio-actions">
            <Link className="button button--primary" href="/discover">Descubrir mi look <ArrowUpRight size={18} /></Link>
            <Link className="studio-add" href="/closet/new"><Plus size={18} /> Agregar prenda</Link>
          </div>
          <div className="studio-summary"><Link href="/closet">{count} prendas</Link><span>·</span><Link href="/outfits">{outfitCount} outfits</Link><span>·</span><Link href="/favorites">{favorites} favoritos</Link></div>
        </div>
        <div className="studio-feature">
          <div className="studio-feature-top"><span>EN TU COLECCIÓN</span><span>01 / LOOK</span></div>
          {featured ? <>
            <div className="studio-feature-images">{featured.items.slice(0, 3).map(({ clothing }) => <div className="studio-feature-image" key={clothing.id}><GarmentImage src={clothing.images[0] ? `/api/images/${clothing.images[0].id}?size=thumb` : undefined} category={clothing.category.parent?.name ?? clothing.category.name} alt={clothing.name} sizes="200px" /></div>)}</div>
            <div className="studio-feature-bottom"><div><span>{featured.isFavorite ? "TU FAVORITO" : "DESTACADO"}</span><h2>{featured.name}</h2><p>{[featured.style, featured.occasion, featured.season].filter(Boolean).join(" · ")}</p></div><Link href={`/outfits/${featured.id}/edit`} aria-label={`Ver ${featured.name}`} className="studio-round"><ArrowUpRight size={22} /></Link></div>
          </> : <div className="studio-feature-empty"><span>EL PRIMER LOOK</span><h2>Tu próximo favorito empieza acá.</h2><Link href="/outfits/new">Crear outfit <ArrowUpRight size={18} /></Link></div>}
        </div>
      </section>
      {user.city.trim() && <Suspense fallback={<HomeWeatherFallback />}><HomeWeather city={user.city} temperatureUnit={user.temperatureUnit} /></Suspense>}
      <div className="studio-main-grid">
        <section className="studio-closet"><div className="section-heading"><div><span className="studio-eyebrow">TU COLECCIÓN</span><h2>Un vistazo a tu armario</h2></div><Link className="text-link" href="/closet">Ver todo <ArrowRight size={16} /></Link></div>{recent.length ? <div className="clothing-grid">{recent.map((item) => <ClothingCard key={item.id} item={item} />)}</div> : <div className="studio-empty"><p>Tu colección empieza con una primera prenda.</p><Link href="/closet/new">Agregar prenda <ArrowUpRight size={16} /></Link></div>}</section>
        <aside className="studio-side"><Link className="studio-roulette" href="/outfits"><Shuffle size={24} /><span>UN POCO DE INSPIRACIÓN</span><h2>Dejá que la ruleta elija.</h2><span className="studio-side-link">Probar la ruleta <ArrowUpRight size={18} /></span></Link><Link className="studio-calendar" href="/calendar"><span className="studio-eyebrow">TU HISTORIA</span><h2>Cada look tiene su día.</h2><span>Ir al calendario <ArrowRight size={17} /></span></Link></aside>
      </div>
      <section className="studio-history"><div className="section-heading"><div><span className="studio-eyebrow">TU DIARIO</span><h2>Looks que ya viviste</h2></div><Link className="text-link" href="/calendar">Ver historial <ArrowRight size={16} /></Link></div>{recentUses.length ? <div className="recent-outfit-list">{recentUses.map((record) => <article className="panel recent-outfit" key={record.id}><div className="recent-outfit-images">{record.outfit.items.map(({ clothing }) => <div className="recent-outfit-image" key={clothing.id}><GarmentImage compact src={clothing.images[0] ? `/api/images/${clothing.images[0].id}?size=thumb` : undefined} category={clothing.category.parent?.name ?? clothing.category.name} alt="" sizes="70px" /></div>)}</div><div><h3>{record.outfit.name}</h3><time>{civilLabel(record.usedAt)}</time></div></article>)}</div> : <div className="studio-empty"><p>Tus looks usados van a aparecer acá.</p><Link href="/calendar/new">Registrar un outfit <ArrowUpRight size={16} /></Link></div>}</section>
    </div>
  );
}
