interface Env {
  GEMINI_API_KEY?: string;
}

const fallback = (weather: { condition: string; temperature: number }) => [
  { title: "Take a neighborhood walk", description: `Enjoy the ${weather.condition.toLowerCase()} weather at ${weather.temperature}°C. Choose a comfortable route and pace.`, category: "Outdoor" },
  { title: "Find a local café", description: "Take a relaxed break at a nearby café and explore somewhere new.", category: "Food & Dining" },
  { title: "Explore a museum", description: "Spend an hour with local art, history, or an exhibit you have not seen before.", category: "Cultural" },
];

export async function onRequestPost({ request, env }: { request: Request; env: Env }) {
  try {
    const { location, weather } = await request.json() as { location?: string; weather?: { temperature: number; condition: string; humidity: number; windSpeed: number; rainChance: number; aqi: number; uvIndex: number } };
    if (!location?.trim() || !weather || !Number.isFinite(weather.temperature)) {
      return Response.json({ error: "Location and current weather are required." }, { status: 400 });
    }
    if (!env.GEMINI_API_KEY) return Response.json({ activities: fallback(weather), source: "fallback" });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: "You recommend practical weather-aware activities. Return only valid JSON: an array of 4 objects with title, description (one concise sentence), and category (Outdoor, Indoor, Sports, Cultural, Food & Dining, or Entertainment)." }] },
          contents: [{ role: "user", parts: [{ text: `Suggest activities for ${location}. Weather: ${weather.temperature}°C, ${weather.condition}, humidity ${weather.humidity}%, wind ${weather.windSpeed} km/h, rain chance ${weather.rainChance}%, AQI ${weather.aqi}, UV ${weather.uvIndex}. Keep outdoor advice safe for these conditions.` }] }],
          generationConfig: { temperature: 0.7, responseMimeType: "application/json" },
        }),
      });
      if (!response.ok) {
        console.warn("Gemini API returned HTTP", response.status);
        return Response.json({ activities: fallback(weather), source: "fallback" });
      }
      const data = await response.json() as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
      const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
      const activities = text ? JSON.parse(text) : null;
      if (!Array.isArray(activities) || activities.length === 0) throw new Error("Invalid recommendations");
      const safeActivities = activities.slice(0, 6).filter((item) =>
        typeof item?.title === "string" && typeof item?.description === "string" && typeof item?.category === "string"
      );
      return Response.json({ activities: safeActivities.length ? safeActivities : fallback(weather), source: "gemini" });
    } finally {
      clearTimeout(timeout);
    }
  } catch {
    return Response.json({ error: "Unable to prepare recommendations." }, { status: 502 });
  }
}

export async function onRequest({ request }: { request: Request }) {
  if (request.method !== "OPTIONS") return new Response("Method not allowed", { status: 405, headers: { Allow: "POST, OPTIONS" } });
  return new Response(null, { status: 204, headers: { Allow: "POST, OPTIONS" } });
}
