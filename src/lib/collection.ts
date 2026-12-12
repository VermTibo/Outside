import type { City } from './weather';

export const accessories = ['Dress for the weather', 'Rosy cheeks', 'Walking shoes', 'Explorer hat', 'Cape', 'Striped outfit'] as const;
export type Streak = { last: number; count: number; best: number };
const initial = { last: 0, count: 0, best: 0 };

export function calendarDay(time: number) {
  const local = new Date(time);
  return Date.UTC(local.getFullYear(), local.getMonth(), local.getDate()) / 86400000;
}

export function recordDay(data: Collection, time: number) {
  const day = calendarDay(time);
  const { last, count, best } = data.streak;
  if (day <= last) return data;
  const next = day === last + 1 ? count + 1 : 1;
  return { ...data, streak: { last: day, count: next, best: Math.max(best, next) } };
}

export function activeDays(streak: Streak, time: number) {
  return calendarDay(time) - streak.last <= 1 ? streak.count : 0;
}

export function recordPhoto(data: Collection, time: number) {
  if (data.lastPhoto >= time) return data;
  return { ...recordDay(data, time), photos: data.photos + 1, lastPhoto: time,
    early: data.early || new Date(time).getHours() < 8 };
}

export type Collection = { alerts: boolean; photos: number; lastPhoto: number; early: boolean; snow: boolean; streak: Streak; cities: City[]; hidden: number[] };
export function wears(level: number, unlock: number, hidden: number[]) {
  return level >= unlock && !hidden.includes(unlock);
}
export const empty: Collection = { alerts: false, photos: 0, lastPhoto: 0, early: false, snow: false, cities: [], hidden: [], streak: initial };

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
  const history = value.streak;
  const streak = history && [history.last, history.count, history.best].every(n => Number.isSafeInteger(n) && n >= 0) ? history : initial;
  return { cities, hidden, streak, alerts: value.alerts === true, early: value.early === true, snow: value.snow === true,
    photos: Number.isSafeInteger(value.photos) && value.photos >= 0 ? value.photos : 0,
    lastPhoto: Number.isSafeInteger(value.lastPhoto) && value.lastPhoto >= 0 ? value.lastPhoto : 0 };

}
