import type { Weather, Hour } from '@/lib/weather';

type Reading = { dt: number; main: { temp: number; feels_like: number }; wind: { speed: number }; weather: { id: number; icon: string }[]; pop?: number; rain?: { '3h'?: number } };
function validReading(value: Reading) {
  return value && [value.dt, value.main?.temp, value.main?.feels_like, value.wind?.speed, value.weather?.[0]?.id].every(Number.isFinite);
}
export function parseWeather(current: Reading & { timezone: number; sys: { sunrise: number; sunset: number } }, forecast: { list: Reading[] }): Weather {
  if (!validReading(current) || !Number.isFinite(current.timezone) || !Array.isArray(forecast.list)) throw new Error('Weather readings are incomplete. Please retry.');
  const hours: Hour[] = forecast.list.filter((entry) => validReading(entry)).map((entry) => ({
    time: entry.dt, periodStart: entry.dt - 3 * 3600, periodEnd: entry.dt, temperature: entry.main.temp, rain: typeof entry.pop === 'number' && Number.isFinite(entry.pop) && entry.pop >= 0 && entry.pop <= 1 ? entry.pop * 100 : null, wind: entry.wind.speed * 3.6, rainAmount: typeof entry.rain?.['3h'] === 'number' && Number.isFinite(entry.rain['3h']) && entry.rain['3h'] >= 0 ? entry.rain['3h'] : null,
    code: entry.weather[0].id, daylight: entry.weather[0].icon?.endsWith('d') === true,
  }));
  if (!hours.length) throw new Error('The forecast is unavailable. Please retry.');
  return {
    source: 'OpenWeatherMap', sourceUrl: 'https://openweathermap.org/', intervalHours: 3, observed: true,
    timezone: `UTC:${current.timezone}`,
    current: { time: current.dt, temperature: current.main.temp, feels: current.main.feels_like, wind: current.wind.speed * 3.6, code: current.weather[0].id, daylight: current.weather[0].icon?.endsWith('d') === true },
    hours, sun: null, fetchedAt: Date.now(),
  };
}
