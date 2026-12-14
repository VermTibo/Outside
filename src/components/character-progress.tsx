import { type ReactNode } from 'react';
import { layout, softColors } from '@/constants/surfaces';
import { characterLevel, nextAppearance, XP_PER_LEVEL, XP_REWARDS } from '@/lib/progression';
import { StyleSheet, Text, View } from 'react-native';
import { useProgress } from './progress-provider';
import { ProgressSyncStatus } from './progress-sync-status';
import { Disclosure } from './disclosure';

export function CharacterProgress({ children, showTotal = false }: { children?: ReactNode; showTotal?: boolean }) {
  const { xp, ready, message } = useProgress();
  const level = characterLevel(xp);
  const progress = xp % XP_PER_LEVEL;
  const remaining = `${XP_PER_LEVEL - progress} XP to level ${level + 1}`;
  return <>
    <View style={styles.card}>
      {ready ? <>
        <View style={styles.row}>
          <Text accessibilityRole="header" style={styles.title}>Level {level}</Text>
          <Text style={styles.copy}>{showTotal ? `${xp} total XP` : remaining}</Text>
        </View>
        <View accessible accessibilityRole="progressbar" accessibilityLabel="Experience toward next level"
          accessibilityValue={{ min: 0, max: XP_PER_LEVEL, now: progress, text: remaining }} style={styles.track}>
          <View style={[styles.fill, { width: `${progress / XP_PER_LEVEL * 100}%` }]} />
        </View>
        {showTotal && <Text style={styles.copy}>{remaining}</Text>}
      </> : <Text style={styles.copy}>Loading progress…</Text>}
    </View>
    {children}
    <View style={styles.status}>
      {!!message && <Text accessibilityLiveRegion="polite" style={styles.message}>{message}</Text>}
      <ProgressSyncStatus />
    </View>
  </>;
}

export function ProgressGuide() {
  const { xp, ready } = useProgress();
  return <Disclosure title="How to earn XP">
    {ready && <Text style={styles.copy}>{xp % XP_PER_LEVEL} / {XP_PER_LEVEL} XP this level. Next unlock · {nextAppearance(characterLevel(xp))}</Text>}
    <Text style={styles.copy}>Sunny gains a level every {XP_PER_LEVEL} XP. Your total carries over as you level up.</Text>
    <Text style={styles.copy}>Sky photo · {XP_REWARDS.photo} XP after your photo is verified as sky.</Text>
    <Text style={styles.copy}>Daily sky quiz · {XP_REWARDS.quiz} XP for a correct answer.</Text>
    <Text style={styles.copy}>Evening reflection · {XP_REWARDS.evening} XP after 18:00.</Text>
    <Text style={styles.copy}>These three rewards reset at midnight in your device’s time zone.</Text>
    <Text style={styles.copy}>Outdoor break · {XP_REWARDS.break} XP each time you finish a timer. Keep Outside open or return when the timer ends.</Text>
  </Disclosure>
}

const styles = StyleSheet.create({
  card: { paddingHorizontal: layout.panelPadding, paddingVertical: 16, backgroundColor: softColors.blue, borderRadius: layout.radius, marginTop: 16, gap: 12 },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'baseline', gap: 6 },
  title: { color: '#172B49', fontSize: 22, lineHeight: 28, fontWeight: '700' },
  copy: { color: '#4B5668', fontSize: 16, lineHeight: 23, flexShrink: 1 },
  track: { borderRadius: 6, height: 10, backgroundColor: '#CCD7EB', overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: '#163DB5' },
  status: { marginTop: 10, gap: 6 },
  message: { fontSize: 16, lineHeight: 22, fontWeight: '600', color: '#163DB5' },
});
