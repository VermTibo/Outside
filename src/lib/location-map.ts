import type { City } from './weather';

export function locationMapUrls(city: Pick<City, 'latitude' | 'longitude'>) {
  if (!Number.isFinite(city.latitude) || Math.abs(city.latitude) > 90 || !Number.isFinite(city.longitude) || Math.abs(city.longitude) > 180) throw new Error('Invalid map coordinates');
  const latitude = Math.max(-85, Math.min(85, city.latitude));
  const longitude = city.longitude;
  const span = 0.018 / Math.max(0.15, Math.cos(latitude * Math.PI / 180));
  const bbox = [Math.max(-180, longitude - span), Math.max(-85, latitude - 0.012), Math.min(180, longitude + span), Math.min(85, latitude + 0.012)].join(',');
  const params = new URLSearchParams({ bbox, layer: 'mapnik', marker: `${city.latitude},${longitude}` });
  return {
    embed: `https://www.openstreetmap.org/export/embed.html?${params}`,
    full: `https://www.openstreetmap.org/?mlat=${city.latitude}&mlon=${longitude}#map=14/${city.latitude}/${longitude}`,
  };
}
