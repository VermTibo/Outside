import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { weatherSymbols } from '@/constants/weather-symbols';
import { zonedDate, zonedRange } from '@/lib/timezones';
import { Disclosure } from '@/components/disclosure';
import { usePlannerPreferences } from '@/hooks/use-planner-preferences';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { layout, softColors, surfaces } from '@/constants/surfaces';
import { planWindows, plannerExplanation, packingAdvice, outingTiming, planningReasons } from '@/lib/outdoor-planner';
import { condition, localTime, rainDescription, rainReading, timezoneLabel } from '@/lib/weather';
import { useWeather } from './weather-provider';

const choiceSymbols = {
  Walk: { ios: 'figure.walk', android: 'directions_walk', web: 'directions_walk' },
  Cycle: { ios: 'bicycle', android: 'directions_bike', web: 'directions_bike' },
  Errands: { ios: 'bag', android: 'shopping_bag', web: 'shopping_bag' },
  'Best weather': weatherSymbols.Clear,
  Soonest: { ios: 'clock', android: 'schedule', web: 'schedule' },
} satisfies Record<string, SymbolViewProps['name']>;

function DurationClock({ minutes, color }: { minutes: number; color: string }) {
  // A quarter, half or full face shows the duration even before reading the number.
  return <View style={[styles.clock, { borderColor: color }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <View style={[styles.elapsed, { backgroundColor: color, width: minutes === 60 ? '100%' : '50%', height: minutes === 15 ? '50%' : '100%' }]} />
    <View style={[styles.hand, { backgroundColor: color }]} />
    {minutes === 15 && <View style={[styles.quarterHand, { backgroundColor: color }]} />}
    {minutes === 30 && <View style={[styles.halfHand, { backgroundColor: color }]} />}
    <View style={[styles.pivot, { backgroundColor: color }]} />
  </View>;
}

function PlanChoices<T extends keyof typeof choiceSymbols | number>({ title, options, value, ready, onSelect }: {
  title: string;
  options: readonly T[];
  value: T;
  ready: boolean;
  onSelect: (option: T) => void;
}) {
  const { width, fontScale } = useWindowDimensions();
  const stacked = fontScale > 1.3 || width / fontScale < 315;
  const iconAbove = !stacked && options.length === 3 && (typeof value === 'string' || width / fontScale < 360);
  return <View style={styles.field}>
    <Text style={styles.eyebrow}>{title}</Text>
    <View style={[styles.choices, stacked && styles.stackedChoices]}>
      {options.map(option => {
        const selected = value === option;
        const color = selected ? '#163DB5' : '#4B5668';
        return <Pressable
          key={option}
          accessibilityRole="button"
          accessibilityLabel={typeof option === 'number' ? `${option} minute outing` : option}
          disabled={!ready}
          accessibilityState={{ selected, disabled: !ready }}
          onPress={() => onSelect(option)}
          style={({ pressed }) => [styles.choice, iconAbove && styles.activity, stacked && styles.largeChoice, selected && styles.chosen, pressed && surfaces.pressed]}>
          {typeof option === 'string'
            ? <SymbolView name={choiceSymbols[option]} size={iconAbove ? 25 : 20} tintColor={color} />
            : <DurationClock minutes={option} color={color} />}
          <Text style={[styles.choiceText, selected && styles.chosenText]}>{typeof option === 'number' ? `${option} min` : option}</Text>
        </Pressable>;
      })}
    </View>
  </View>;
}

export function OutdoorPlanner() {
  const { activity, minutes, order, ready, message, update } = usePlannerPreferences();
  const { displayTimezone, weather, clock, loading, stale, refresh, setSelectedTime } = useWeather();
  const windows = weather && !stale ? planWindows(weather, activity, minutes, clock) : [];
  if (order === 'Soonest') windows.sort((a, b) => a.start - b.start);
  const choice = windows[0];
  const outing = choice ? outingTiming(choice, minutes) : null;
  const best = choice?.hour;
  // Planner matches are daylight periods with clear or cloudy skies.
  const sky = best?.code === 800 ? 'Clear' : best && best.code <= 802 ? 'Partly cloudy' : 'Overcast';
  const upcoming = weather?.hours.filter(hour => (hour.periodEnd ?? hour.time + weather.intervalHours * 3600) > clock / 1000 && (hour.periodStart ?? hour.time) < clock / 1000 + 86400) ?? [];
  function windowLabel(window: typeof choice) {
    return zonedRange(window.start, window.end, displayTimezone);
  }
  const departure = outing && zonedDate(outing.departure, displayTimezone);
  const returnDate = outing && zonedDate(outing.returnAt, displayTimezone);
  return <View>
    <View style={surfaces.periodHeading}>
      <Text accessibilityRole="header" style={surfaces.sectionTitle}>Next 24 hours</Text>
      {!!departure && <Text style={styles.copy}>{departure}{returnDate !== departure && ` – ${returnDate}`}</Text>}
    </View>
    <View style={styles.ticket} accessibilityLiveRegion="polite">
      {best && outing ? <>
        <View style={styles.outing}>
          <Text style={styles.eyebrow}>{activity}</Text>
          <View style={styles.reading}>
            <SymbolView name={{ ios: 'timer', android: 'timer', web: 'timer' }} size={18} tintColor="#344256" />
            <Text style={styles.copy}>{minutes} min</Text>
          </View>
        </View>
        <Text style={surfaces.periodTime}>{localTime(outing.departure, displayTimezone)}–{localTime(outing.returnAt, displayTimezone)}</Text>
        <View style={styles.reading}>
          <SymbolView name={weatherSymbols[sky]} size={21} tintColor={sky === 'Clear' ? '#AE660C' : '#163DB5'} />
          <Text style={styles.summary}>{condition(best.code)} · {Math.round(best.temperature)}°C</Text>
        </View>
        <View style={styles.conditions}>
          <View style={styles.reading} accessible accessibilityLabel={rainDescription(best)}>
            <SymbolView name={{ ios: 'drop', android: 'water_drop', web: 'water_drop' }} size={20} tintColor="#163DB5" />
            <Text style={styles.copy}>{rainReading(best)} rain</Text>
          </View>
          <View style={styles.reading}>
            <SymbolView name={{ ios: 'wind', android: 'air', web: 'air' }} size={20} tintColor="#163DB5" />
            <Text style={styles.copy}>Wind {Math.round(best.wind)} km/h</Text>
          </View>
        </View>
        <Pressable accessibilityRole="button" style={styles.button} onPress={() => {
          setSelectedTime(best.time);
          router.navigate('/forecast');
        }}><Text style={styles.buttonText}>See this forecast</Text></Pressable>
      </> : <>
        <Text style={surfaces.sectionTitle}>{loading ? 'Checking the sky…' : stale ? 'Time for a refresh' : !weather ? 'Waiting for weather' : 'No clear window yet'}</Text>
        <Text style={styles.copy}>{stale ? 'Update the report before choosing a time to go out.' : !weather ? 'Refresh the weather to find a time outside.' : plannerExplanation(upcoming, activity)}</Text>
        <Pressable accessibilityRole="button" disabled={loading} accessibilityState={{ disabled: loading, busy: loading }} onPress={refresh} style={styles.button}>
          <Text style={styles.buttonText}>{loading ? 'Updating…' : 'Refresh weather'}</Text>
        </Pressable>
      </>}
    </View>
    {!ready && <Text style={styles.copy}>Restoring your choices…</Text>}
    {!!message && <Text accessibilityLiveRegion="polite" style={styles.copy}>{message}</Text>}
    <PlanChoices title="Activity" options={['Walk', 'Cycle', 'Errands'] as const} value={activity} ready={ready} onSelect={activity => update({ activity })} />
    <PlanChoices title="Duration" options={[15, 30, 60] as const} value={minutes} ready={ready} onSelect={minutes => update({ minutes })} />
    <PlanChoices title="Sort by" options={['Best weather', 'Soonest'] as const} value={order} ready={ready} onSelect={order => update({ order })} />
    {best && <Disclosure title="Why this time"><View style={styles.checklist}>
      <Text style={styles.summary}>{order === 'Soonest' ? 'First suitable window' : 'Best weather window'}</Text>
      <Text style={styles.copy}>{windowLabel(choice)}</Text>
      {outing && <Text style={styles.copy}>Leave by {localTime(outing.latestStart, displayTimezone)} to finish within this window.</Text>}
      {outing && weather?.sun?.sunset != null && outing.returnAt <= weather.sun.sunset && weather.sun.sunset - outing.returnAt <= 7200 &&
        <Text style={styles.copy}>Sunset is at {localTime(weather.sun.sunset, displayTimezone)}, about {Math.floor((weather.sun.sunset - outing.returnAt) / 60)} minutes after your return.</Text>}
      {planningReasons(best, activity).map(reason => <Text key={reason} style={styles.copy}>{reason}</Text>)}
      {outing && <Text style={styles.copy}>The suggested departure leaves enough time to finish within this forecast period.</Text>}
    </View></Disclosure>}
    {best && <Disclosure title="Before you go"><View style={styles.checklist}>{packingAdvice(best, activity).map((tip) => <View key={tip} style={styles.tip}><Text style={[styles.copy, styles.tipText]}>{tip}</Text></View>)}</View></Disclosure>}
    {best && windows.length > 1 && <Disclosure title="Other good windows"><View style={styles.checklist}>{windows.slice(1, 3).map((window) => <Pressable key={window.hour.time} accessibilityRole="button" onPress={() => { setSelectedTime(window.hour.time); router.navigate('/forecast'); }} style={styles.alternative}><Text style={styles.copy}>{windowLabel(window).split(' · ')[0]}</Text><Text style={styles.alternativeTime}>{windowLabel(window).split(' · ').slice(1).join(' · ')}</Text><Text style={styles.copy}>{Math.round(window.hour.temperature)}°C · {rainReading(window.hour)} · {Math.round(window.hour.wind)} km/h</Text></Pressable>)}</View></Disclosure>}
    <Disclosure title="How the planner works"><Text style={styles.copy}>We compare daylight, rain, temperature and wind. Best weather favours lower precipitation, lighter wind and temperatures nearer 18°C. Soonest picks the first matching window. Each window has room for your whole outing.</Text></Disclosure>
    <Text style={styles.note}>{weather ? `Times in ${timezoneLabel(displayTimezone)}. ` : ''}Outing times are estimates. Check conditions before leaving.</Text>
  </View>;
}

const styles = StyleSheet.create({
  stackedChoices: { flexDirection: 'column' }, largeChoice: { flexBasis: 'auto', flexGrow: 0 },
  summary: { flexShrink: 1, color: '#172B49', fontSize: 18, lineHeight: 25, fontWeight: '600' },
  field: { marginTop: 16, gap: 6 }, eyebrow: { color: '#172B49', fontSize: 16, lineHeight: 22, letterSpacing: 0.2, fontWeight: '600' },
  copy: { flexShrink: 1, color: '#344256', fontSize: 16, lineHeight: 24 },
  clock: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  elapsed: { position: 'absolute', top: 0, right: 0, opacity: 0.22 },
  hand: { position: 'absolute', width: 2, height: 7, top: 2, borderRadius: 1 },
  quarterHand: { position: 'absolute', height: 2, width: 6, right: 3, borderRadius: 1 },
  halfHand: { position: 'absolute', height: 6, width: 2, bottom: 3, borderRadius: 1 },
  pivot: { width: 4, height: 4, borderRadius: 2 },
  choices: { borderRadius: layout.radius, flexDirection: 'row', padding: 4, gap: 4, backgroundColor: softColors.surface },
  choice: { flexDirection: 'row', flexGrow: 1, flexBasis: 0, minWidth: 0, minHeight: 48, paddingHorizontal: 6, paddingVertical: 10, borderRadius: 9, justifyContent: 'center', alignItems: 'center', gap: 6 },
  activity: { flexDirection: 'column', gap: 4 },
  chosen: { backgroundColor: softColors.blue },
  choiceText: { flexShrink: 1, color: '#4B5668', fontSize: 16, lineHeight: 23, textAlign: 'center', fontWeight: '500' },
  chosenText: { color: '#163DB5', fontWeight: '700' },
  outing: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, rowGap: 4 },
  conditions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 20, rowGap: 6, marginTop: 2 },
  reading: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '100%' },
  ticket: { borderRadius: layout.radius, backgroundColor: softColors.blue, paddingHorizontal: layout.panelPadding, paddingTop: 16, paddingBottom: 8, gap: 4 },
  button: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  buttonText: { color: '#163DB5', fontWeight: '700', fontSize: 16, lineHeight: 24 },
  checklist: { gap: 12, paddingTop: 12 }, tip: { flexDirection: 'row', alignItems: 'flex-start', paddingBottom: 8 }, tipText: { flex: 1 },
  alternative: { minHeight: 60, gap: 6, padding: 16, borderRadius: 10, backgroundColor: softColors.blue }, alternativeTime: { color: '#163DB5', fontSize: 20, fontWeight: '600' }, note: { marginTop: 16, fontSize: 14, lineHeight: 20, color: '#4B5668' },
});
