import { condition, localTime, type Weather } from './weather';

export type WidgetReading = { city: string; degrees: string; label: string; caption: string };
export const blankReading = { city: 'Outside', degrees: '', label: 'Open Outside', caption: 'Refresh weather' };

export function widgetReadings(city: string, weather: Weather, now: number) {
  const expiry = weather.fetchedAt + 6 * 3600000;
  const entries: { date: Date; props: WidgetReading }[] = [];
  if (now >= expiry) return [{ date: new Date(now), props: blankReading }];
  function add(time: number, point: Weather['current'] | Weather['hours'][number], observed: boolean) {
    entries.push({ date: new Date(time), props: {
      city, degrees: Math.round(point.temperature) + '°', label: condition(point.code),
      caption: (observed ? 'Observed ' : 'Forecast ') + localTime(point.time, weather.timezone),
    } });
  }
  const freshUntil = Math.min(weather.fetchedAt + 1800000, weather.observed ? weather.current.time * 1000 + 3600000 : expiry);
  const fresh = now < freshUntil;
  if (fresh) add(now, weather.current, weather.observed);
  let cursor = fresh ? freshUntil : now;
  const points = weather.hours.slice().sort((a, b) => a.time - b.time);
  for (const point of points) {
    const start = (point.periodStart ?? point.time) * 1000;
    const end = (point.periodEnd ?? point.time + weather.intervalHours * 3600) * 1000;
    if (end <= cursor || start >= expiry || end <= start) continue;
    if (start > cursor) entries.push({ date: new Date(cursor), props: blankReading });
    add(Math.max(cursor, start), point, false);
    cursor = Math.min(end, expiry);
  }
  entries.push({ date: new Date(cursor), props: blankReading });
  return entries;
}
