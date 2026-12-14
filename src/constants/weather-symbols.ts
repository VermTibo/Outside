import type { SymbolViewProps } from 'expo-symbols';
import type { dayCondition } from '@/lib/week';

export const weatherSymbols: Record<ReturnType<typeof dayCondition>, SymbolViewProps['name']> = {
  Clear: { ios: 'sun.max', android: 'sunny', web: 'sunny' },
  'Partly cloudy': { ios: 'cloud.sun', android: 'partly_cloudy_day', web: 'partly_cloudy_day' },
  Overcast: { ios: 'cloud', android: 'cloud', web: 'cloud' },
  Fog: { ios: 'cloud.fog', android: 'foggy', web: 'foggy' },
  Rain: { ios: 'cloud.rain', android: 'rainy', web: 'rainy' },
  Snow: { ios: 'snowflake', android: 'ac_unit', web: 'ac_unit' },
  Storms: { ios: 'cloud.bolt', android: 'thunderstorm', web: 'thunderstorm' },
};
