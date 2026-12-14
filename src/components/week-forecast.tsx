import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { layout, softColors } from '@/constants/surfaces';
import { dayCondition, type Day } from '@/lib/week';
import { requestJSON } from '@/lib/weather';

const icons: Record<ReturnType<typeof dayCondition>, SymbolViewProps['name']> = {
  Clear: { ios: 'sun.max', android: 'sunny', web: 'sunny' },
  'Partly cloudy': { ios: 'cloud.sun', android: 'partly_cloudy_day', web: 'partly_cloudy_day' },
  Overcast: { ios: 'cloud', android: 'cloud', web: 'cloud' },
  Fog: { ios: 'cloud.fog', android: 'foggy', web: 'foggy' },
  Rain: { ios: 'cloud.rain', android: 'rainy', web: 'rainy' },
  Snow: { ios: 'snowflake', android: 'ac_unit', web: 'ac_unit' },
  Storms: { ios: 'cloud.bolt', android: 'thunderstorm', web: 'thunderstorm' },
};
const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' });

export function WeekForecast({ latitude, longitude }: { latitude: number; longitude: number }) {
  const [days, setDays] = useState<Day[] | null>(null);
  const [retry, setRetry] = useState(0);
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 365;
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => { controller.abort(); setDays([]); }, 15000);
    requestJSON('/api/week?lat=' + latitude + '&lon=' + longitude, controller.signal)
      .then(data => { if (!controller.signal.aborted) setDays(Array.isArray(data) ? data : []); })
      .catch(() => { if (!controller.signal.aborted) setDays([]); })
      .finally(() => clearTimeout(timer));
    return () => { controller.abort(); clearTimeout(timer); };
  }, [latitude, longitude, retry]);
  return <View style={styles.section}>
    <Text accessibilityRole="header" style={styles.title}>7-day forecast</Text>
    {!days ? <Text style={styles.note}>Loading this week…</Text> : !days.length ?
      <Pressable accessibilityRole="button" onPress={() => { setDays(null); setRetry(value => value + 1); }} style={styles.action}><Text style={styles.title}>Week unavailable · Retry</Text></Pressable> :
      <>
        <Text style={styles.note}>Daily peak chance · Open-Meteo</Text>
        {!compact && <View style={styles.header}>
          <View style={styles.date}><Text style={styles.column}>Day</Text></View>
          <View style={styles.values}>
            <Text style={styles.column}>Chance</Text>
            <Text style={[styles.column, styles.temp]}>Low</Text>
            <Text style={[styles.column, styles.temp]}>High</Text>
          </View>
        </View>}
        {days.map(day => {
          const label = dateFormat.format(new Date(day.date + 'T12:00:00Z'));
          const condition = dayCondition(day.code);
          const chance = day.chance === null ? '—' : day.chance + '%';
          return <View key={day.date} accessible accessibilityLabel={[label, condition, day.chance === null ? 'Precipitation chance unavailable' : chance + ' precipitation chance', 'Low ' + day.low + ' degrees, high ' + day.high + ' degrees'].join(', ')} style={[styles.row, compact && styles.stack]}>
            <View style={[styles.date, compact && styles.natural]}><SymbolView name={icons[condition]} size={23} tintColor={condition === 'Clear' ? '#AE660C' : '#163DB5'} /><Text style={styles.text}>{label}</Text></View>
            <View style={[styles.values, compact && styles.natural]}>
              <Text style={[styles.rain, !compact && styles.chance]}>{chance}</Text>
              <Text style={[styles.text, styles.low, !compact && styles.temp]}>{compact && 'Low '}{day.low}°</Text>
              <Text style={[styles.text, !compact && styles.temp]}>{compact && 'High '}{day.high}°</Text>
            </View>
          </View>;
        })}
        <Pressable accessibilityRole="link" style={styles.action} onPress={() => void Linking.openURL('https://open-meteo.com/')}><Text style={styles.rain}>Weather data by Open-Meteo ↗</Text></Pressable>
      </>}
  </View>;
}
const styles = StyleSheet.create({
  section: { paddingHorizontal: layout.panelPadding, paddingTop: 18, paddingBottom: 6, marginTop: 16, backgroundColor: softColors.surface, borderRadius: layout.radius },
  title: { color: '#163DB5', fontSize: 18, fontWeight: '600' },
  note: { marginTop: 4, marginBottom: 8, color: '#536074', fontSize: 14, lineHeight: 20 },
  header: { flexDirection: 'row', gap: 8, paddingVertical: 8 },
  column: { color: '#536074', fontSize: 14, fontWeight: '500', flex: 1.3 },
  chance: { flex: 1.3 },
  temp: { flex: 1, textAlign: 'right' },
  natural: { flex: 0, flexBasis: 'auto' },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 13, borderTopWidth: StyleSheet.hairlineWidth, borderColor: softColors.border, gap: 8 },
  date: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  values: { flex: 1.65, flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6 },
  stack: { flexDirection: 'column', alignItems: 'stretch' },
  text: { fontSize: 16, fontWeight: '600', color: '#172B49', fontVariant: ['tabular-nums'], flexShrink: 1 },
  low: { color: '#536074', fontWeight: '400' },
  rain: { fontSize: 15, color: '#163DB5', fontVariant: ['tabular-nums'] },
  action: { justifyContent: 'center', minHeight: 48 },
});
