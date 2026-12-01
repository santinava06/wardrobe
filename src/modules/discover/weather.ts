import { z } from "zod";

export type Weather = {
  city: string;
  temperature: number;
  apparentTemperature: number;
  precipitation: number;
  weatherCode: number;
  windSpeed: number;
  isDay: boolean;
};

const geocodingSchema = z.object({
  results: z
    .array(
      z.object({
        name: z.string(),
        latitude: z.number(),
        longitude: z.number(),
        country: z.string().optional(),
        admin1: z.string().optional(),
      }),
    )
    .optional(),
});
const forecastSchema = z.object({
  current: z.object({
    temperature_2m: z.number(),
    apparent_temperature: z.number(),
    precipitation: z.number(),
    weather_code: z.number(),
    wind_speed_10m: z.number(),
    is_day: z.number(),
  }),
});

async function json(url: string, revalidate: number) {
  const response = await fetch(url, {
    next: { revalidate },
    signal: AbortSignal.timeout(3_500),
  });
  if (!response.ok) throw new Error("Weather provider unavailable");
  return response.json();
}

export async function getWeather(city: string): Promise<Weather | null> {
  const query = city.trim().slice(0, 120);
  if (query.length < 2) return null;
  try {
    const params = new URLSearchParams({ name: query, count: "1", language: "es" });
    const place = geocodingSchema.parse(
      await json(
        "https://geocoding-api.open-meteo.com/v1/search?" + params,
        60 * 60 * 24 * 30,
      ),
    ).results?.[0];
    if (!place) return null;
    const forecast = forecastSchema.parse(
      await json(
        "https://api.open-meteo.com/v1/forecast?" +
          new URLSearchParams({
            latitude: String(place.latitude),
            longitude: String(place.longitude),
            current: "temperature_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m,is_day",
            timezone: "auto",
          }),
        60 * 10,
      ),
    );
    return {
      city: [place.name, place.admin1, place.country].filter(Boolean).join(", "),
      temperature: forecast.current.temperature_2m,
      apparentTemperature: forecast.current.apparent_temperature,
      precipitation: forecast.current.precipitation,
      weatherCode: forecast.current.weather_code,
      windSpeed: forecast.current.wind_speed_10m,
      isDay: forecast.current.is_day === 1,
    };
  } catch {
    return null;
  }
}

export function weatherDescription(weather: Weather) {
  if (weather.precipitation > 0 || weather.weatherCode >= 51) return "Lluvia";
  if (weather.weatherCode <= 1) return weather.isDay ? "Despejado" : "Despejado de noche";
  if (weather.weatherCode <= 3) return "Nublado";
  return "Variable";
}
