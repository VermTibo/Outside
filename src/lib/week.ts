export type Day = { date: string; low: number; high: number; chance: number | null; code: number };

export function parseWeek(data: Record<string, unknown[]>): Day[] {
  const { time, temperature_2m_min: low, temperature_2m_max: high, precipitation_probability_max: chance, weather_code: code } = data;
  if (!Array.isArray(time) || time.length !== 7) throw Error('Incomplete week');
  return time.map((date, i) => {
    const min = low[i], max = high[i], probability = chance?.[i], symbol = code[i];
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      (i > 0 && Date.parse(date) - Date.parse(String(time[i - 1])) !== 86400000) ||
      typeof min !== 'number' || typeof max !== 'number' || !Number.isFinite(min) || !Number.isFinite(max) || max < min ||
      typeof symbol !== 'number' || !Number.isInteger(symbol) || symbol < 0 || symbol > 99) throw Error('Invalid day');
    return { date, low: Math.round(min), high: Math.round(max), code: symbol,
      chance: typeof probability === 'number' && probability >= 0 && probability <= 100 ? Math.round(probability) : null };
  });
}

// WMO codes, separate from the current conditions provider.
export function dayCondition(code: number) {
  if (code === 0) return 'Clear';
  if (code <= 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if (code <= 48) return 'Fog';
  if (code >= 95) return 'Storms';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Snow';
  return 'Rain';
}
