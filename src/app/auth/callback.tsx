import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useLinkingURL } from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { finishGoogleSignIn } from '@/lib/google-auth';
import { authErrorMessage } from '@/lib/auth-errors';

export default function GoogleCallback() {
  const linkedUrl = useLinkingURL();
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    // The popup hands its URL back to the opener, which saves the session.
    if (Platform.OS === 'web' && WebBrowser.maybeCompleteAuthSession().type === 'success') return;
    const url = Platform.OS === 'web' ? window.location.href : linkedUrl;
    if (!url) return;
    void finishGoogleSignIn(url).then(() => {
      if (active) router.replace('/');
    }).catch(failure => {
      if (active) setError(authErrorMessage(failure));
    }).finally(() => {
      if (Platform.OS === 'web') window.history.replaceState(window.history.state, '', window.location.pathname);
    });
    return () => { active = false; };
  }, [linkedUrl]);
  return <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
    {!error && <ActivityIndicator color="#163DB5" />}
    <Text accessibilityLiveRegion="polite" style={styles.text}>{error || 'Finishing Google sign-in…'}</Text>
    <Pressable accessibilityRole="button" onPress={() => router.replace('/login')} style={styles.button}><Text style={styles.buttonText}>Back to login</Text></Pressable>
  </ScrollView></SafeAreaView>;
}
const styles = StyleSheet.create({ safe: { flex: 1, backgroundColor: '#F4EBD3' }, content: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', padding: 20, justifyContent: 'center', alignItems: 'center', gap: 24 }, text: { fontSize: 18, lineHeight: 28, color: '#172B49', textAlign: 'center' }, button: { minHeight: 52, backgroundColor: '#163DB5', padding: 16, justifyContent: 'center' }, buttonText: { textAlign: 'center', color: '#F4EBD3', fontSize: 16, fontWeight: '600' } });
