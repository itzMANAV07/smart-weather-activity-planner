interface Env {
  OPENWEATHER_API_KEY: string;
}

async function readJson(response: Response, source: string) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const reason = typeof body?.message === "string" ? body.message : `${source} request failed (${response.status})`;
    throw new Error(reason);
  }
  return body;
}

export async function onRequest({ request, env }: { request: Request; env: Env }) {
  const location = new URL(request.url).searchParams.get("location")?.trim();
  if (!location) return Response.json({ error: "Enter a city or town to search." }, { status: 400 });
  if (!env.OPENWEATHER_API_KEY) return Response.json({ error: "Weather service is not configured." }, { status: 503 });

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const geoUrl = new URL("https://api.openweathermap.org/geo/1.0/direct");
      geoUrl.search = new URLSearchParams({ q: location, limit: "1", appid: env.OPENWEATHER_API_KEY }).toString();
      const geo = await readJson(await fetch(geoUrl, { signal: controller.signal }), "Location lookup");
      if (!Array.isArray(geo) || geo.length === 0) return Response.json({ error: "Location not found. Try a nearby city." }, { status: 404 });

      const { lat, lon } = geo[0];
      const endpoint = (path: string) => {
        const url = new URL(`https://api.openweathermap.org/data/2.5/${path}`);
        url.search = new URLSearchParams({ lat: String(lat), lon: String(lon), appid: env.OPENWEATHER_API_KEY, units: "metric" }).toString();
        return url;
      };
      const [weatherData, forecastData, aqiData] = await Promise.all([
        fetch(endpoint("weather"), { signal: controller.signal }).then((res) => readJson(res, "Current weather")),
        fetch(endpoint("forecast"), { signal: controller.signal }).then((res) => readJson(res, "Forecast")),
        fetch(endpoint("air_pollution"), { signal: controller.signal }).then((res) => readJson(res, "Air quality")).catch(() => null),
      ]);
      return Response.json({ weatherData, forecastData, aqiData, place: geo[0] });
    } finally {
      clearTimeout(timeout);
    }
  } catch (error) {
    const message = error instanceof Error && error.name === "AbortError"
      ? "Weather lookup timed out. Please try again."
      : error instanceof Error ? error.message : "Unable to load weather right now.";
    return Response.json({ error: message }, { status: 502 });
  }
}
