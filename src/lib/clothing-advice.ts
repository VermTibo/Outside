import { temperatureAdvice } from './outdoor-planner';
import { upcomingHours, type Weather } from './weather';

export function clothingAdvice(weather: Weather, now = Date.now()): string | null {
  if (now - weather.fetchedAt > 30 * 60000 || (weather.observed && now - weather.current.time * 1000 > 60 * 60000)) return null;
  const temperature = weather.current.feels ?? weather.current.temperature;
  if (!Number.isFinite(temperature)) return null;
  const advice = [temperatureAdvice(temperature)];
  const near = upcomingHours(weather, now).find(hour => (hour.periodStart ?? hour.time) * 1000 <= now + 3600000);
  const wetNow = weather.current.code >= 200 && weather.current.code < 700;
  if (wetNow || (near?.rain ?? 0) > 15 || (near?.rainAmount ?? 0) > 0.1) advice.push('Take a waterproof outer layer.');
  else if (weather.current.wind >= 20) advice.push('Choose a windproof outer layer.');
  return advice.join(' ');
}
