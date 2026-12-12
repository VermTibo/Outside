import type { City } from './weather';

export const accessories = ['Dress for the weather', 'Rosy cheeks', 'Walking shoes', 'Explorer hat', 'Cape', 'Striped outfit'] as const;
export type Collection = { cities: City[]; hidden: number[] };
export function wears(level: number, unlock: number, hidden: number[]) {
  return level >= unlock && !hidden.includes(unlock);
}
export const empty: Collection = { cities: [], hidden: [] };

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
  const hidden = Array.isArray(value.hidden) ? value.hidden.filter((n: number) => Number.isInteger(n) && n >= 0 && n <= 6) : [];
  return { cities, hidden };
}
