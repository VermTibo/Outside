import type { City } from './weather';

export type Collection = { cities: City[] };
export const empty: Collection = { cities: [] };

export function cityKey(city: City) {
  return [city.latitude.toFixed(3), city.longitude.toFixed(3)].join(',');
}

export function restoreCollection(raw: string | null): Collection {
  if (!raw) return empty;
  const value = JSON.parse(raw);
  if (!Array.isArray(value?.cities)) throw Error('Invalid collection');
  const cities = value.cities.filter((city: City) => city && typeof city.name === 'string' &&
    typeof city.country === 'string' && (!city.region || typeof city.region === 'string') &&
    Number.isFinite(city.latitude) && Math.abs(city.latitude) <= 90 && Number.isFinite(city.longitude) && Math.abs(city.longitude) <= 180);
  return { cities };
}
