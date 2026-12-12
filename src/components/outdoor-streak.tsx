import { StyleSheet, Text, View } from 'react-native';
import { activeDays, calendarDay } from '@/lib/collection';
import { softColors, layout } from '@/constants/surfaces';
import { useCollection } from './collection-provider';

export function OutdoorStreak({ now }: { now: number }) {
  const { ready, data: { streak }, error } = useCollection();
  if (!ready && !error) return null;
  const count = activeDays(streak, now);
  const done = streak.last === calendarDay(now);
  return <View style={styles.wrap}>
    <View style={styles.line}>
      <Text style={styles.title}>{count} {count === 1 ? 'day' : 'days'} outside</Text>
      <Text style={styles.text}>Best · {streak.best}</Text>
    </View>
    <Text style={styles.text}>{done ? 'Today counts. Come back tomorrow.' : 'Verify a sky photo or finish an outdoor break today.'}</Text>
    <Text style={styles.reward}>{streak.best >= 3 ? 'Gold pin earned' : 'Earn Sunny’s gold pin with 3 days in a row.'}</Text>
    {!!error && <Text style={styles.text}>{error}</Text>}
  </View>;
}
const styles = StyleSheet.create({
  wrap: { marginTop: 16, padding: layout.panelPadding, borderRadius: layout.radius, backgroundColor: softColors.gold, gap: 8 },
  line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#172B49', fontSize: 20, fontWeight: '700' },
  text: { color: '#374863', fontSize: 15, lineHeight: 22 },
  reward: { color: '#163DB5', fontSize: 15, fontWeight: '600' },
});
