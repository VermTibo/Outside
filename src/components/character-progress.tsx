import { layout, posterFont, posterTitle, softColors, surfaces } from '@/constants/surfaces';
import { characterLevel, nextAppearance, XP_PER_LEVEL, XP_REWARDS } from '@/lib/progression';
import { StyleSheet, Text, View } from 'react-native';
import { useProgress } from './progress-provider';
import { ProgressSyncStatus } from './progress-sync-status';
import { Disclosure } from './disclosure';

export function CharacterProgress() {
  const { xp, ready, message } = useProgress();
  const level = characterLevel(xp);
  const progress = xp % XP_PER_LEVEL;
  return <View style={[surfaces.card, styles.card]}>
    <View style={styles.row}><Text accessibilityRole="header" style={styles.title}>Progress</Text><Text style={styles.level}>{ready ? `LEVEL ${level}` : 'LOADING'}</Text></View>
    <Text style={styles.remaining}>{ready ? `${XP_PER_LEVEL - progress} XP to level ${level + 1}` : 'Loading progress…'}</Text>
    {ready && <>
      <View accessible accessibilityRole="progressbar" accessibilityLabel="Experience toward next level" accessibilityValue={{ min: 0, max: XP_PER_LEVEL, now: progress, text: `${XP_PER_LEVEL - progress} XP to level ${level + 1}` }} style={styles.track}><View style={[styles.fill, { width: `${progress / XP_PER_LEVEL * 100}%` }]} /></View>
      <Text style={styles.copy}>{progress} / {XP_PER_LEVEL} XP this level</Text>
      <Text style={styles.rule}>Next unlock · {nextAppearance(level)}</Text>
    </>}
    <Disclosure title="How to earn XP">
      <Text style={styles.copy}>Sunny gains a level every {XP_PER_LEVEL} XP. Your total carries over as you level up.</Text>
      <Text style={styles.copy}>Sky photo · {XP_REWARDS.photo} XP after your photo is verified as sky.</Text>
      <Text style={styles.copy}>Daily sky quiz · {XP_REWARDS.quiz} XP for a correct answer.</Text>
      <Text style={styles.copy}>Evening reflection · {XP_REWARDS.evening} XP after 18:00.</Text>
      <Text style={styles.copy}>These three rewards reset at midnight in your device’s time zone.</Text>
      <Text style={styles.copy}>Outdoor break · {XP_REWARDS.break} XP each time you finish a timer. Keep Outside open or return when the timer ends.</Text>
    </Disclosure>
    {!!message && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
    <ProgressSyncStatus />
  </View>;
}
const styles = StyleSheet.create({
  card: { padding: layout.panelPadding, backgroundColor: softColors.surface, borderWidth: 0, marginTop: 20, gap: 16 }, row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontFamily: posterFont, color: '#163DB5', fontSize: 32, ...posterTitle }, level: { color: '#163DB5', fontSize: 16, lineHeight: 24, fontWeight: '600', fontVariant: ['tabular-nums'] }, copy: { color: '#4B5668', fontSize: 16, lineHeight: 24, flexShrink: 1 },
  remaining: { color: '#163DB5', fontSize: 22, lineHeight: 30, fontWeight: '600' },
  track: { borderRadius: 6, height: 10, backgroundColor: '#E5E8E3', overflow: 'hidden', marginTop: 4 }, fill: { height: '100%', backgroundColor: '#163DB5' }, rule: { fontSize: 16, lineHeight: 22, color: '#4B5668', marginTop: 3 }, message: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: '#163DB5' },
});
