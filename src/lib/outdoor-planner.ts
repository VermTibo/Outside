import type { Hour } from './weather';

export type Activity = 'Walk' | 'Cycle' | 'Errands';
const limits = { Walk: { wind: 25, rain: 25 }, Cycle: { wind: 20, rain: 20 }, Errands: { wind: 30, rain: 35 } };

/** Only rank periods with enough data; missing precipitation is not dry weather. */
export function outdoorWindows(hours: Hour[], activity: Activity) {
  const limit = limits[activity];
  return hours.filter((hour) => hour.daylight && hour.code >= 800 && hour.code <= 804
    && Number.isFinite(hour.temperature) && hour.temperature >= -10 && hour.temperature <= 30
    && Number.isFinite(hour.wind) && hour.wind >= 0 && hour.wind <= limit.wind
    && (hour.rainAmount === null || (Number.isFinite(hour.rainAmount) && hour.rainAmount >= 0 && hour.rainAmount <= 0.5))
    && (hour.rain !== null ? Number.isFinite(hour.rain) && hour.rain >= 0 && hour.rain <= limit.rain : hour.rainAmount !== null && hour.rainAmount <= 0.1))
    .map((hour) => ({ hour, score: (hour.rain ?? (hour.rainAmount ?? 0) * 100) + hour.wind + Math.abs(hour.temperature - 18) }))
    .sort((a, b) => a.score - b.score || a.hour.time - b.hour.time)
    .map(({ hour }) => hour);
}

export function temperatureAdvice(temperature: number): string {
  return temperature < 5 ? 'Wear warm layers, a hat and gloves.' : temperature < 12 ? 'Bring a warm layer.' : temperature >= 24 ? 'Bring water and dress lightly.' : 'A light layer may be useful.';
}

export function packingAdvice(hour: Hour, activity: Activity) {
  const items = [temperatureAdvice(hour.temperature)];
  if (hour.temperature <= 0) items.push('Check for ice on paths and roads before heading out.');
  if ((hour.rain ?? 0) > 15 || (hour.rainAmount ?? 0) > 0.1) items.push('Pack a rain jacket.');
  if (hour.wind >= 15) items.push('Expect a breeze on exposed routes.');
  if (activity === 'Cycle') items.push('Take your helmet and bike lights.');
  if (activity === 'Errands') items.push('Bring a reusable bag.');
  return items;
}

export type PlanWindow = { hour: Hour; start: number; end: number };
/** A ranked daylight period with at least half an hour left in the next 12 hours. */
export function bestOutdoorWindow(weather: import('./weather').Weather, now = Date.now()): PlanWindow | undefined {
  return planWindows(weather, 'Walk', 30, now)
    .map(window => ({ ...window, end: Math.min(window.end, now / 1000 + 12 * 3600) }))
    .find(window => window.end - window.start >= 30 * 60);
}

export function planWindows(weather: import('./weather').Weather, activity: Activity, minutes: number, now = Date.now()): PlanWindow[] {
  const nowSeconds = now / 1000;
  if (!Number.isFinite(minutes) || minutes <= 0 || now - weather.fetchedAt > 30 * 60000) return [];
  return outdoorWindows(weather.hours, activity).flatMap((hour) => {
    let start = Math.max(nowSeconds, hour.periodStart ?? hour.time);
    let end = Math.min(hour.periodEnd ?? hour.time + weather.intervalHours * 3600, nowSeconds + 24 * 3600);
    // A three-hour forecast ending in daylight may begin before sunrise.
    if (hour.sunrise !== undefined) start = Math.max(start, hour.sunrise);
    if (hour.sunset !== undefined) end = Math.min(end, hour.sunset);
    // Older reports only have today's sun times.
    const sunrise = weather.sun?.sunrise, sunset = weather.sun?.sunset;
    if (sunrise && sunset && (hour.periodStart ?? hour.time) < sunset && end > sunrise) {
      start = Math.max(start, sunrise);
      end = Math.min(end, sunset);
    }
    if (!Number.isFinite(start) || !Number.isFinite(end) || end - start < minutes * 60) return [];
    return [{ hour, start, end }];
  });
}

// Schedule only a forecast transition, never an invented minute when rain will stop.
export function dryWalkAfterRain(weather: import('./weather').Weather, now: number) {
  if (weather.observed && now - weather.current.time * 1000 > 3600000) return;
  const wet = (code: number) => code >= 200 && code < 600;
  const upcoming = planWindows(weather, 'Walk', 30, now)
    .filter(period => period.start * 1000 > now && period.start * 1000 <= now + 6 * 3600000)
    .sort((a, b) => a.start - b.start);
  return upcoming.find(period => wet(weather.current.code) || weather.hours.some(hour => {
    const end = hour.periodEnd ?? hour.time + weather.intervalHours * 3600;
    return end * 1000 > now && end <= period.start && (wet(hour.code) || (hour.rain ?? 0) >= 60 || (hour.rainAmount ?? 0) >= 1);
  }));
}

export function plannerExplanation(hours: Hour[], activity: Activity): string {
  if (!hours.length) return 'No upcoming forecast periods are available. Try refreshing the weather.';
  if (!hours.some(hour => hour.daylight)) return 'No daylight periods are available in the next 24 hours.';
  if (!outdoorWindows(hours, activity).length) return `No daylight period meets the ${activity.toLowerCase()} criteria: −10–30°C, wind up to ${limits[activity].wind} km/h and precipitation chance up to ${limits[activity].rain}% (or at most 0.1 mm when chance is unavailable).`;
  return 'There isn’t enough time left in a suitable forecast period for this outing. Try a shorter duration.';
}

/** Use a convenient departure time only when the complete outing still fits. */
export function outingTiming(window: PlanWindow, minutes: number) {
  const rounded = Math.ceil(window.start / 300) * 300;
  const departure = rounded + minutes * 60 <= window.end ? rounded : window.start;
  return { departure, returnAt: departure + minutes * 60, latestStart: window.end - minutes * 60 };
}
export function planningReasons(hour: Hour, activity: Activity): string[] {
  const limit = limits[activity];
  return [
    `${Math.round(hour.temperature)}°C: ${hour.temperature < 5 ? 'cold, so plan warm layers and a route with places to head indoors' : hour.temperature < 12 ? 'cool; take a warm layer' : hour.temperature >= 24 ? 'warm; choose shade and take water' : 'a mild temperature for this outing'}.`,
    `${Math.round(hour.wind)} km/h wind, within the ${limit.wind} km/h ${activity.toLowerCase()} limit. ${activity === 'Cycle' ? 'Exposed roads may feel windier while riding.' : 'Sheltered paths can be more comfortable.'}`,
    hour.rain !== null ? `${Number(hour.rain.toFixed(1))}% precipitation chance, within the ${limit.rain}% limit. This is a low-risk window, not a promise of dry weather.` : `${Number((hour.rainAmount ?? 0).toFixed(2))} mm forecast for the period. The probability is unavailable, so this match uses the amount instead.`,
  ];
}
