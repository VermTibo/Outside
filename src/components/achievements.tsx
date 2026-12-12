import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { softColors } from '@/constants/surfaces';
import { Disclosure } from './disclosure';
import { useCollection } from './collection-provider';
import { useWeather } from './weather-provider';

export function SnowTracker() {
  const { ready, update } = useCollection();
  const { weather, stale } = useWeather();
  const code = weather?.current.code;
  useEffect(() => {
    if (ready && !stale && code !== undefined && code >= 600 && code < 700) {
      update(data => data.snow ? data : { ...data, snow: true });
    }
  }, [code, ready, stale, update]);
  return null;
}

export function Achievements() {
  const { data: { snow, early, photos, streak } } = useCollection();
  const awards: [string, string, boolean][] = [
    ['First snow', 'See snow in your city’s current weather.', snow],
    ['Early bird', 'Verify a sky photo before 08:00 on your device.', early],
    ['10 sky photos', Math.min(10, photos) + ' of 10 verified photos', photos >= 10],
    ['Gold pin', 'Spend 3 days in a row outside.', streak.best >= 3],
    ['One week outside', 'Reach a 7-day streak.', streak.best >= 7],
  ];
  return <Disclosure title={'Achievements · ' + awards.filter(item => item[2]).length + '/' + awards.length}>
    <Text style={styles.note}>Progress on this device. Every verified photo counts, even if you leave it out of your journal.</Text>
    {awards.map(([title, detail, earned]) => <View key={title} style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      <Text style={earned ? styles.earned : styles.note}>{earned ? 'Unlocked' : detail}</Text>
    </View>)}
  </Disclosure>;
}
const styles = StyleSheet.create({
  row: { gap: 5, paddingTop: 14, borderTopWidth: 1, borderColor: softColors.border },
  title: { color: '#172B49', fontWeight: '600', fontSize: 17 },
  earned: { fontWeight: '600', color: '#163DB5', fontSize: 15 },
  note: { color: '#536074', fontSize: 15, lineHeight: 22 },
});
