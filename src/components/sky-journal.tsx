import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from './auth-provider';
import { deletePhoto, readPhotos, savePhoto } from '@/lib/journal';
import { pageSize, type JournalEntry } from '@/lib/journal-types';
import { condition, type Weather } from '@/lib/weather';
import { softColors, layout } from '@/constants/surfaces';

export function SaveToJournal({ photo, place, weather }: { photo: { time: number; uri: string }; place: string; weather: Weather | null }) {
  const { session } = useAuth();
  const [status, setStatus] = useState<'ready' | 'saving' | 'saved' | 'failed'>('ready');
  const lock = useRef(false);
  async function save() {
    if (!session || lock.current) return;
    lock.current = true;
    setStatus('saving');
    try {
      const report = weather ? (weather.observed ? '' : 'Forecast · ') + condition(weather.current.code) + ' · ' + Math.round(weather.current.temperature) + '°C' : 'Weather unavailable';
      const date = new Date(photo.time).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
      await savePhoto(session.user.id, { ...photo, place, report, date });
      setStatus('saved');
    } catch { setStatus('failed'); lock.current = false; }
  }
  return <View style={styles.group}>
    <Pressable accessibilityRole="button" disabled={!session || status === 'saving' || status === 'saved'} onPress={save} style={styles.button}>
      <Text accessibilityLiveRegion="polite" style={styles.link}>{{ ready: 'Save to journal', saving: 'Saving…', saved: 'Saved to Sunny’s journal', failed: 'Save failed · Retry' }[status]}</Text>
    </Pressable>
    <Text style={styles.note}>Stored on this device only, with the selected city and capture time on your phone.</Text>
  </View>;
}

export function SkyJournal() {
  const { session } = useAuth();
  const owner = session?.user.id;
  const [items, setItems] = useState<JournalEntry[]>([]);
  const [more, setMore] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<number | null>(null);
  const version = useRef(0);

  const load = useCallback(async (before = Number.MAX_SAFE_INTEGER) => {
    if (!owner) return;
    const token = ++version.current;
    setBusy(true);
    setError('');
    try {
      const results = await readPhotos(owner, before);
      if (token !== version.current) return;
      setItems(prev => before === Number.MAX_SAFE_INTEGER ? results : [...prev, ...results]);
      setMore(results.length === pageSize);
    } catch { if (token === version.current) setError('Couldn’t open the journal.'); }
    finally { if (token === version.current) setBusy(false); }
  }, [owner]);

  useFocusEffect(useCallback(() => {
    setConfirm(null);
    void load();
    return () => { version.current++; };
  }, [load]));

  async function remove(time: number) {
    if (!owner || busy) return;
    setBusy(true);
    try {
      await deletePhoto(owner, time);
      setItems(prev => prev.filter(item => item.time !== time));
      setConfirm(null);
    } catch { setError('Couldn’t delete this photo.'); }
    finally { setBusy(false); }
  }
  return <View style={styles.group}>
    {!items.length && !busy && !error && !more && <Text style={styles.note}>Photograph the sky, then tap Save to journal. Photos stay on this device.</Text>}
    {items.map(item => <View style={styles.group} key={item.time}>
      <Image source={{ uri: item.uri }} style={styles.image} resizeMode="contain" accessibilityLabel={'Sky photo · ' + item.date} />
      <Text style={styles.place}>{item.place}</Text>
      <Text style={styles.note}>{item.date} · {item.report}</Text>
      {confirm === item.time ? <>
        <Text style={styles.note}>Delete this journal photo from this device?</Text>
        <View style={styles.actions}>
          <Pressable style={styles.action} accessibilityRole="button" disabled={busy} onPress={() => setConfirm(null)}><Text style={styles.link}>Keep photo</Text></Pressable>
          <Pressable style={styles.action} accessibilityRole="button" disabled={busy} onPress={() => void remove(item.time)}><Text style={styles.danger}>Delete photo</Text></Pressable>
        </View>
      </> : <Pressable style={styles.action} accessibilityRole="button" accessibilityLabel={'Remove photo from ' + item.date} onPress={() => setConfirm(item.time)}><Text style={styles.link}>Remove</Text></Pressable>}
    </View>)}
    {busy && <Text style={styles.note}>Updating journal…</Text>}
    {!!error && <Pressable accessibilityRole="button" style={styles.action} onPress={() => void load()}><Text style={styles.link}>{error} Reload</Text></Pressable>}
    {!busy && more && !error && <Pressable accessibilityRole="button" style={styles.button} onPress={() => void load(items[items.length - 1]?.time)}><Text style={styles.link}>Older photos</Text></Pressable>}
  </View>;
}
const styles = StyleSheet.create({
  group: { gap: 8 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  action: { justifyContent: 'center', minHeight: 44 },
  button: { minHeight: 50, backgroundColor: softColors.gold, padding: 14, alignItems: 'center', justifyContent: 'center', borderRadius: layout.radius },
  image: { width: '100%', aspectRatio: 0.8, borderRadius: layout.radius, backgroundColor: '#172B49' },
  place: { fontWeight: '600', fontSize: 18, color: '#172B49' },
  link: { fontSize: 16, fontWeight: '600', color: '#163DB5' },
  danger: { fontSize: 16, color: '#993D2A' },
  note: { color: '#536074', fontSize: 15, lineHeight: 22 },
});
