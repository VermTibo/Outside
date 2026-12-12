import { layout, posterFont, posterTitle, surfaces } from '@/constants/surfaces';
import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { isEvening, localDay, XP_REWARDS } from '@/lib/progression';
import { useProgress } from './progress-provider';

const skyColours = [
  { name: 'Apricot', colour: '#F2AC7C' },
  { name: 'Rose', colour: '#E79BA7' },
  { name: 'Lilac', colour: '#B6ACE1' },
  { name: 'Ink', colour: '#7184B8' },
  { name: 'Cloud', colour: '#C4CBCB' },
];

export function EveningReflection({ now }: { now: number }) {
  const { fontScale } = useWindowDimensions();
  const { ready, eveningDay, award } = useProgress();
  const [selectedColour, setSelectedColour] = useState<string | null>(null);
  const [moment, setMoment] = useState('');
  const completed = eveningDay === localDay();
  const available = isEvening(new Date(now));
  const canComplete = ready && available && !completed && selectedColour !== null && moment.trim().length >= 3;

  function complete() {
    if (!canComplete || !isEvening()) return;
    award('evening');
    setMoment('');
    Keyboard.dismiss();
  }

  return <View style={[surfaces.card, styles.card]}>
    <View style={styles.heading}><Text style={styles.label}>EVENING</Text><Text style={[styles.label, { textAlign: 'right' }]}>{completed ? 'COMPLETED' : `+${XP_REWARDS.evening} XP`}</Text></View>
    <Text style={styles.title}>Evening reflection</Text>
    {completed ? <Text accessibilityLiveRegion="polite" style={styles.copy}>+{XP_REWARDS.evening} XP earned. Available again tomorrow evening.</Text> : !available ? <Text style={styles.copy}>Come back after 18:00 to reflect on your day and earn {XP_REWARDS.evening} XP.</Text> : <>
      <Text style={styles.copy}>Choose tonight’s sky colour and write one good moment from today.</Text>
      <View style={styles.colours} accessibilityRole="radiogroup" accessibilityLabel="Tonight’s sky colour">
        {skyColours.map(({ name, colour }) => <Pressable key={name} accessibilityRole="radio" accessibilityState={{ checked: selectedColour === name }} accessibilityLabel={name} onPress={() => setSelectedColour(name)} style={[styles.swatch, { flexBasis: 72 * fontScale }, selectedColour === name && styles.selected]}>
          <View style={[styles.colour, { backgroundColor: colour }]} /><Text style={styles.colourName}>{name}</Text>
        </Pressable>)}
      </View>
      <Text style={styles.prompt}>One thing you’d like to remember</Text>
      <TextInput accessibilityLabel="One good moment from today" placeholder="The walk home. A good conversation…" placeholderTextColor="#657083" style={styles.input} value={moment} onChangeText={setMoment} maxLength={180} multiline textAlignVertical="top" />
      <Text style={styles.privateNote}>Text clears after completion.</Text>
      <Pressable accessibilityRole="button" disabled={!canComplete} accessibilityState={{ disabled: !canComplete }} onPress={complete} style={({ pressed }) => [surfaces.button, styles.button, !canComplete && styles.disabled, pressed && surfaces.pressed]}>
        <Text style={styles.buttonText}>{available ? `Finish · +${XP_REWARDS.evening} XP` : 'Opens at 18:00'}</Text>
      </Pressable>
      <Text style={styles.caption}>{available ? 'One reward per evening.' : 'Available after 18:00 local time.'}</Text>
    </>}
  </View>;
}
const styles = StyleSheet.create({
  card: { borderRadius: layout.radius, backgroundColor: 'transparent', gap: 16, borderWidth: 0 },
  heading: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }, label: { fontSize: 16, lineHeight: 24, letterSpacing: 1, color: '#5C6172' },
  title: { fontFamily: posterFont, fontSize: 34, lineHeight: 38, fontWeight: '700', letterSpacing: -1, ...posterTitle, color: '#163DB5' }, copy: { color: '#344256', fontSize: 16, lineHeight: 24 },
  colours: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 }, swatch: { borderRadius: 10, flexGrow: 1, flexBasis: 72, maxWidth: '100%', alignItems: 'center', borderWidth: 2, borderColor: 'transparent', padding: 8, gap: 8, minWidth: 0 }, selected: { borderColor: '#9BAFCD', backgroundColor: '#E7EDF7' }, colour: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: '#F4EEE6' }, colourName: { maxWidth: '100%', fontSize: 16, lineHeight: 24, color: '#344256', textAlign: 'center' },
  prompt: { color: '#344256', fontSize: 16, marginTop: 3 }, input: { minHeight: 104, borderRadius: 10, borderWidth: 1, borderColor: '#D8DDE7', backgroundColor: '#F0F2F8', fontSize: 16, lineHeight: 24, color: '#172B49', padding: 14 }, privateNote: { fontSize: 16, lineHeight: 24, color: '#5C6172' },
  button: { borderRadius: 10, backgroundColor: '#F5E6B8', minHeight: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 12, }, buttonText: { color: '#172B49', fontSize: 16, lineHeight: 24, textAlign: 'center', fontWeight: '600' }, disabled: { opacity: 0.5 }, caption: { color: '#5C6172', fontSize: 16, lineHeight: 24 },
});
