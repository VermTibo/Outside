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
  const fresh = now - weather.fetchedAt <= 1800000 && (!weather.observed || now - weather.current.time * 1000 <= 3600000);
  if (fresh) add(now, weather.current, weather.observed);
  const transition = fresh ? Math.min(expiry, weather.fetchedAt + 1800000) : now;
  const points = weather.hours.slice().sort((a, b) => a.time - b.time);
  let covered = false;
  for (const point of points) {
    const start = (point.periodStart ?? point.time) * 1000;
    const end = (point.periodEnd ?? point.time + weather.intervalHours * 3600) * 1000;
    if (end <= transition || start >= expiry) continue;
    if (!covered && start > transition) entries.push({ date: new Date(transition), props: blankReading });
    add(Math.max(transition, start), point, false);
    covered = true;
  }
  if (!covered && transition < expiry) entries.push({ date: new Date(transition), props: blankReading });
  entries.push({ date: new Date(expiry), props: blankReading });
  return entries;
}
