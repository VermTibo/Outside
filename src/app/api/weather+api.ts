import { openWeather, serviceError } from '@/server/openweather';
import { metWeather } from '@/server/met-weather';
import { parseWeather } from '@/server/parse-weather';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = Number(params.get('lat')), lon = Number(params.get('lon'));
  if (!params.get('lat') || !params.get('lon') || !Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180) return Response.json({ error: 'Choose a valid city.' }, { status: 400 });
  try {
    const query = { lat: String(lat), lon: String(lon), units: 'metric' };
    const [weather, sun] = await Promise.all([
      Promise.all([
      openWeather('data/2.5/weather', new URLSearchParams(query)),
      openWeather('data/2.5/forecast', new URLSearchParams(query)),
      ]).then(([current, forecast]) => parseWeather(current, forecast)).catch(() => metWeather(lat, lon)),
      fetch(`https://api.sunrise-sunset.org/v2?lat=${lat}&lng=${lon}&time_format=unix`, { signal: AbortSignal.timeout(8000) })
        .then(async (response) => { if (!response.ok) throw new Error('Sun service unavailable'); return response.json(); }).catch(() => null),
    ]);
    if (sun && typeof sun.tzid === 'string' && (sun.sunrise === null || Number.isFinite(sun.sunrise)) && (sun.sunset === null || Number.isFinite(sun.sunset))) {
      try {
        new Intl.DateTimeFormat('en', { timeZone: sun.tzid });
        weather.timezone = sun.tzid;
        weather.sun = { sunrise: sun.sunrise, sunset: sun.sunset };
        if (weather.source === 'MET Norway' && Number.isFinite(sun.sunrise) && Number.isFinite(sun.sunset)) {
          const day = new Intl.DateTimeFormat('en-CA', { timeZone: sun.tzid });
          for (const hour of weather.hours) {
            if (day.format(new Date(hour.time * 1000)) === sun.date) hour.daylight = hour.time >= sun.sunrise && hour.time < sun.sunset;
          }
          weather.current.daylight = weather.current.time >= sun.sunrise && weather.current.time < sun.sunset;
        }
      } catch { weather.sunError = 'Sun times are unavailable. Pull to refresh.'; }
    } else weather.sunError = 'Sun times are unavailable. Pull to refresh.';
    return Response.json(weather, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return serviceError(error); }
}
