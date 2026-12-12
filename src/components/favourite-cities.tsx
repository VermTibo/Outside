import { Pressable, StyleSheet, Text, View } from 'react-native';
import { cityKey } from '@/lib/collection';
import { softColors } from '@/constants/surfaces';
import { useCollection } from './collection-provider';
import { useWeather } from './weather-provider';

export function FavouriteCities() {
  const { city, chooseCity } = useWeather();
  const { data: { cities }, error, ready, update } = useCollection();
  const key = cityKey(city);
  const saved = cities.some(item => cityKey(item) === key);
  function remove(id: string) {
    update(data => ({ ...data, cities: data.cities.filter(item => cityKey(item) !== id) }));
  }
  return <View style={styles.group}>
    {!saved && ready && <Pressable accessibilityRole="button" style={styles.action} onPress={() => update(data =>
      data.cities.some(item => cityKey(item) === key) ? data : { ...data, cities: [city, ...data.cities] })}>
      <Text style={styles.link}>Add {city.name} to favourites</Text>
    </Pressable>}
    {!!error && <Text accessibilityLiveRegion="polite" style={styles.note}>{error}</Text>}
    {cities.length > 0 && <Text style={styles.note}>FAVOURITES</Text>}
    {cities.map(item => <View key={cityKey(item)} style={styles.row}>
      <Pressable accessibilityRole="button" style={styles.city} onPress={() => chooseCity(item)}>
        <Text style={styles.link}>{item.name}</Text>
        <Text style={styles.note}>{[item.region, item.country, cityKey(item) === key ? 'Selected' : ''].filter(Boolean).join(' · ') || cityKey(item)}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={'Remove ' + item.name + ' from favourites'} style={styles.action} onPress={() => remove(cityKey(item))}><Text style={styles.note}>Remove</Text></Pressable>
    </View>)}
  </View>;
}
const styles = StyleSheet.create({
  group: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, borderTopWidth: 1, borderColor: softColors.border },
  city: { flexGrow: 1, flexBasis: 140, paddingVertical: 10, gap: 4 },
  action: { justifyContent: 'center', minHeight: 44 },
  note: { color: '#536074', fontSize: 14 },
  link: { fontWeight: '600', fontSize: 16, color: '#163DB5' },
});
