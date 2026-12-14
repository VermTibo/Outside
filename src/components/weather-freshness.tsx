import { StyleSheet, Text, View } from 'react-native';
import { weatherAge } from '@/lib/weather-freshness';
import { useWeather } from './weather-provider';

export function WeatherFreshness() {
  const { weather, clock, loading, error, savedReport, stale } = useWeather();
  if (!weather) return null;
  const status = [weatherAge(weather.fetchedAt, clock), (savedReport || error) && 'Saved report', loading && 'Updating…', stale && 'May be outdated'].filter(Boolean).join(' · ');
  return <View style={styles.row}><Text style={styles.copy}>{status}</Text></View>;
}
const styles = StyleSheet.create({
  row: { maxWidth: '100%', paddingVertical: 6 },
  copy: { color: '#4B5668', fontSize: 14, lineHeight: 20 },
});
