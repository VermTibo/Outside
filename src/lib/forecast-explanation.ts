import { amountLabel, condition, probabilityLabel, type Hour } from './weather';

export function forecastExplanation(hour: Hour): string[] {
  const outlook = `${condition(hour.code)} with a forecast temperature of ${Math.round(hour.temperature)}°C and wind around ${Math.round(hour.wind)} km/h. ${hour.daylight ? 'This forecast point is in daylight.' : 'This forecast point is after dark.'}`;
  const chance = hour.rain === null
    ? 'The provider has not supplied a precipitation probability. An amount in millimetres is not a percentage chance.'
    : `${probabilityLabel(hour.rain)} is the chance of precipitation at this location during the forecast period. It does not mean it will rain for that percentage of the time.`;
  const amount = hour.rainAmount === null
    ? 'The precipitation amount is unavailable; missing data does not mean dry weather.'
    : `${amountLabel(hour.rainAmount)} is the predicted precipitation amount for the whole period, not per hour or just during your outing.`;
  return [outlook, chance, amount];
}
