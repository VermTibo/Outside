import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { layout, softColors, surfaces } from '@/constants/surfaces';
import { bestOutdoorWindow } from '@/lib/outdoor-planner';
import { zonedRange } from '@/lib/timezones';
import { rainDescription, timezoneLabel } from '@/lib/weather';
import { useWeather } from './weather-provider';

export function OutdoorSummary({ onShowForecast }: { onShowForecast?: (time: number) => void }) {
  const { weather, clock, stale, loading, displayTimezone, refresh } = useWeather();
  const window = weather && !stale ? bestOutdoorWindow(weather, clock) : undefined;
  return <View style={styles.card}>
    <Text accessibilityRole="header" style={styles.title}>{window ? 'Best time outside' : 'Time outside'}</Text>
    {window ? <>
      <Text style={styles.time}>{zonedRange(window.start, window.end, displayTimezone)}</Text>
      <View>
        <Text style={styles.copy}>{Math.round(window.hour.temperature)}°C · Wind {Math.round(window.hour.wind)} km/h</Text>
        <Text style={styles.copy}>{rainDescription(window.hour)}</Text>
      </View>
      <Text style={styles.copy}>For a walk in the next 12 hours{!onShowForecast && ` · ${timezoneLabel(displayTimezone)}`}</Text>
    </> : <Text style={styles.copy}>{stale ? 'Refresh the weather for an up-to-date suggestion.' : !weather ? loading ? 'Checking the forecast…' : 'Refresh the weather to find a time outside.' : 'No suitable daylight window for a 30-minute walk in the next 12 hours. The planner has more times and activities.'}</Text>}
    <Pressable accessibilityRole="button" disabled={(!weather || stale) && loading} accessibilityState={{ disabled: (!weather || stale) && loading }} onPress={() => {
      if (!weather || stale) refresh();
      else if (onShowForecast && window) {
        onShowForecast(window.hour.time);
      }
      else router.navigate('/plan');
    }} style={({ pressed }) => [styles.action, pressed && surfaces.pressed]}>
      <Text style={styles.link}>{!weather || stale ? loading ? 'Updating…' : 'Refresh weather' : onShowForecast && window ? 'View forecast details' : 'Plan some time outside →'}</Text>
    </Pressable>
  </View>;
}
const styles = StyleSheet.create({
  card: { borderRadius: layout.radius, backgroundColor: softColors.gold, marginTop: 16, marginBottom: 8, padding: layout.panelPadding, gap: 12 },
  title: { color: '#172B49', fontSize: 22, lineHeight: 30, fontWeight: '600' },
  time: { color: '#163DB5', fontSize: 22, lineHeight: 30, fontWeight: '600', fontVariant: ['tabular-nums'] },
  copy: { color: '#4B5668', fontSize: 16, lineHeight: 24 },
  action: { minHeight: 48, justifyContent: 'center', alignSelf: 'stretch' },
  link: { color: '#163DB5', fontSize: 16, lineHeight: 24, fontWeight: '600' },
});
