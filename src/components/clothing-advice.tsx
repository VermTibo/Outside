import { StyleSheet, Text, View } from 'react-native';
import { clothingAdvice } from '@/lib/clothing-advice';
import { useWeather } from './weather-provider';

export function ClothingAdvice() {
  const { weather, clock } = useWeather();
  const advice = weather ? clothingAdvice(weather, clock) : null;
  if (!advice) return null;
  return <View style={styles.row}>
    <Text accessibilityRole="header" style={styles.title}>Heading out?</Text>
    <Text style={styles.copy}>{advice}</Text>
  </View>;
}
const styles = StyleSheet.create({
  row: { gap: 6, paddingVertical: 12 },
  title: { color: '#172B49', fontSize: 18, lineHeight: 26, fontWeight: '600' },
  copy: { color: '#4B5668', fontSize: 16, lineHeight: 24 },
});
