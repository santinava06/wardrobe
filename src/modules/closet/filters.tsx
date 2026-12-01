import Link from "next/link";
import { Search } from "lucide-react";
import type { ClosetCategory, Filters as FilterValues } from "./queries";
import { colors, seasons } from "./validation";
import { Badge } from "@/components/visual";

export function Filters({
  current,
  categories,
  styles,
}: {
  current: FilterValues;
  categories: ClosetCategory[];
  styles: string[];
}) {
  const selected = (name: string) =>
    typeof current[name] === "string" ? current[name] : undefined;
  const active = Object.entries(current).filter(
    ([key, value]) => key !== "sort" && typeof value === "string" && Boolean(value),
  ) as [string, string][];
  const label = (key: string, value: string) => {
    if (key === "q") return `Búsqueda: ${value}`;
    if (key === "category") return categories.find((category) => category.id === value)?.name ?? "Categoría";
    return value;
  };
  const clearOne = (key: string) => {
    const params = new URLSearchParams();
    for (const [name, value] of Object.entries(current))
      if (name !== key && typeof value === "string" && value) params.set(name, value);
    return `/closet?${params}`;
  };
  return (
    <form className="filter-bar" action="/closet">
      <label className="search-field">
        <Search size={18} aria-hidden />
        <span className="visually-hidden">Buscar prendas</span>
        <input
          type="search"
          name="q"
          placeholder="Buscar prendas"
          defaultValue={selected("q")}
          maxLength={120}
        />
      </label>
      <label>
        <select
          aria-label="Categoría"
          name="category"
          defaultValue={selected("category")}
        >
          <option value="">Categorías</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.parent ? category.parent.name + " / " : ""}
              {category.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        <select
          aria-label="Color"
          name="color"
          defaultValue={selected("color")}
        >
          <option value="">Colores</option>
          {colors.map((color) => (
            <option key={color}>{color}</option>
          ))}
        </select>
      </label>
      <label>
        <select
          aria-label="Temporada"
          name="season"
          defaultValue={selected("season")}
        >
          <option value="">Temporadas</option>
          {seasons.map((season) => (
            <option key={season}>{season}</option>
          ))}
        </select>
      </label>
      <label>
        <select
          aria-label="Estilo"
          name="style"
          defaultValue={selected("style")}
        >
          <option value="">Estilos</option>
          {styles.map((style) => (
            <option key={style}>{style}</option>
          ))}
        </select>
      </label>
      <label>
        <select aria-label="Orden" name="sort" defaultValue={selected("sort")}>
          <option value="">Más recientes</option>
          <option value="oldest">Más antiguas</option>
          <option value="name">Por nombre</option>
        </select>
      </label>
      <button className="button button--outline">Filtrar</button>
      {Object.values(current).some(Boolean) && (
        <Link className="text-link" href="/closet">
          Limpiar
        </Link>
      )}
      {active.length > 0 && (
        <div className="active-filters" aria-label="Filtros activos">
          {active.map(([key, value]) => (
            <Link href={clearOne(key)} key={key} aria-label={`Quitar filtro ${label(key, value)}`}>
              <Badge tone="accent">{label(key, value)} ×</Badge>
            </Link>
          ))}
        </div>
      )}
    </form>
  );
}
