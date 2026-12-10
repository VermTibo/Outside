import { openWeather, serviceError } from '@/server/openweather';

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const lat = Number(params.get('lat')), lon = Number(params.get('lon'));
  if (!params.get('lat')?.trim() || !params.get('lon')?.trim() || !Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180) {
    return Response.json({ error: 'A valid location is required.' }, { status: 400 });
  }
  try {
    const result = await openWeather('geo/1.0/reverse', new URLSearchParams({ lat: String(lat), lon: String(lon), limit: '1' }));
    const city = Array.isArray(result) ? result[0] : null;
    if (!city || typeof city.name !== 'string') throw new Error('Location name unavailable.');
    return Response.json({ name: city.name, country: city.country ?? '' }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) { return serviceError(error); }
}
