import { openWeather, serviceError } from '@/server/openweather';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q')?.trim();
  if (!query || query.length < 2 || query.length > 100) return Response.json({ error: 'Enter a city name between 2 and 100 characters.' }, { status: 400 });
  try {
    const data = await openWeather('geo/1.0/direct', new URLSearchParams({ q: query, limit: '5' })).catch(async () => {
      const response = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5&lang=en&layer=city`, { signal: AbortSignal.timeout(10000) });
      if (!response.ok) throw new Error('City search is unavailable. Please retry.');
      const result = await response.json();
      return result.features?.map((feature: { properties: { name: string; country?: string; state?: string }; geometry: { coordinates: number[] } }) => ({ name: feature.properties.name, country: feature.properties.country, state: feature.properties.state, lat: feature.geometry.coordinates[1], lon: feature.geometry.coordinates[0] }));
    });
    if (!Array.isArray(data)) throw new Error('City search returned an unreadable response.');
    const cities = data.filter((city) => typeof city.name === 'string' && Number.isFinite(city.lat) && Number.isFinite(city.lon)).map((city) => ({
      id: JSON.stringify([city.lat, city.lon, city.name, city.country ?? '', city.state ?? '']), name: city.name, country: city.country ?? '', region: city.state, latitude: city.lat, longitude: city.lon,
    }));
    return Response.json(Array.from(new Map(cities.map(city => [city.id, city])).values()));
  } catch (error) { return serviceError(error); }
}
