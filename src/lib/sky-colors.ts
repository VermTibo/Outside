import type { Weather } from './weather';

function mix(from: string[], to: string[], amount: number) {
  return from.map((color, i) => '#' + [1, 3, 5].map(start => {
    const a = parseInt(color.slice(start, start + 2), 16);
    const b = parseInt(to[i].slice(start, start + 2), 16);
    return Math.round(a + (b - a) * amount).toString(16).padStart(2, '0');
  }).join(''));
}

// Epoch times follow the selected city's actual sun, independent of the display zone.
export function skyColors(day: string[], daylight: boolean, sun?: Weather['sun'], now = Date.now()) {
  const night = ['#111D3B', '#435878'];
  const fallback = daylight ? day : night;
  if (!sun?.sunrise || !sun.sunset || sun.sunset <= sun.sunrise) return fallback;
  const time = now / 1000;
  const dawn = (sun.sunrise + sun.sunset) / 2 >= time;
  const distance = dawn ? time - sun.sunrise : sun.sunset - time;
  if (distance < -3600) return night;
  const span = Math.min(3600, (sun.sunset - sun.sunrise) / 2);
  if (distance >= span) return day;
  const glow = dawn ? ['#6B80AD', '#FFD6A1'] : ['#594C86', '#FF9370'];
  return distance < 0 ? mix(night, glow, 1 + distance / 3600) : mix(glow, day, distance / span);
}
