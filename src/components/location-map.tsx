import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import type { City } from '@/lib/weather';
import { locationMapUrls } from '@/lib/location-map';
import { LocationMapView } from './location-map-view';

export function LocationMap({ city }: { city: City }) {
  const urls = locationMapUrls(city);
  return <View style={styles.section}>
    <View style={styles.heading}><Text style={styles.label}>FORECAST LOCATION</Text><Pressable accessibilityRole="link" accessibilityLabel={`Open map of ${city.name}`} onPress={() => void Linking.openURL(urls.full)} style={styles.linkButton}><Text style={styles.link}>Open map</Text></Pressable></View>
    <View style={styles.frame}><LocationMapView key={urls.embed} uri={urls.embed} name={city.name} /></View>
    <View style={styles.caption}><Text style={styles.name}>{city.name}</Text><Pressable accessibilityRole="link" onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright')} style={styles.creditButton}><Text style={styles.credit}>© OpenStreetMap contributors</Text></Pressable></View>
  </View>;
}
const styles = StyleSheet.create({
  section: { marginTop: 24, gap: 8 }, heading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, label: { fontSize: 16, lineHeight: 22, letterSpacing: 1, color: '#172B49' }, linkButton: { minHeight: 44, justifyContent: 'center' }, link: { fontSize: 16, color: '#163DB5' }, frame: { borderWidth: 1, borderColor: '#8A9BBC', overflow: 'hidden' }, caption: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }, name: { fontSize: 16, fontWeight: '600', color: '#172B49', flexShrink: 1 }, creditButton: { minHeight: 44, justifyContent: 'center' }, credit: { fontSize: 16, color: '#4B5668' },
});
