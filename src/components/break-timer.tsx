import { posterFont, surfaces } from '@/constants/surfaces';
import { XP_REWARDS } from '@/lib/progression';
import { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';

import { recordDay } from '@/lib/collection';
import { useCollection } from './collection-provider';
import { useProgress } from './progress-provider';

export function BreakTimer() {
  const { award, ready } = useProgress();
  const { update } = useCollection();
  const awardRef = useRef(award);
  useEffect(() => { awardRef.current = award; }, [award]);
  const rewarded = useRef(false);
  const [duration, setDuration] = useState(5);
  const [remaining, setRemaining] = useState(5 * 60);
  const [end, setEnd] = useState<number | null>(null);
  useEffect(() => {
    if (end === null) return;
    const tick = () => { const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setRemaining(left); if (left === 0) { setEnd(null); if (!rewarded.current) { rewarded.current = true; awardRef.current('break'); update(data => recordDay(data, end)); } } };
    const interval = setInterval(tick, 1000);
    const subscription = AppState.addEventListener('change', (state) => { if (state === 'active') tick(); });
    return () => { clearInterval(interval); subscription.remove(); };
  }, [end, update]);
  const running = end !== null;
  return <View style={[surfaces.card, styles.wrap]}>
    <View style={styles.top}><Text style={styles.label}>TAKE YOUR TIME</Text><Text style={styles.label}>+{XP_REWARDS.break} XP</Text></View>
    <Text style={styles.title}>Step outside</Text>
    <View style={styles.row}>
      <Text numberOfLines={1} adjustsFontSizeToFit accessibilityRole="timer" style={styles.clock}>{String(Math.floor(remaining / 60)).padStart(2, '0')}:{String(remaining % 60).padStart(2, '0')}</Text>
      <View style={styles.options}>{[5, 10, 20].map((value) => <Pressable accessibilityRole="button" accessibilityLabel={`${value} minute break`} disabled={running} accessibilityState={{ selected: duration === value, disabled: running }} key={value} onPress={() => { setDuration(value); setRemaining(value * 60); setEnd(null); }} style={({ pressed }) => [surfaces.button, styles.option, duration === value && styles.selected, running && styles.disabled, pressed && surfaces.pressed]}><Text style={[styles.optionText, duration === value && styles.selectedText]}>{value}m</Text></Pressable>)}</View>
    </View>
    <Pressable accessibilityRole="button" style={({ pressed }) => [surfaces.button, styles.start, !ready && { opacity: 0.5 }, pressed && surfaces.pressed]} disabled={!ready} onPress={() => { if (end !== null) { const left = Math.max(0, Math.ceil((end - Date.now()) / 1000)); setRemaining(left); setEnd(null); if (left === 0 && !rewarded.current) { rewarded.current = true; award('break'); update(data => recordDay(data, end)); } } else { rewarded.current = false; const seconds = remaining || duration * 60; setRemaining(seconds); setEnd(Date.now() + seconds * 1000); } }}><Text style={styles.startText}>{running ? 'Pause break' : remaining === 0 ? 'Start another break' : remaining < duration * 60 ? 'Keep going' : 'Start break'}</Text></Pressable>
    {!running && remaining > 0 && remaining < duration * 60 && <Pressable accessibilityRole="button" onPress={() => { setRemaining(duration * 60); rewarded.current = false; }} style={styles.reset}><Text style={styles.caption}>Reset timer</Text></Pressable>}
    <Text accessibilityLiveRegion="polite" style={styles.caption}>{remaining === 0 ? `Break complete. Sunny earned ${XP_REWARDS.break} XP.` : `Return when the timer ends to collect ${XP_REWARDS.break} XP.`}</Text>
  </View>;
}
const styles = StyleSheet.create({
  disabled: { opacity: 0.5 },
  reset: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  wrap: { borderRadius: 12, paddingHorizontal: 12, paddingVertical: 18, backgroundColor: '#163DB5', gap: 24, borderWidth: 0, }, top: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }, label: { fontSize: 16, lineHeight: 22, letterSpacing: 1, color: '#B8BCAC' }, title: { fontFamily: posterFont, fontSize: 34, color: '#F3F1E8', textAlign: 'center' }, row: { alignItems: 'center', gap: 24 }, clock: { fontFamily: posterFont, fontSize: 44, color: '#F6C749', fontVariant: ['tabular-nums'], letterSpacing: -1, textAlign: 'center', lineHeight: 58, paddingVertical: 14, paddingHorizontal: 8, borderWidth: 1, borderColor: '#94A6DA', borderRadius: 100, width: '100%' }, options: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }, option: { borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, borderWidth: 1, borderColor: '#94A6DA', minHeight: 48, }, selected: { backgroundColor: '#F6C749', borderColor: '#F6C749' }, optionText: { color: '#D2D6C9', fontSize: 16 }, selectedText: { color: '#163DB5' }, start: { borderRadius: 12, backgroundColor: '#F3F1E8', minHeight: 56, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 14, }, startText: { textAlign: 'center', lineHeight: 22, fontSize: 16, fontWeight: '600', color: '#163DB5' }, arrow: { fontSize: 28, color: '#163DB5' }, caption: { color: '#E2E4D7', fontSize: 16, lineHeight: 22, textAlign: 'center' },
});
