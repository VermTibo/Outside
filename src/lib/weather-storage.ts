import type { City, Weather } from './weather';

export function restoreWeatherSnapshot(raw: string | null): { city: City; weather: Weather | null } | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw);
    const city = saved.city;
    if (!city || typeof city.name !== 'string' || typeof city.country !== 'string' || !Number.isFinite(city.latitude) || Math.abs(city.latitude) > 90 || !Number.isFinite(city.longitude) || Math.abs(city.longitude) > 180) return null;
    const weather = saved.weather;
    const valid = weather && ['OpenWeatherMap', 'MET Norway'].includes(weather.source) && typeof weather.timezone === 'string' && Number.isFinite(weather.fetchedAt) && weather.fetchedAt <= Date.now() + 60000 && Date.now() - weather.fetchedAt < 86400000 && Number.isFinite(weather.current?.temperature) && Number.isFinite(weather.current?.time) && Array.isArray(weather.hours) && weather.hours.every((hour: Record<string, unknown>) => Number.isFinite(hour.time) && Number.isFinite(hour.temperature));
    if (valid) {
      if (weather.timezone.startsWith('UTC:')) {
        if (!Number.isFinite(Number(weather.timezone.slice(4)))) return { city, weather: null };
      } else {
        try { new Intl.DateTimeFormat('en', { timeZone: weather.timezone }); } catch { return { city, weather: null }; }
      }
    }
    return { city, weather: valid ? weather : null };
  } catch { return null; }
}
