"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  CloudRain,
  Compass,
  MapPin,
  RefreshCw,
  ThermometerSun,
} from "lucide-react";
import type { RecommendationClothing } from "@/modules/closet/queries";
import { recommendations } from "./recommendations";
import { weatherDescription, type Weather } from "./weather";
import { saveSuggestedOutfit } from "@/modules/outfits/actions";
import { Badge } from "@/components/visual";
import { GarmentImage } from "@/components/garment-image";

function displayTemperature(value: number, unit: string) {
  return unit === "F"
    ? `${Math.round((value * 9) / 5 + 32)} °F`
    : `${Math.round(value)} °C`;
}

export function DiscoverPanel({
  clothing,
  weather,
  cityConfigured,
  temperatureUnit,
  stylePreferences,
}: {
  clothing: RecommendationClothing[];
  weather: Weather | null;
  cityConfigured: boolean;
  temperatureUnit: string;
  stylePreferences: string[];
}) {
  const allStyles = useMemo(
    () =>
      Array.from(
        new Set([...stylePreferences, ...clothing.map((item) => item.style)]),
      )
        .filter(Boolean)
        .sort(),
    [clothing, stylePreferences],
  );
  const [style, setStyle] = useState(stylePreferences[0] ?? "");
  const [occasion, setOccasion] = useState("");
  const [excluded, setExcluded] = useState<string[]>([]);
  const [currentWeather, setCurrentWeather] = useState(weather);
  const [weatherLoading, setWeatherLoading] = useState(cityConfigured);
  useEffect(() => {
    if (!cityConfigured) return;
    let active = true;
    fetch("/api/weather", { cache: "no-store" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (active && data) setCurrentWeather(data.weather ?? null);
      })
      .catch(() => undefined)
      .finally(() => {
        if (active) setWeatherLoading(false);
      });
    return () => {
      active = false;
    };
  }, [cityConfigured]);
  const results = useMemo(
    () =>
      recommendations(clothing, {
        weather: currentWeather,
        occasion,
        styles: style ? [style] : stylePreferences,
        excluded,
      }),
    [clothing, currentWeather, excluded, occasion, style, stylePreferences],
  );
  const toggle = (id: string) =>
    setExcluded((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  return (
    <div className="discover-layout content-dashboard">
      <section className="panel discover-weather">
        <div className="discover-weather-title">
          <ThermometerSun size={22} />
          <h2>Clima actual</h2>
        </div>
        {currentWeather ? (
          <div className="weather-reading">
            <strong>
              {displayTemperature(currentWeather.temperature, temperatureUnit)}
            </strong>
            <span>
              Sensación{" "}
              {displayTemperature(
                currentWeather.apparentTemperature,
                temperatureUnit,
              )}
            </span>
            <p>
              <MapPin size={15} /> {currentWeather.city} ·{" "}
              {weatherDescription(currentWeather)}
              {currentWeather.windSpeed >= 30 ? " · viento fuerte" : ""}
            </p>
          </div>
        ) : weatherLoading ? (
          <div className="discover-weather-loading" role="status" aria-label="Actualizando el clima"><span className="skeleton" /><span className="skeleton" /><p>Usamos la temporada mientras se actualiza el clima.</p></div>
        ) : cityConfigured ? (
          <p>
            No pudimos actualizar el clima ahora. Las sugerencias usan la
            temporada local y tus prendas disponibles.
          </p>
        ) : (
          <p>
            Agregá tu ciudad para considerar el clima real en cada
            recomendación.
          </p>
        )}
        <Link className="text-link" href="/settings">
          {cityConfigured ? "Editar ciudad" : "Configurar ciudad"}
        </Link>
      </section>
      <section className="panel discover-controls">
        <div className="section-heading">
          <div>
            <h2>Prepará tu plan</h2>
            <p>Ajustá la intención y excluí lo que no quieras usar hoy.</p>
          </div>
          <Compass size={24} />
        </div>
        <div className="field-pair">
          <label>
            Ocasión
            <input
              value={occasion}
              onChange={(event) => setOccasion(event.target.value)}
              placeholder="Ej. Trabajo, salida"
              maxLength={100}
            />
          </label>
          <label>
            Estilo
            <select
              value={style}
              onChange={(event) => setStyle(event.target.value)}
            >
              <option value="">Mis preferencias</option>
              {allStyles.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <section className="discover-results">
        <div className="section-heading">
          <div>
            <h2>Para usar hoy</h2>
            <p>
              {results.length
                ? "Cada combinación usa sólo prendas disponibles."
                : "Necesitás al menos una prenda superior, una inferior y calzado compatibles."}
            </p>
          </div>
          <button
            className="button button--outline"
            onClick={() => setExcluded([])}
            disabled={!excluded.length}
          >
            <RefreshCw size={16} /> Restablecer
          </button>
        </div>
        {results.map((result, index) => {
          const outfitStyle = style || stylePreferences[0] || "Casual";
          return (
            <article
              className="panel recommendation"
              key={result.items.map((item) => item.id).join("-")}
            >
              <div className="section-heading">
                <div>
                  <span className="recommendation-label">
                    SUGERENCIA {index + 1}
                  </span>
                  <p>{result.reason}</p>
                </div>
                <form action={saveSuggestedOutfit}>
                  <input
                    type="hidden"
                    name="name"
                    value={`Sugerencia ${index + 1}`}
                  />
                  <input type="hidden" name="season" value={result.season} />
                  <input type="hidden" name="occasion" value={occasion} />
                  <input type="hidden" name="style" value={outfitStyle} />
                  {result.items.map((item) => (
                    <input
                      key={item.id}
                      type="hidden"
                      name="items"
                      value={item.id}
                    />
                  ))}
                  <button className="button button--primary">
                    Guardar como outfit
                  </button>
                </form>
              </div>
              <div className="recommendation-items">
                {result.items.map((item) => (
                  <div className="recommendation-item" key={item.id}>
                    <div className="recommendation-image">
                      <GarmentImage src={item.images[0] ? `/api/images/${item.images[0].id}?size=thumb` : undefined} alt="" sizes="140px" fit="contain" category={item.category.parent?.name ?? item.category.name} />
                    </div>
                    <strong>{item.name}</strong>
                    <Badge>
                      {item.category.parent?.name ?? item.category.name}
                    </Badge>
                    <label className="exclude-choice">
                      <input
                        type="checkbox"
                        checked={excluded.includes(item.id)}
                        onChange={() => toggle(item.id)}
                      />{" "}
                      Excluir
                    </label>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
        {!results.length && (
          <div className="empty">
            <CloudRain size={24} />
            <h3>No encontramos una combinación completa</h3>
            <p>
              Sumá prendas disponibles de arriba, abajo y calzado para esta
              temporada, o cambiá los filtros.
            </p>
            <Link className="button button--outline" href="/closet/new">
              Agregar prenda
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
