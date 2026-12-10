import type { Weather, Hour } from '@/lib/weather';

type Period = { summary?: { symbol_code?: string }; details?: { probability_of_precipitation?: number; precipitation_amount?: number } };
type Entry = { time: string; data: { instant: { details: { air_temperature: number; apparent_air_temperature?: number; wind_speed: number } }; next_1_hours?: Period; next_6_hours?: Period } };
const cache = new Map<string, { expires: number; data: { properties: { timeseries: Entry[] } } }>();

function weatherCode(symbol: string) {
  if (symbol.includes('thunder')) return 200;
  if (symbol.includes('snow') || symbol.includes('sleet')) return 600;
  if (symbol.includes('rain')) return 500;
  if (symbol.includes('fog')) return 741;
  if (symbol.includes('clearsky')) return 800;
  if (symbol.includes('fair')) return 801;
  if (symbol.includes('partlycloudy')) return 802;
  return 804;
}
export async function metWeather(lat: number, lon: number): Promise<Weather> {
  const coordinates = `lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`;
  let cached = cache.get(coordinates);
  if (!cached || cached.expires < Date.now()) {
    const response = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/complete?${coordinates}`, {
      headers: { 'User-Agent': 'OutsideWeatherApp/1.0' }, signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw new Error('The alternative weather service is unavailable. Please retry.');
    const data = await response.json();
    if (!Array.isArray(data.properties?.timeseries)) throw new Error('The weather forecast could not be read.');
    cached = { data, expires: Math.max(Date.now() + 3 * 3600000, Date.parse(response.headers.get('Expires') ?? '') || 0) };
    if (cache.size >= 100) cache.delete(cache.keys().next().value!);
    cache.set(coordinates, cached);
  }
  const entries = cached.data.properties.timeseries.filter((entry) => Date.parse(entry.time) >= Date.now() - 3600000);
  const hours: Hour[] = entries.flatMap((entry) => {
    const instant = entry.data?.instant?.details;
    const period = entry.data?.next_1_hours ?? entry.data?.next_6_hours;
    if (!instant || !Number.isFinite(instant.air_temperature) || !Number.isFinite(instant.wind_speed) || !period?.summary?.symbol_code) return [];
    const symbol = period.summary.symbol_code;
    const probability = period.details?.probability_of_precipitation;
    return [{ time: Date.parse(entry.time) / 1000, periodStart: Date.parse(entry.time) / 1000, periodEnd: Date.parse(entry.time) / 1000 + (entry.data.next_1_hours ? 3600 : 21600), temperature: instant.air_temperature, rainAmount: typeof period.details?.precipitation_amount === 'number' && Number.isFinite(period.details.precipitation_amount) && period.details.precipitation_amount >= 0 ? period.details.precipitation_amount : null, rain: typeof probability === 'number' && Number.isFinite(probability) && probability >= 0 && probability <= 100 ? probability : null, wind: instant.wind_speed * 3.6, code: weatherCode(symbol), daylight: symbol.endsWith('_day') }];
  });
  if (!hours.length) throw new Error('No recent forecast readings are available.');
  const current = hours[0];
  return {
    timezone: 'UTC', source: 'MET Norway', sourceUrl: 'https://www.met.no/', intervalHours: 1, observed: false,
    current: { ...current, feels: entries[0]?.data.instant.details.apparent_air_temperature ?? null },
    hours, sun: null, fetchedAt: Date.now(),
  };
}
