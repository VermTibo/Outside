import { parseWeek } from '@/lib/week';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const lat = Number(query.get('lat')), lon = Number(query.get('lon'));
  if (!query.get('lat')?.trim() || !query.get('lon')?.trim() || !Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180) {
    return Response.json({ error: 'Invalid city' }, { status: 400 });
  }
  const params = new URLSearchParams({
    latitude: lat.toFixed(2), longitude: lon.toFixed(2), timezone: 'auto', forecast_days: '7',
    daily: 'temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code',
  });
  try {
    const response = await fetch('https://api.open-meteo.com/v1/forecast?' + params, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw Error('Forecast unavailable');
    return Response.json(parseWeek((await response.json()).daily), { headers: { 'Cache-Control': 'private, max-age=900' } });
  } catch {
    return Response.json({ error: 'Weekly forecast unavailable' }, { status: 503 });
  }
}
