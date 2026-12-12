import { openWeather, serviceError } from '@/server/openweather';
import { metWeather } from '@/server/met-weather';
import { parseWeather } from '@/server/parse-weather';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = Number(params.get('lat')), lon = Number(params.get('lon'));
  if (!params.get('lat') || !params.get('lon') || !Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180) return Response.json({ error: 'Choose a valid city.' }, { status: 400 });
  try {
    const query = { lat: String(lat), lon: String(lon), units: 'metric' };
    // The local date can be one day either side of UTC. Include the full planning horizon.
    const now = Date.now();
    const date = (offset: number) => new Date(now + offset * 86400000).toISOString().slice(0, 10);
    const [weather, sun] = await Promise.all([
      Promise.all([
      openWeather('data/2.5/weather', new URLSearchParams(query)),
      openWeather('data/2.5/forecast', new URLSearchParams(query)),
      ]).then(([current, forecast]) => parseWeather(current, forecast)).catch(() => metWeather(lat, lon)),
      fetch(`https://api.sunrise-sunset.org/v2?lat=${lat}&lng=${lon}&date_start=${date(-1)}&date_end=${date(2)}&time_format=unix`, { signal: AbortSignal.timeout(8000) })
        .then(async (response) => { if (!response.ok) throw new Error('Sun service unavailable'); return response.json(); }).catch(() => null),
    ]);
    try {
      applySunTimes(weather, sun, now);
    } catch { weather.sunError = 'Sun times are unavailable. Pull to refresh.'; }
    return Response.json(weather, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return serviceError(error); }
}

type SolarDay = { date: string; sunrise: number | null; sunset: number | null; sun_status?: string };
function applySunTimes(weather: ReturnType<typeof parseWeather>, sun: { tzid: string; days: SolarDay[] } | null, now: number) {
  if (typeof sun?.tzid !== 'string' || !Array.isArray(sun.days)) throw new Error('Missing sun times');
  const formatter = new Intl.DateTimeFormat('sv-SE', { timeZone: sun.tzid, year: 'numeric', month: '2-digit', day: '2-digit' });
  const days = new Map(sun.days.filter(day => day && typeof day.date === 'string'
    && (day.sunrise === null || Number.isFinite(day.sunrise))
    && (day.sunset === null || Number.isFinite(day.sunset))).map(day => [day.date, day]));
  const today = days.get(formatter.format(now));
  if (!today) throw new Error('Missing local day');
  weather.timezone = sun.tzid;
  weather.sun = { sunrise: today.sunrise, sunset: today.sunset };
  for (const point of [weather.current, ...weather.hours]) {
    const day = days.get(formatter.format(point.time * 1000));
    if (!day) continue;
    if (day.sun_status === 'polar_night') point.daylight = false;
    else if (day.sun_status === 'midnight_sun') point.daylight = true;
    else if (day.sunrise !== null && day.sunset !== null && day.sunrise < day.sunset) {
      point.daylight = point.time >= day.sunrise && point.time < day.sunset;
      if ('rain' in point) {
        point.sunrise = day.sunrise;
        point.sunset = day.sunset;
      }
    }
  }
}
