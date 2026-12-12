import type { City, Weather } from './weather';
import { validTimeZone } from './timezones';

const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const time = (value: unknown): value is number => finite(value) && value > 0 && value <= 8640000000000;
const nullable = (value: unknown) => value === null || finite(value);

function validWeather(value: unknown): value is Weather {
  if (!record(value) || !['OpenWeatherMap', 'MET Norway'].includes(String(value.source))
    || typeof value.sourceUrl !== 'string' || !value.sourceUrl.startsWith('https://')
    || typeof value.timezone !== 'string' || !validTimeZone(value.timezone)
    || (value.sunError !== undefined && typeof value.sunError !== 'string')
    || typeof value.observed !== 'boolean' || !finite(value.intervalHours) || value.intervalHours <= 0 || value.intervalHours > 24
    || !finite(value.fetchedAt) || value.fetchedAt > Date.now() + 60000 || Date.now() - value.fetchedAt >= 86400000) return false;
  const current = value.current;
  if (!record(current) || !time(current.time) || !finite(current.temperature) || !nullable(current.feels)
    || !finite(current.wind) || current.wind < 0 || !finite(current.code) || typeof current.daylight !== 'boolean') return false;
  if (!Array.isArray(value.hours) || !value.hours.every(hour => record(hour) && time(hour.time) && finite(hour.temperature)
    && finite(hour.wind) && hour.wind >= 0 && finite(hour.code) && typeof hour.daylight === 'boolean'
    && (hour.rain === null || (finite(hour.rain) && hour.rain >= 0 && hour.rain <= 100))
    && (hour.rainAmount === null || (finite(hour.rainAmount) && hour.rainAmount >= 0))
    && (hour.sunrise === undefined || time(hour.sunrise)) && (hour.sunset === undefined || time(hour.sunset))
    && (hour.periodStart === undefined || time(hour.periodStart)) && (hour.periodEnd === undefined || time(hour.periodEnd))
    && (hour.periodStart === undefined || hour.periodEnd === undefined || hour.periodEnd > hour.periodStart))) return false;
  return value.sun === null || (record(value.sun)
    && (value.sun.sunrise === null || time(value.sun.sunrise)) && (value.sun.sunset === null || time(value.sun.sunset)));
}

export function restoreWeatherSnapshot(raw: string | null): { city: City; weather: Weather | null } | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw);
    const city = saved.city;
    if (!city || typeof city.name !== 'string' || typeof city.country !== 'string' || !Number.isFinite(city.latitude) || Math.abs(city.latitude) > 90 || !Number.isFinite(city.longitude) || Math.abs(city.longitude) > 180) return null;
    const weather = saved.weather;
    return { city, weather: validWeather(weather) ? weather : null };
  } catch { return null; }
}
