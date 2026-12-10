import { layout, posterFont, posterTitle, softColors, surfaces } from '@/constants/surfaces';
import { characterLevel, nextAppearance, XP_PER_LEVEL } from '@/lib/progression';
import { StyleSheet, Text, View } from 'react-native';
import { useProgress } from './progress-provider';
import { ProgressSyncStatus } from './progress-sync-status';

export function CharacterProgress() {
  const { xp, ready, message } = useProgress();
  const level = characterLevel(xp);
  const progress = xp % XP_PER_LEVEL;
  return <View style={[surfaces.card, styles.card]}>
    <View style={styles.row}><Text style={styles.title}>Sunny</Text><Text style={styles.level}>{ready ? `LEVEL ${level}` : 'LOADING'}</Text></View>
    <View accessible accessibilityRole="progressbar" accessibilityLabel="Experience toward next level" accessibilityValue={{ min: 0, max: XP_PER_LEVEL, now: progress }} style={styles.track}><View style={[styles.fill, { width: `${progress / XP_PER_LEVEL * 100}%` }]} /></View>
    <View style={styles.row}><Text style={styles.copy}>{progress} / {XP_PER_LEVEL} XP</Text><Text style={styles.copy}>{XP_PER_LEVEL - progress} XP to level {level + 1}</Text></View>
    <Text style={styles.rule}>Next unlock · {nextAppearance(level)}</Text>
    {!!message && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
    <ProgressSyncStatus />
  </View>;
}
const styles = StyleSheet.create({
  card: { padding: layout.panelPadding, backgroundColor: softColors.surface, borderWidth: 0, marginTop: 20, gap: 16 }, row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontFamily: posterFont, color: '#163DB5', fontSize: 32, ...posterTitle }, level: { borderRadius: 40, color: '#163DB5', fontSize: 16, fontWeight: '700', backgroundColor: softColors.gold, paddingHorizontal: 16, paddingVertical: 12, }, copy: { color: '#4B5668', fontSize: 16, lineHeight: 24, flexShrink: 1 },
  track: { borderRadius: 6, height: 10, backgroundColor: '#E5E8E3', overflow: 'hidden', marginTop: 4 }, fill: { height: '100%', backgroundColor: '#163DB5' }, rule: { fontSize: 16, lineHeight: 22, color: '#4B5668', marginTop: 3 }, message: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: '#163DB5' },
});
