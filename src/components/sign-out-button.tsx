import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { supabase } from '@/utils/supabase';
import { authErrorMessage } from '@/lib/auth-errors';

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  async function signOut() {
    if (lock.current) return;
    lock.current = true; setBusy(true); setMessage('');
    try {
      const { error } = await supabase.auth.signOut({ scope: 'local' });
      if (error) throw error;
    } catch (error) {
      if (mounted.current) setMessage(`Could not sign out. ${authErrorMessage(error)}`);
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  return <View style={styles.wrap}>
    <Pressable accessibilityRole="button" disabled={busy} accessibilityState={{ disabled: busy, busy }} onPress={() => void signOut()} style={styles.button}><Text style={styles.text}>{busy ? 'Signing out…' : 'Sign out'}</Text></Pressable>
    {!!message && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.error}>{message}</Text>}
  </View>;
}
const styles = StyleSheet.create({ wrap: { alignSelf: 'stretch' }, button: { minHeight: 52, borderRadius: 12, backgroundColor: '#FBF6E9', padding: 14, justifyContent: 'center', alignItems: 'center' }, text: { fontSize: 16, lineHeight: 24, color: '#163DB5' }, error: { fontSize: 16, lineHeight: 24, color: '#983A22' } });
