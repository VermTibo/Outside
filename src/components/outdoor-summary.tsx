import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { layout, softColors, surfaces } from '@/constants/surfaces';
import { bestOutdoorWindow } from '@/lib/outdoor-planner';
import { zonedDate, zonedRange } from '@/lib/timezones';
import { localTime, rainDescription } from '@/lib/weather';
import { useWeather } from './weather-provider';

export function OutdoorSummary({ onShowForecast }: { onShowForecast?: (time: number) => void }) {
  const { weather, clock, stale, loading, displayTimezone, refresh } = useWeather();
  const window = weather && !stale ? bestOutdoorWindow(weather, clock) : undefined;
  const needsWeather = !weather || stale;
  const busy = needsWeather && loading;
  const today = zonedDate(clock / 1000, displayTimezone);
  const title = window ? 'Good time for a walk' : needsWeather ? 'Walking forecast' : 'No suitable walk in the next 12 hours';
  const action = window
    ? zonedDate(window.end, displayTimezone) === today
      ? `${localTime(window.start, displayTimezone)}–${localTime(window.end, displayTimezone)}`
      : zonedRange(window.start, window.end, displayTimezone)
    : needsWeather ? busy ? 'Updating…' : 'Refresh weather' : 'Open Plan';

  function open() {
    if (needsWeather) refresh();
    else if (onShowForecast && window) onShowForecast(window.hour.time);
    else router.navigate('/plan');
  }

  return <Pressable
    accessibilityRole="button"
    accessibilityHint={needsWeather ? 'Refreshes the weather' : onShowForecast && window ? 'Shows this forecast period' : 'Opens Plan'}
    disabled={busy}
    accessibilityState={{ disabled: busy, busy }}
    onPress={open}
    style={({ pressed }) => [styles.card, pressed && surfaces.pressed]}>
    <View style={styles.row}>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.action}>
        <Text style={styles.link}>{action}</Text>
        {!busy && <View style={styles.chevron} />}
      </View>
    </View>
    {!onShowForecast && window && <Text style={styles.copy}>
      {Math.round(window.hour.temperature)}°C · Wind {Math.round(window.hour.wind)} km/h · {rainDescription(window.hour)}
    </Text>}
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { borderRadius: layout.radius, backgroundColor: softColors.gold, marginTop: 16, minHeight: 60, justifyContent: 'center', paddingHorizontal: layout.panelPadding, paddingVertical: 14, gap: 6 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 4 },
  title: { color: '#172B49', fontSize: 16, lineHeight: 24, fontWeight: '700', maxWidth: '100%' },
  action: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%', gap: 10, paddingRight: 2 },
  link: { flexShrink: 1, color: '#163DB5', fontSize: 16, lineHeight: 24, fontWeight: '700', fontVariant: ['tabular-nums'] },
  chevron: { width: 9, height: 9, borderRightWidth: 2, borderTopWidth: 2, borderColor: '#163DB5', transform: [{ rotate: '45deg' }] },
  copy: { color: '#4B5668', fontSize: 15, lineHeight: 22 },
});
