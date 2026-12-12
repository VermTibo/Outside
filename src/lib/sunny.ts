import type { Weather } from './weather';

export function weatherOutfit(current?: Weather['current']) {
  if (!current) return 'plain';
  if (current.code >= 200 && current.code < 600) return 'raincoat';
  if ((current.feels ?? current.temperature) <= 8 || (current.code >= 600 && current.code < 700)) return 'scarf';
  if (current.daylight && [800, 801].includes(current.code)) return 'sunglasses';
  return 'plain';
}
