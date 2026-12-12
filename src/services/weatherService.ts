const WEATHER_API = "/api/weather";

export interface WeatherData {
  temperature: number;
  feelsLike: number;
  condition: string;
  humidity: number;
  windSpeed: number;
  visibility: number;
  pressure: number;
  rainChance: number;
  aqi: number;
  aqiCategory: string;
  uvIndex: number;
  uvCategory: string;
  sunrise: string;
  sunset: string;
}

export interface DailyForecast {
  date: string;
  day: string;
  tempHigh: number;
  tempLow: number;
  condition: string;
  rainChance: number;
  needsUmbrella: boolean;
}

export interface HourlyForecast {
  time: string;
  temp: number;
  condition: string;
  rainChance: number;
}

export interface WeatherAlert {
  type: string;
  severity: "warning" | "severe" | "extreme";
  title: string;
  description: string;
}

export interface BestTimeSlot {
  time: string;
  aqi: number;
  aqiCategory: string;
  recommendation: string;
}

interface ForecastItem {
  dt: number;
  main: { temp: number; temp_max: number; temp_min: number };
  weather?: Array<{ main?: string; description?: string }>;
  pop?: number;
}

interface CurrentWeatherPayload {
  main: { temp: number; feels_like: number; humidity: number; pressure: number };
  weather?: Array<{ main?: string; description?: string }>;
  wind: { speed: number };
  visibility?: number;
  clouds?: { all?: number };
  sys?: { sunrise?: number; sunset?: number };
  timezone?: number;
}

function getCondition(main: string, desc: string): string {
  const m = main.toLowerCase();
  const d = desc.toLowerCase();
  if (m.includes("rain")) return d.includes("light") ? "Light Rain" : d.includes("heavy") ? "Heavy Rain" : "Rain";
  if (m.includes("snow")) return "Snow";
  if (m.includes("thunder")) return "Thunderstorm";
  if (m.includes("cloud")) return d.includes("few") || d.includes("scattered") ? "Partly Cloudy" : "Cloudy";
  if (m.includes("clear")) return "Sunny";
  if (m.includes("mist") || m.includes("fog") || m.includes("haze")) return "Foggy";
  return "Partly Cloudy";
}

function atLocationTime(timestamp: number, offsetSeconds: number): Date {
  return new Date((timestamp + offsetSeconds) * 1000);
}

function formatLocationTime(timestamp: number, offsetSeconds: number): string {
  return atLocationTime(timestamp, offsetSeconds).toLocaleTimeString("en-US", {
    timeZone: "UTC", hour: "numeric", minute: "2-digit", hour12: true,
  });
}

function aqiToUS(index: number): { aqi: number; category: string } {
  const map: Record<number, { aqi: number; category: string }> = {
    1: { aqi: 25, category: "Good" },
    2: { aqi: 75, category: "Moderate" },
    3: { aqi: 125, category: "Unhealthy for Sensitive Groups" },
    4: { aqi: 175, category: "Unhealthy" },
    5: { aqi: 250, category: "Very Unhealthy" },
  };
  return map[index] || { aqi: 50, category: "Moderate" };
}

export async function fetchWeatherData(location: string): Promise<{
  weather: WeatherData;
  forecasts: DailyForecast[];
  hourlyForecasts: HourlyForecast[];
  alerts: WeatherAlert[];
  bestTimeSlots: BestTimeSlot[];
}> {
  const response = await fetch(`${WEATHER_API}?location=${encodeURIComponent(location)}`);
  const payload = await response.json();
  if (!response.ok) throw new Error(payload.error || "Could not load weather. Please try again.");

  const { weatherData, forecastData, aqiData } = payload as {
    weatherData: CurrentWeatherPayload;
    forecastData: { list?: ForecastItem[] };
    aqiData: { list?: Array<{ main?: { aqi?: number } }> } | null;
  };
  const timezoneOffset = weatherData.timezone ?? 0;

  // Current weather
  const temperature = Math.round(weatherData.main.temp);
  const feelsLike = Math.round(weatherData.main.feels_like);
  const condition = getCondition(weatherData.weather?.[0]?.main || "", weatherData.weather?.[0]?.description || "");
  const humidity = weatherData.main.humidity;
  const windSpeed = Math.round(weatherData.wind.speed * 3.6);
  const visibility = Math.round((weatherData.visibility || 10000) / 1000);
  const pressure = weatherData.main.pressure;
  const clouds = weatherData.clouds?.all || 0;
  const hasRain = condition.toLowerCase().includes("rain");
  const rainChance = Math.round(hasRain ? Math.min(90, 50 + clouds / 2) : Math.min(30, clouds / 3));

  const sunrise = weatherData.sys?.sunrise
    ? formatLocationTime(weatherData.sys.sunrise, timezoneOffset)
    : "6:00 AM";
  const sunset = weatherData.sys?.sunset
    ? formatLocationTime(weatherData.sys.sunset, timezoneOffset)
    : "6:00 PM";

  const aqiIndex = aqiData?.list?.[0]?.main?.aqi;
  const { aqi, category: aqiCategory } = aqiIndex ? aqiToUS(aqiIndex) : { aqi: 0, category: "Unavailable" };
  // OpenWeather current weather does not include UV; mark it unavailable instead of inventing a value.
  const uvIndex = 0;
  const uvCategory = "Unavailable";

  const weather: WeatherData = {
    temperature, feelsLike, condition, humidity, windSpeed, visibility, pressure,
    rainChance, aqi, aqiCategory, uvIndex, uvCategory, sunrise, sunset,
  };

  // 5-day forecast
  const dailyMap = new Map<string, ForecastItem & { hour: number }>();
  for (const item of forecastData.list ?? []) {
    const date = atLocationTime(item.dt, timezoneOffset);
    const key = `${date.getUTCFullYear()}-${date.getUTCMonth()}-${date.getUTCDate()}`;
    const hour = date.getUTCHours();
    const currentDay = dailyMap.get(key);
    if (!currentDay) {
      dailyMap.set(key, { ...item, hour });
    } else {
      currentDay.main.temp_max = Math.max(currentDay.main.temp_max, item.main.temp_max);
      currentDay.main.temp_min = Math.min(currentDay.main.temp_min, item.main.temp_min);
      if (Math.abs(hour - 12) < Math.abs(currentDay.hour - 12)) {
        currentDay.dt = item.dt;
        currentDay.hour = hour;
        currentDay.weather = item.weather;
        currentDay.pop = item.pop;
      }
    }
  }

  const forecasts: DailyForecast[] = Array.from(dailyMap.values()).slice(0, 5).map((item) => {
    const date = atLocationTime(item.dt, timezoneOffset);
    const cond = getCondition(item.weather?.[0]?.main || "", item.weather?.[0]?.description || "");
    const rc = Math.round((item.pop || 0) * 100);
    return {
      date: date.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" }),
      day: date.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short" }),
      tempHigh: Math.round(item.main.temp_max),
      tempLow: Math.round(item.main.temp_min),
      condition: cond,
      rainChance: rc,
      needsUmbrella: rc > 30 || cond.toLowerCase().includes("rain"),
    };
  });

  // Hourly forecast
  const hourlyForecasts: HourlyForecast[] = (forecastData.list ?? []).slice(0, 8).map((item) => {
    const date = atLocationTime(item.dt, timezoneOffset);
    const cond = getCondition(item.weather?.[0]?.main || "", item.weather?.[0]?.description || "");
    return {
      time: date.toLocaleTimeString("en-US", { timeZone: "UTC", hour: "numeric", hour12: true }),
      temp: Math.round(item.main.temp),
      condition: cond,
      rainChance: Math.round((item.pop || 0) * 100),
    };
  });

  // Alerts
  const alerts: WeatherAlert[] = [];
  if (weather.rainChance > 70) alerts.push({ type: "rain", severity: "warning", title: "Heavy Rain Expected", description: `High chance of rain (${weather.rainChance}%). Bring an umbrella.` });
  if (weather.windSpeed > 25) alerts.push({ type: "wind", severity: weather.windSpeed > 35 ? "severe" : "warning", title: "Strong Winds", description: `Wind speeds of ${weather.windSpeed} km/h expected.` });
  if (weather.temperature > 30) alerts.push({ type: "temperature", severity: "warning", title: "Warm Weather", description: `Temperature reaching ${weather.temperature}°C. Stay hydrated.` });
  if (weather.temperature < 5) alerts.push({ type: "temperature", severity: "warning", title: "Cold Conditions", description: `Temperature at ${weather.temperature}°C. Dress warmly.` });

  // Best time slots
  const timeWindows = [
    { time: "Early Morning (6–8 AM)", factor: 0.7 },
    { time: "Morning (8–10 AM)", factor: 0.8 },
    { time: "Midday (10 AM–1 PM)", factor: 1.1 },
    { time: "Afternoon (1–4 PM)", factor: 1.2 },
    { time: "Evening (4–7 PM)", factor: 0.9 },
    { time: "Night (7–9 PM)", factor: 0.75 },
  ];
  const bestTimeSlots: BestTimeSlot[] = aqiIndex ? timeWindows.map(w => {
    const est = Math.round(aqi * w.factor);
    const cat = est <= 50 ? "Good" : est <= 100 ? "Moderate" : est <= 150 ? "Unhealthy for Sensitive Groups" : "Unhealthy";
    const rec = est <= 50 ? "Excellent – great for all outdoor activities." : est <= 100 ? "Acceptable – suitable for most people." : est <= 150 ? "Sensitive groups should limit outdoor exertion." : "Avoid outdoor activities if possible.";
    return { time: w.time, aqi: est, aqiCategory: cat, recommendation: rec };
  }).sort((a, b) => a.aqi - b.aqi) : [];

  return { weather, forecasts, hourlyForecasts, alerts, bestTimeSlots };
}
