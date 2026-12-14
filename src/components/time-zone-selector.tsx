import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { layout, softColors } from '@/constants/surfaces';
import { WeatherFreshness } from './weather-freshness';
import { useWeather } from './weather-provider';
import { localTime, timezoneLabel } from '@/lib/weather';
import { TIME_ZONES, validTimeZone, zonedDate } from '@/lib/timezones';

export function TimeZoneSelector() {
  const { displayTimezone, timeZonePreference, timeZoneReady, timeZoneMessage, setTimeZone, city, weather, clock } = useWeather();
  const [expanded, setExpanded] = useState(false);
  const label = timeZonePreference === 'location' && weather ? `${city.name} time` : timezoneLabel(displayTimezone);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const options = [{ value: 'location', label: `${city.name} time` }, { value: 'device', label: 'My device time' }, { value: 'UTC', label: 'UTC' }, ...TIME_ZONES.filter(zone => zone.toLowerCase().replaceAll('_', ' ').includes(query.toLowerCase().replaceAll('_', ' '))).map(value => ({ value, label: timezoneLabel(value) }))];
  return <>
    <View style={styles.row}>
      <WeatherFreshness />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Time zone · ${timezoneLabel(displayTimezone)}`}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(value => !value)}
        style={styles.toggle}>
        <Text style={styles.zone}>{label}</Text>
        <View style={[styles.chevron, expanded && styles.up]} />
      </Pressable>
    </View>
    {expanded && <View style={styles.details}>
      <Text style={styles.copy}>{zonedDate(clock / 1000, displayTimezone)} · {localTime(clock / 1000, displayTimezone)}</Text>
      <Text style={styles.copy}>Changes the displayed times throughout the app. Weather and daylight still describe {city.name}. Daily rewards follow your device’s calendar.</Text>
      {weather?.timezone.startsWith('UTC:') && timeZonePreference === 'location' && <Text style={styles.copy}>Location time uses the provider’s UTC offset. Choose a named zone below for daylight-saving adjustments.</Text>}
      <TextInput accessibilityLabel="Find a time zone" value={query} onChangeText={value => { setQuery(value); setError(''); }} placeholder="Search city or enter Europe/Brussels" placeholderTextColor="#646A70" autoCapitalize="none" autoCorrect={false} style={styles.input} />
      <View style={styles.options}>{options.map(option => <Pressable key={option.value} disabled={!timeZoneReady} accessibilityRole="button" accessibilityState={{ selected: timeZonePreference === option.value, disabled: !timeZoneReady }} onPress={() => { setTimeZone(option.value); setError(''); }} style={[styles.option, timeZonePreference === option.value && styles.selected]}><Text style={[styles.copy, timeZonePreference === option.value && styles.selectedText]}>{option.label}</Text></Pressable>)}</View>
      {!!query.trim() && <Pressable accessibilityRole="button" disabled={!timeZoneReady} style={styles.option} onPress={() => { const zone = query.trim(); if (!validTimeZone(zone)) { setError('Enter a valid time zone, such as Europe/Brussels or Asia/Tokyo.'); return; } setTimeZone(zone); setError(''); }}><Text style={styles.link}>Use entered time zone</Text></Pressable>}
      {!!(error || timeZoneMessage) && <Text accessibilityLiveRegion="polite" style={styles.copy}>{error || timeZoneMessage}</Text>}
    </View>}
  </>;
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, marginBottom: 8 },
  toggle: { marginLeft: 'auto', minHeight: 44, maxWidth: '100%', flexDirection: 'row', alignItems: 'center', gap: 9, paddingRight: 3 },
  zone: { flexShrink: 1, color: '#163DB5', fontSize: 14, lineHeight: 20, fontWeight: '600' },
  chevron: { width: 9, height: 9, borderRightWidth: 2, borderBottomWidth: 2, borderColor: '#163DB5', transform: [{ rotate: '45deg' }], marginBottom: 4 },
  up: { transform: [{ rotate: '225deg' }], marginBottom: -4 },
  details: { padding: layout.panelPadding, borderRadius: layout.radius, backgroundColor: softColors.surface, gap: layout.gap, marginBottom: 16 },
  copy: { color: '#344256', fontSize: 16, lineHeight: 24 }, input: { borderRadius: 10, borderWidth: 1, borderColor: '#D8DDE7', backgroundColor: '#F0F2F8', padding: 14, fontSize: 16, lineHeight: 24, color: '#172B49' },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, option: { paddingHorizontal: 14, paddingVertical: 12, minHeight: 48, borderWidth: 1, borderColor: '#E1DAC9', borderRadius: 12 },
  selected: { backgroundColor: '#E7EDF7', borderColor: '#BACBE2' }, selectedText: { color: '#163DB5', fontWeight: '600' }, link: { color: '#163DB5', fontSize: 16 },
});
