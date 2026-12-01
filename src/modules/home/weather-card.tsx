import Link from "next/link";
import { CloudSun, MapPin } from "lucide-react";
import { getWeather, weatherDescription } from "@/modules/discover/weather";

function temperature(value: number, unit: string) {
  return unit === "F"
    ? `${Math.round((value * 9) / 5 + 32)} °F`
    : `${Math.round(value)} °C`;
}

export async function HomeWeather({
  city,
  temperatureUnit,
}: {
  city: string;
  temperatureUnit: string;
}) {
  const weather = await getWeather(city);
  return (
    <section className="home-weather panel">
      <div className="home-weather-icon">
        <CloudSun size={25} />
      </div>
      <div>
        <p>Clima en {weather?.city ?? city}</p>
        {weather ? (
          <h2>
            {temperature(weather.temperature, temperatureUnit)}
            <span>
              Sensación {temperature(weather.apparentTemperature, temperatureUnit)}
            </span>
          </h2>
        ) : (
          <h2>Clima no disponible</h2>
        )}
        <small>
          {weather
            ? `${weatherDescription(weather)}${weather.windSpeed >= 30 ? " · viento fuerte" : ""}`
            : "Las sugerencias usan la temporada hasta que el clima esté disponible."}
        </small>
      </div>
      <Link className="text-link" href="/discover">
        <MapPin size={16} />
        Ver Discover
      </Link>
    </section>
  );
}

export function HomeWeatherFallback() {
  return (
    <section className="home-weather panel" aria-busy="true" aria-label="Cargando clima">
      <div className="home-weather-icon">
        <CloudSun size={25} />
      </div>
      <div className="home-weather-loading">
        <span className="skeleton" />
        <span className="skeleton" />
      </div>
    </section>
  );
}
