import { TimeZoneSelector } from './time-zone-selector';
import { zonedRange } from '@/lib/timezones';
import { Disclosure } from '@/components/disclosure';
import { usePlannerPreferences } from '@/hooks/use-planner-preferences';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { layout, posterFont, posterTitle, softColors } from '@/constants/surfaces';
import { planWindows, plannerExplanation, packingAdvice, outingTiming, planningReasons } from '@/lib/outdoor-planner';
import { condition, localTime, rainReading, timezoneLabel } from '@/lib/weather';
import { useWeather } from './weather-provider';

export function OutdoorPlanner() {
  const { fontScale } = useWindowDimensions();
  const { activity, minutes, order, ready, message, update } = usePlannerPreferences();
  const { displayTimezone, weather, clock, loading, stale, refresh, setSelectedTime } = useWeather();
  const windows = weather && !stale ? planWindows(weather, activity, minutes, clock) : [];
  if (order === 'Soonest') windows.sort((a, b) => a.start - b.start);
  const choice = windows[0];
  const outing = choice ? outingTiming(choice, minutes) : null;
  const best = choice?.hour;
  const upcoming = weather?.hours.filter(hour => (hour.periodEnd ?? hour.time + weather.intervalHours * 3600) > clock / 1000 && (hour.periodStart ?? hour.time) < clock / 1000 + 86400) ?? [];
  function windowLabel(window: typeof choice) {
    return zonedRange(window.start, window.end, displayTimezone);
  }
  return <View style={styles.root}>
    <View><Text style={styles.eyebrow}>Next 24 hours</Text><TimeZoneSelector /></View>
    <View style={styles.field}><Text style={styles.eyebrow}>Activity</Text>
    <View style={[styles.choices, fontScale > 1.3 && styles.stackedChoices]}>{(['Walk', 'Cycle', 'Errands'] as const).map((item) => <Pressable key={item} accessibilityRole="button" disabled={!ready} accessibilityState={{ selected: activity === item, disabled: !ready }} onPress={() => update({ activity: item })} style={[styles.choice, fontScale > 1.3 && styles.largeChoice, activity === item && styles.chosen]}><Text style={[styles.choiceText, activity === item && styles.chosenText]}>{item}</Text></Pressable>)}</View>
    </View>
    <View style={styles.field}><Text style={styles.eyebrow}>Duration</Text>
    <View style={[styles.choices, fontScale > 1.3 && styles.stackedChoices]}>{([15, 30, 60] as const).map(value => <Pressable key={value} accessibilityRole="button" accessibilityLabel={`${value} minute outing`} disabled={!ready} accessibilityState={{ selected: minutes === value, disabled: !ready }} onPress={() => update({ minutes: value })} style={[styles.choice, fontScale > 1.3 && styles.largeChoice, minutes === value && styles.chosen]}><Text style={[styles.choiceText, minutes === value && styles.chosenText]}>{value} min</Text></Pressable>)}</View>
    </View>
    <View style={styles.field}><Text style={styles.eyebrow}>Sort by</Text>
    <View style={[styles.choices, fontScale > 1.3 && styles.stackedChoices]}>{(['Best weather', 'Soonest'] as const).map(value => <Pressable key={value} accessibilityRole="button" disabled={!ready} accessibilityState={{ selected: order === value, disabled: !ready }} onPress={() => update({ order: value })} style={[styles.choice, fontScale > 1.3 && styles.largeChoice, order === value && styles.chosen]}><Text style={[styles.choiceText, order === value && styles.chosenText]}>{value}</Text></Pressable>)}</View>
    </View>
    {!ready && <Text style={styles.copy}>Restoring your choices…</Text>}
    {!!message && <Text accessibilityLiveRegion="polite" style={styles.copy}>{message}</Text>}
    <View style={styles.ticket} accessibilityLiveRegion="polite">
      <Text style={styles.eyebrow}>{best ? (order === 'Soonest' ? 'FIRST MATCH · ' : 'BEST MATCH · ') + activity.toUpperCase() : 'OUTDOOR OUTLOOK'}</Text>
      {best ? <View>
        <Text style={styles.copy}>{windowLabel(choice).split(' · ')[0]}</Text>
        <Text style={styles.time}>{windowLabel(choice).split(' · ').slice(1).join(' · ')}</Text>
      </View> : <Text style={styles.time}>{loading ? 'Checking the sky…' : stale ? 'Time for a refresh' : !weather ? 'Waiting for weather' : 'No clear window yet'}</Text>}
      {best ? <>
        <Text style={styles.copy}>{condition(best.code)} · daylight at the forecast point.</Text>
        {outing && <>
          <Text style={styles.eyebrow}>SUGGESTED {minutes}-MINUTE OUTING</Text>
          <Text style={styles.copy}>{zonedRange(outing.departure, outing.returnAt, displayTimezone)}</Text>
          <Text style={styles.copy}>Leave by {localTime(outing.latestStart, displayTimezone)} to finish within this window.</Text>
          {weather?.sun?.sunset != null && outing.returnAt <= weather.sun.sunset && weather.sun.sunset - outing.returnAt <= 7200 && <Text style={styles.copy}>About {Math.floor((weather.sun.sunset - outing.returnAt) / 60)} minutes of daylight remain after the suggested return. Sunset: {localTime(weather.sun.sunset, displayTimezone)}.</Text>}
        </>}
        <View style={styles.metrics}>
          <View style={styles.metric}><Text style={[styles.eyebrow, styles.metricLabel]}>TEMPERATURE</Text><Text style={styles.value}>{Math.round(best.temperature)}°C</Text></View>
          <View style={styles.metric}><Text style={[styles.eyebrow, styles.metricLabel]}>WIND</Text><Text style={styles.value}>{Math.round(best.wind)} km/h</Text></View>
          <View style={styles.metric}><Text style={[styles.eyebrow, styles.metricLabel]}>PRECIPITATION</Text><Text style={styles.value}>{rainReading(best)}</Text></View>
        </View>
        <Pressable accessibilityRole="button" style={styles.button} onPress={() => { setSelectedTime(best.time); router.navigate('/forecast'); }}><Text style={styles.buttonText}>See this forecast</Text></Pressable>
      </> : <><Text style={styles.copy}>{stale ? 'Update the report before choosing a time to go out.' : !weather ? 'Your local forecast will appear here once it is available.' : plannerExplanation(upcoming, activity)}</Text><Pressable accessibilityRole="button" disabled={loading} accessibilityState={{ disabled: loading, busy: loading }} onPress={refresh} style={styles.button}><Text style={styles.buttonText}>{loading ? 'Updating…' : 'Refresh weather'}</Text></Pressable></>}
    </View>
    {best && <Disclosure title="Why this time"><View style={styles.checklist}>
      {planningReasons(best, activity).map(reason => <Text key={reason} style={styles.copy}>{reason}</Text>)}
      {outing && <Text style={styles.copy}>The suggested departure is a convenient time inside the forecast period, not a minute-by-minute prediction.</Text>}
    </View></Disclosure>}
    {best && <Disclosure title="Before you go"><View style={styles.checklist}>{packingAdvice(best, activity).map((tip) => <View key={tip} style={styles.tip}><Text style={[styles.copy, styles.tipText]}>{tip}</Text></View>)}</View></Disclosure>}
    {best && windows.length > 1 && <Disclosure title="Other good windows"><View style={styles.checklist}>{windows.slice(1, 3).map((window) => <Pressable key={window.hour.time} accessibilityRole="button" onPress={() => { setSelectedTime(window.hour.time); router.navigate('/forecast'); }} style={styles.alternative}><Text style={styles.copy}>{windowLabel(window).split(' · ')[0]}</Text><Text style={styles.alternativeTime}>{windowLabel(window).split(' · ').slice(1).join(' · ')}</Text><Text style={styles.copy}>{Math.round(window.hour.temperature)}°C · {rainReading(window.hour)} · {Math.round(window.hour.wind)} km/h</Text></Pressable>)}</View></Disclosure>}
    <Disclosure title="How the planner works"><Text style={styles.copy}>We compare daylight, rain, temperature and wind. Best weather favours lower precipitation, lighter wind and temperatures nearer 18°C; Soonest picks the first matching window. Each window has room for your whole outing.</Text></Disclosure>
    <Text style={styles.note}>{weather ? `Times in ${timezoneLabel(displayTimezone)}. ` : ''}Suggestions use forecast periods, not exact departure times. Weather can change; check conditions before leaving.</Text>
  </View>;
}

const styles = StyleSheet.create({
  stackedChoices: { flexDirection: 'column' }, largeChoice: { flexBasis: 'auto', flexGrow: 0 },
  root: { gap: 20 }, field: { gap: 8 }, eyebrow: { color: '#172B49', fontSize: 16, lineHeight: 22, letterSpacing: 0.2, fontWeight: '600' },
  intro: { fontFamily: posterFont, fontSize: 32, color: '#163DB5', ...posterTitle }, copy: { color: '#344256', fontSize: 16, lineHeight: 24 },
  choices: { borderRadius: layout.radius, flexDirection: 'row', flexWrap: 'wrap', padding: 4, gap: 4, backgroundColor: softColors.surface }, choice: { flexGrow: 1, flexBasis: 72, minWidth: 0, minHeight: 48, paddingHorizontal: 8, paddingVertical: 12, borderRadius: 9, justifyContent: 'center', alignItems: 'center' }, chosen: { backgroundColor: softColors.blue }, choiceText: { color: '#4B5668', fontSize: 16, lineHeight: 24, textAlign: 'center', fontWeight: '500' }, chosenText: { color: '#163DB5', fontWeight: '700' },
  ticket: { borderRadius: layout.radius, overflow: 'hidden', backgroundColor: softColors.gold, padding: layout.panelPadding, gap: 16 }, time: { fontFamily: posterFont, fontSize: 30, lineHeight: 38, color: '#163DB5' },
  metrics: { gap: 12, borderTopWidth: 1, borderColor: '#DDD1AE', paddingTop: 16 }, metric: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }, metricLabel: { fontSize: 14, lineHeight: 22, flexShrink: 1 }, value: { color: '#163DB5', fontSize: 22, lineHeight: 28, fontWeight: '600', fontVariant: ['tabular-nums'] },
  button: { borderRadius: layout.radius, backgroundColor: '#163DB5', padding: 16, minHeight: 52, justifyContent: 'center', alignItems: 'center' }, buttonText: { color: '#F4EBD3', fontWeight: '600', fontSize: 16, lineHeight: 24, textAlign: 'center' },
  checklist: { gap: 12, paddingTop: 12 }, tip: { flexDirection: 'row', alignItems: 'flex-start', paddingBottom: 8 }, number: { fontFamily: posterFont, fontSize: 24, color: '#163DB5' }, tipText: { flex: 1 },
  alternative: { minHeight: 60, gap: 6, padding: 16, borderRadius: 10, backgroundColor: softColors.blue }, alternativeTime: { color: '#163DB5', fontSize: 20, fontWeight: '600' }, note: { fontSize: 16, lineHeight: 22, color: '#646A70' },
});
