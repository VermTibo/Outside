export type City = { id: number | string; name: string; country: string; region?: string; latitude: number; longitude: number };
export type Hour = { time: number; periodStart?: number; periodEnd?: number; sunrise?: number; sunset?: number; temperature: number; rain: number | null; rainAmount: number | null; wind: number; code: number; daylight: boolean };
export type Weather = {
  source: 'OpenWeatherMap' | 'MET Norway';
  sourceUrl: string;
  intervalHours: number;
  observed: boolean;
  timezone: string;
  current: { time: number; temperature: number; feels: number | null; wind: number; code: number; daylight: boolean };
  hours: Hour[];
  sun: { sunrise: number | null; sunset: number | null } | null;
  sunError?: string;
  fetchedAt: number;
};
export const BRUSSELS: City = { id: 2800866, name: 'Brussels', country: 'Belgium', latitude: 50.8504, longitude: 4.3488 };

export async function requestJSON(url: string, signal: AbortSignal, init?: RequestInit) {
  const response = await fetch(url, { ...init, signal });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Service unavailable. Please retry.');
  return data;
}
export async function searchCities(query: string, signal: AbortSignal): Promise<City[]> {
  return requestJSON(`/api/cities?q=${encodeURIComponent(query.trim())}`, signal);
}
export async function fetchWeather(city: City, signal: AbortSignal): Promise<Weather> {
  return requestJSON(`/api/weather?lat=${city.latitude}&lon=${city.longitude}`, signal);
}
export function upcomingHours(weather: Weather, now = Date.now()): Hour[] {
  return weather.hours.filter((hour) => {
    const start = hour.periodStart ?? hour.time;
    const end = hour.periodEnd ?? hour.time + weather.intervalHours * 3600;
    return end * 1000 > now && start * 1000 < now + 12 * 3600000;
  }).sort((left, right) => left.time - right.time);
}
export function findBreak(hours: Hour[]): Hour | undefined {
  return hours.find((hour) => hour.daylight && (hour.rain !== null ? hour.rain <= 25 : hour.rainAmount !== null && hour.rainAmount <= 0.1) && hour.wind < 25 && hour.temperature >= -10 && hour.temperature <= 30 && hour.code >= 800 && hour.code <= 804);
}
export function localTime(time: number, timezone: string): string {
  if (timezone.startsWith('UTC:')) {
    return new Date((time + Number(timezone.slice(4))) * 1000).toISOString().slice(11, 16);
  }
  return new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(time * 1000));
}
export function timezoneLabel(timezone: string): string {
  if (!timezone.startsWith('UTC:')) return timezone.replaceAll('_', ' ');
  const minutes = Number(timezone.slice(4)) / 60;
  return `UTC${minutes >= 0 ? '+' : '−'}${String(Math.floor(Math.abs(minutes) / 60)).padStart(2, '0')}:${String(Math.abs(minutes) % 60).padStart(2, '0')}`;
}
export function condition(code: number): string {
  if (code === 800) return 'Clear sky';
  if (code === 801 || code === 802) return 'Some clouds';
  if (code === 803 || code === 804) return 'Overcast';
  if (code >= 700) return 'Mist or haze';
  if (code >= 600) return 'Snow';
  if (code >= 500) return 'Rain';
  if (code >= 300) return 'Drizzle';
  if (code >= 200) return 'Thunderstorms';
  return 'Unknown conditions';
}

export function rainReading(hour: Hour): string {
  if (hour.rain !== null) return probabilityLabel(hour.rain);
  if (hour.rainAmount !== null) return amountLabel(hour.rainAmount);
  return '—';
}
export function rainDescription(hour: Hour): string {
  if (hour.rain !== null) return `${probabilityLabel(hour.rain)} precipitation chance`;
  if (hour.rainAmount !== null) return `${amountLabel(hour.rainAmount)} precipitation`;
  return 'Precipitation unavailable';
}

export function probabilityLabel(percent: number): string {
  if (percent > 0 && percent < 1) return '<1%';
  if (percent > 99 && percent < 100) return '>99%';
  return `${Number(percent.toFixed(1))}%`;
}
export function forecastWindow(hour: Hour, timezone: string): string {
  if (hour.periodStart === undefined || hour.periodEnd === undefined) return localTime(hour.time, timezone);
  return `${localTime(hour.periodStart, timezone)}–${localTime(hour.periodEnd, timezone)}`;
}

export function amountLabel(millimetres: number): string {
  if (millimetres > 0 && millimetres < 0.01) return '<0.01 mm';
  return `${Number(millimetres.toFixed(2))} mm`;
}
