import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { layout, posterFont, softColors, surfaces } from '@/constants/surfaces';
import { zonedDate } from '@/lib/timezones';
import { type Hour, amountLabel, condition, forecastWindow, probabilityLabel, rainDescription } from '@/lib/weather';
import { OutdoorSummary } from './outdoor-summary';
import { useWeather } from './weather-provider';

const cardGap = 10;
const blue = '#163DB5';
const ink = '#172B49';

function precipitation(hour: Hour) {
  const parts: string[] = [];
  if (hour.rain !== null) {
    const kind = condition(hour.code) === 'Snow' ? 'snow' : 'rain';
    parts.push(`${probabilityLabel(hour.rain)} chance of ${kind}`);
  }
  if (hour.rainAmount !== null) parts.push(amountLabel(hour.rainAmount));
  return parts.join(' · ') || 'Precipitation unavailable';
}

export function ForecastTimeline({ onReveal }: { onReveal: () => void }) {
  const { hours, period, weather, loading, displayTimezone, amountChart, selected, setSelectedTime } = useWeather();
  const { fontScale, width } = useWindowDimensions();
  const strip = useRef<ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const [viewport, setViewport] = useState(width);
  // Leave just the edge of the following card visible, with its text offscreen.
  const available = viewport - layout.gutter - 7;
  const count = Math.max(1, Math.floor(available / (104 * Math.max(1, fontScale) + cardGap)));
  const cardWidth = Math.min(Math.round(available / count) - cardGap, viewport - 2 * layout.gutter);
  const selectedIndex = hours.findIndex(hour => hour.time === selected?.time);
  const dates = hours.map(hour => zonedDate(hour.periodStart ?? hour.time, displayTimezone));
  const endDates = hours.map(hour => zonedDate(hour.periodEnd ?? hour.time, displayTimezone));
  const outlook = selected && condition(selected.code);
  const showCondition = selected && (selected.rain === null || (outlook !== 'Rain' && outlook !== 'Snow'));
  const start = selected && zonedDate(selected.periodStart ?? selected.time, displayTimezone);
  const end = selected && zonedDate(selected.periodEnd ?? selected.time, displayTimezone);

  const reveal = useCallback((index: number) => {
    if (index < 0) return;
    const left = layout.gutter + index * (cardWidth + cardGap);
    const right = left + cardWidth;
    if (index === 0 || left < offset.current) {
      strip.current?.scrollTo({ x: left - layout.gutter, animated: false });
    } else if (right > offset.current + viewport) {
      strip.current?.scrollTo({ x: right + layout.gutter - viewport, animated: false });
    }
  }, [cardWidth, viewport]);

  // Selections can also come from Plan, or move when the next period starts.
  useEffect(() => { reveal(selectedIndex); }, [reveal, selectedIndex]);

  function select(index: number) {
    setSelectedTime(index === 0 ? null : hours[index].time);
    if (index === selectedIndex) reveal(index);
  }

  return <>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={styles.title}>Next 12 hours</Text>
      {!!dates.length && <Text style={styles.date}>{dates[0]}</Text>}
    </View>
    {!!hours.length && <ScrollView
      horizontal
      ref={strip}
      style={styles.strip}
      contentContainerStyle={styles.cards}
      onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout.width)}
      onContentSizeChange={() => reveal(selectedIndex)}
      onScroll={({ nativeEvent }) => { offset.current = nativeEvent.contentOffset.x; }}
      scrollEventThrottle={32}
      showsHorizontalScrollIndicator={false}>
      {hours.map((hour, index) => {
        const active = selectedIndex === index;
        const value = amountChart ? hour.rainAmount : hour.rain;
        const label = value === null ? '—' : amountChart ? amountLabel(value) : probabilityLabel(value);
        const ratio = Math.min(1, Math.max(0, (value ?? 0) / (amountChart ? 5 : 100)));
        const crossesMidnight = dates[index] !== endDates[index];
        const beginsDay = index > 0 && dates[index] !== endDates[index - 1];
        return <Pressable
          key={hour.time}
          accessibilityRole="button"
          accessibilityLabel={`${period(hour)}, ${amountChart && value !== null ? label + ' precipitation' : rainDescription(hour)}, ${Math.round(hour.temperature)} degrees Celsius, ${condition(hour.code)}, wind ${Math.round(hour.wind)} kilometres per hour, ${hour.daylight ? 'daylight' : 'after dark'}`}
          accessibilityState={{ selected: active }}
          onPress={() => select(index)}
          style={({ pressed }) => [styles.card, { width: cardWidth }, active && styles.active, pressed && surfaces.pressed]}>
          <View style={styles.cardHeading}>
            <Text style={[styles.hour, active && styles.white]}>{forecastWindow(hour, displayTimezone)}</Text>
            {(crossesMidnight || beginsDay) && <Text style={[styles.day, active && styles.white]}>
              {crossesMidnight ? `→ ${endDates[index]}` : dates[index]}
            </Text>}
          </View>
          <View style={styles.track}>
            <View style={[styles.bar, { height: ratio * 48 }, active && styles.yellow]} />
          </View>
          <Text style={[styles.value, active && styles.white]}>{label}</Text>
          <Text style={[styles.temperature, active && styles.white]}>{Math.round(hour.temperature)}°</Text>
        </Pressable>;
      })}
    </ScrollView>}
    <View style={styles.detail} accessibilityLiveRegion="polite">
      {selected ? <>
        {(selectedIndex < 0 || start !== dates[0] || start !== end) &&
          <Text style={styles.date}>{selectedIndex < 0 && 'From Plan · '}{start}{start !== end && ` – ${end}`}</Text>}
        <Text style={styles.range}>{forecastWindow(selected, displayTimezone)}</Text>
        <Text style={styles.summary}>{precipitation(selected)}</Text>
        <Text style={styles.date}>{showCondition && `${outlook} · `}{Math.round(selected.temperature)}°C · Wind {Math.round(selected.wind)} km/h · {selected.daylight ? 'Daylight' : 'After dark'}</Text>
      </> : <Text style={styles.summary}>{loading ? 'Loading forecast…' : 'No forecast yet'}</Text>}
    </View>
    {weather && <Text style={styles.source}>{amountChart ? 'Rain per period (mm)' : 'Rain chance per period'} · {weather.source}</Text>}
    {!!hours.length && selectedIndex !== 0 &&
      <Pressable accessibilityRole="button" onPress={() => select(0)} style={styles.reset}>
        <Text style={styles.link}>Back to first period</Text>
      </Pressable>}
    <OutdoorSummary onShowForecast={time => {
      const index = hours.findIndex(hour => hour.time === time);
      if (index >= 0) select(index);
      else setSelectedTime(time);
      onReveal();
    }} />
  </>;
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12, rowGap: 4, marginTop: 10, marginBottom: 14 },
  title: { color: ink, fontSize: 22, lineHeight: 30, fontWeight: '700' },
  date: { color: '#4B5668', fontSize: 16, lineHeight: 23, flexShrink: 1 },
  strip: { marginHorizontal: -layout.gutter },
  cards: { paddingHorizontal: layout.gutter, gap: cardGap, paddingBottom: 16 },
  card: { borderRadius: layout.radius, paddingHorizontal: 6, paddingVertical: 16, backgroundColor: softColors.surface, alignItems: 'center', gap: 5 },
  active: { backgroundColor: blue },
  cardHeading: { width: '100%', flexGrow: 1 },
  day: { color: blue, textAlign: 'center', fontSize: 13, lineHeight: 19, fontWeight: '600' },
  hour: { fontSize: 15, lineHeight: 20, color: ink, fontVariant: ['tabular-nums'], textAlign: 'center' },
  track: { height: 49, width: 32, alignItems: 'center', justifyContent: 'flex-end', marginVertical: 7, borderBottomWidth: 1, borderColor: '#B4B9AA' },
  bar: { width: 20, borderRadius: 2, backgroundColor: blue },
  yellow: { backgroundColor: '#F6C749' },
  value: { fontSize: 16, lineHeight: 20, color: blue, fontWeight: '700', textAlign: 'center' },
  temperature: { color: ink, fontSize: 16, lineHeight: 20 },
  white: { color: '#FFFFFF' },
  detail: { backgroundColor: softColors.blue, borderRadius: layout.radius, paddingHorizontal: layout.panelPadding, paddingVertical: 18, gap: 6 },
  range: { fontFamily: posterFont, fontSize: 34, lineHeight: 42, fontWeight: '800', color: ink, fontVariant: ['tabular-nums'] },
  summary: { color: ink, fontSize: 18, lineHeight: 25, fontWeight: '600' },
  source: { color: '#4B5668', fontSize: 14, lineHeight: 20, marginTop: 10 },
  reset: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
  link: { fontSize: 16, lineHeight: 22, color: blue, fontWeight: '600' },
});
