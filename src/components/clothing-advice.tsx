import { StyleSheet, Text } from 'react-native';
import { clothingAdvice } from '@/lib/clothing-advice';
import { Disclosure } from './disclosure';
import { useWeather } from './weather-provider';

export function ClothingAdvice() {
  const { weather, clock } = useWeather();
  const advice = weather ? clothingAdvice(weather, clock) : null;
  if (!advice) return null;
  return <Disclosure title="What to wear" lazy>
    <Text style={styles.copy}>{advice}</Text>
  </Disclosure>;
}

const styles = StyleSheet.create({
  copy: { color: '#4B5668', fontSize: 16, lineHeight: 24 },
});
