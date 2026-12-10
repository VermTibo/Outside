export async function openWeather(path: string, params: URLSearchParams) {
  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) throw new Error('Add OPENWEATHER_API_KEY to .env.local and restart the server to connect live weather.');
  params.set('appid', key);
  const response = await fetch(`https://api.openweathermap.org/${path}?${params}`, { signal: AbortSignal.timeout(9000) });
  if (response.status === 401) throw new Error('OpenWeatherMap rejected the API key. Check that it is activated.');
  if (response.status === 429) throw new Error('OpenWeatherMap request limit reached. Try again later.');
  if (!response.ok) throw new Error('OpenWeatherMap is unavailable. Please retry.');
  return response.json();
}
export function serviceError(error: unknown) {
  return Response.json({ error: error instanceof Error ? error.message : 'Service unavailable. Please retry.' }, { status: 503 });
}
