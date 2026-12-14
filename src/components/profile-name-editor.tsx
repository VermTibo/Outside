import { Disclosure } from '@/components/disclosure';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { cleanDisplayName, loadDisplayName, profileErrorMessage, saveDisplayName } from '@/lib/profile';

export function ProfileNameEditor({ userId, fallbackName, children }: { userId: string; fallbackName: string; children: ReactNode }) {
  const [saved, setSaved] = useState(fallbackName);
  const [draft, setDraft] = useState(fallbackName);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const mounted = useRef(false);
  const saveRequest = useRef<AbortController | null>(null);
  const saveLock = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; saveRequest.current?.abort(); };
  }, []);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 20000);
    void loadDisplayName(userId, controller.signal).then(name => {
      if (!active) return;
      setSaved(name ?? fallbackName); setDraft(name ?? fallbackName); setLoadError(false);
    }).catch(error => {
      if (active) { setLoadError(true); setFailed(true); setMessage(profileErrorMessage(error)); }
    }).finally(() => { clearTimeout(timeout); if (active) setLoading(false); });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [userId, fallbackName, revision]);
  async function save() {
    if (saveLock.current || loading || loadError) return;
    try { cleanDisplayName(draft); }
    catch (error) { setFailed(true); setMessage(profileErrorMessage(error)); return; }
    saveLock.current = true; setSaving(true); setMessage(''); setFailed(false);
    const controller = new AbortController(); saveRequest.current = controller;
    const timeout = setTimeout(() => controller.abort(), 20000);
    try {
      const name = await saveDisplayName(draft, controller.signal);
      if (mounted.current) { setSaved(name); setDraft(name); setMessage('Your name has been saved.'); }
    } catch (error) {
      if (mounted.current) { setFailed(true); setMessage(profileErrorMessage(error)); }
    } finally {
      clearTimeout(timeout); saveLock.current = false;
      if (mounted.current) setSaving(false);
    }
  }
  return <View style={styles.root}>
    <Text accessibilityRole="header" style={styles.title}>{saved || 'Your account'}</Text>
    {children}
    <Disclosure title="Edit display name">
    <Text style={styles.label}>Display name</Text>
    <TextInput accessibilityLabel="Display name" value={draft} editable={!loading && !saving && !loadError} onChangeText={value => { setDraft(value); setMessage(''); setFailed(false); }} placeholder={loading ? 'Loading your name…' : 'Your name'} placeholderTextColor="#646A70" autoComplete="name" textContentType="name" autoCapitalize="words" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => void save()} style={styles.input} />
    {loadError ? <Pressable accessibilityRole="button" disabled={loading} onPress={() => { setLoading(true); setMessage(''); setRevision(value => value + 1); }} style={styles.button}><Text style={styles.buttonText}>{loading ? 'Loading…' : 'Retry loading profile'}</Text></Pressable> : <Pressable accessibilityRole="button" disabled={loading || saving} accessibilityState={{ disabled: loading || saving, busy: saving }} onPress={() => void save()} style={[styles.button, (loading || saving) && styles.dim]}><Text style={styles.buttonText}>{saving ? 'Saving…' : 'Save name'}</Text></Pressable>}
    </Disclosure>
    {!!message && <Text accessibilityRole={failed ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[styles.message, failed && styles.error]}>{message}</Text>}
  </View>;
}
const styles = StyleSheet.create({ root: { marginTop: 4 }, title: { color: '#172B49', fontSize: 22, lineHeight: 30, fontWeight: '700' }, label: { fontSize: 16, lineHeight: 24, fontWeight: '600', color: '#172B49' }, input: { borderRadius: 10, fontSize: 16, lineHeight: 24, minHeight: 52, borderWidth: 1, borderColor: '#D8DDE7', padding: 14, color: '#172B49', backgroundColor: '#F0F2F8' }, button: { borderRadius: 10, minHeight: 52, padding: 14, backgroundColor: '#163DB5', alignItems: 'center', justifyContent: 'center' }, buttonText: { color: '#F4EBD3', fontSize: 16, lineHeight: 24, textAlign: 'center', fontWeight: '600' }, dim: { opacity: 0.6 }, message: { marginTop: 12, fontSize: 16, lineHeight: 24, color: '#163DB5' }, error: { color: '#983A22' } });
