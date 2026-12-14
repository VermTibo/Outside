import { openGoogleSignIn, prepareGoogleSignIn } from '@/lib/google-auth';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { supabase } from '@/utils/supabase';
import { useAuth } from '@/components/auth-provider';
import { OutsideMasthead } from '@/components/outside-masthead';
import { authErrorMessage } from '@/lib/auth-errors';
import { layout, softColors } from '@/constants/surfaces';

export default function LoginScreen() {
  const { restoreError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'login' | 'signup' | 'google' | null>(null);
  const [message, setMessage] = useState('');
  const [google, setGoogle] = useState<Awaited<ReturnType<typeof prepareGoogleSignIn>> | null>(null);
  const [googleError, setGoogleError] = useState('');
  const [googleAttempt, setGoogleAttempt] = useState(0);
  const [failure, setFailure] = useState(false);
  const lock = useRef(false);
  const mounted = useRef(true);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  useEffect(() => {
    let active = true;
    void prepareGoogleSignIn().then(value => { if (active) setGoogle(value); }).catch(error => { if (active) setGoogleError(authErrorMessage(error)); });
    return () => { active = false; };
  }, [googleAttempt]);
  async function continueWithGoogle() {
    if (lock.current || !google) return;
    lock.current = true; setBusy('google'); setMessage(''); setFailure(false);
    try {
      const success = await openGoogleSignIn(google);
      if (!success && mounted.current) setMessage('Google sign-in cancelled. You can try again whenever you’re ready.');
    } catch (error) {
      if (mounted.current) { setFailure(true); setMessage(authErrorMessage(error)); }
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(null);
    }
  }
  async function submit(action: 'login' | 'signup') {
    if (lock.current) return;
    setMessage(''); setFailure(false);
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { setFailure(true); setMessage('Enter a valid email address.'); return; }
    if (!password || (action === 'signup' && password.length < 6)) { setFailure(true); setMessage(action === 'signup' ? 'Choose a password with at least 6 characters.' : 'Enter your password.'); return; }
    lock.current = true; setBusy(action);
    try {
      const result = action === 'login' ? await supabase.auth.signInWithPassword({ email: address, password }) : await supabase.auth.signUp({ email: address, password });
      if (result.error) throw result.error;
      if (mounted.current && action === 'signup' && !result.data.session) {
        setPassword('');
        setMessage('Check your email for a confirmation link. After confirming, return here and log in. If you already have an account, use Log in.');
      }
    } catch (error) {
      if (mounted.current) { setFailure(true); setMessage(authErrorMessage(error)); }
    } finally {
      lock.current = false;
      if (mounted.current) setBusy(null);
    }
  }
  return <SafeAreaView style={styles.safe}><KeyboardAvoidingView style={styles.safe} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
    <OutsideMasthead />
    <View style={styles.form}>
      <Text accessibilityRole="header" style={styles.title}>Log in or create an account</Text>
      <Pressable accessibilityRole="button" disabled={!!busy || !google} accessibilityState={{ disabled: !!busy || !google, busy: busy === 'google' }} onPress={() => void continueWithGoogle()} style={({ pressed }) => [styles.button, styles.googleButton, (pressed || !!busy || !google) && styles.dim]}><Text style={[styles.buttonText, styles.secondaryText]}>{busy === 'google' ? 'Connecting to Google…' : 'Continue with Google'}</Text></Pressable>
      {!!googleError && <View><Text accessibilityRole="alert" style={[styles.message, styles.error]}>{googleError}</Text><Pressable accessibilityRole="button" style={styles.retry} onPress={() => { setGoogleError(''); setGoogleAttempt(value => value + 1); }}><Text style={[styles.secondaryText, { fontSize: 16, lineHeight: 24 }]}>Retry Google setup</Text></Pressable></View>}
      <View style={styles.divider}><View style={styles.rule} /><Text style={styles.or}>or use email</Text><View style={styles.rule} /></View>
      <View style={styles.field}>
        <Text style={styles.label}>Email</Text>
        <TextInput accessibilityLabel="Email" style={styles.input} value={email} onChangeText={setEmail} editable={!busy} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress" placeholder="you@example.com" placeholderTextColor="#646A70" returnKeyType="next" onSubmitEditing={() => passwordInput.current?.focus()} />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Password</Text>
        <TextInput ref={passwordInput} accessibilityLabel="Password" style={styles.input} value={password} onChangeText={setPassword} editable={!busy} secureTextEntry autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password" placeholder="Your password" placeholderTextColor="#646A70" returnKeyType="go" onSubmitEditing={() => void submit('login')} />
      </View>
      {!!(message || restoreError) && <Text accessibilityRole={failure || restoreError ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[styles.message, (failure || !!restoreError) && styles.error]}>{message || restoreError}</Text>}
      <Pressable accessibilityRole="button" disabled={!!busy} accessibilityState={{ disabled: !!busy, busy: busy === 'login' }} onPress={() => void submit('login')} style={({ pressed }) => [styles.button, (pressed || !!busy) && styles.dim]}><Text style={styles.buttonText}>{busy === 'login' ? 'Logging in…' : 'Log in'}</Text></Pressable>
      <Pressable accessibilityRole="button" disabled={!!busy} accessibilityState={{ disabled: !!busy, busy: busy === 'signup' }} onPress={() => void submit('signup')} style={({ pressed }) => [styles.button, styles.secondary, (pressed || !!busy) && styles.dim]}><Text style={[styles.buttonText, styles.secondaryText]}>{busy === 'signup' ? 'Creating account…' : 'Sign up'}</Text></Pressable>
    </View>
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const styles = StyleSheet.create({
  googleButton: { backgroundColor: softColors.blue }, divider: { flexDirection: 'row', alignItems: 'center', gap: 16, marginVertical: 2 }, rule: { flex: 1, height: 1, backgroundColor: '#C7BDA4' }, or: { color: '#4B5668', fontSize: 16, lineHeight: 24 }, retry: { minHeight: 48, justifyContent: 'center' },
  safe: { flex: 1, backgroundColor: '#F4EBD3' }, page: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: layout.gutter, paddingTop: 8, paddingBottom: 32, gap: 4 },
  form: { gap: layout.gap }, field: { gap: 6 },
  title: { color: '#172B49', fontSize: 22, lineHeight: 30, fontWeight: '700' },
  label: { fontSize: 16, fontWeight: '600', color: '#172B49' },
  input: { borderRadius: 12, borderWidth: 1, borderColor: '#D8DDE7', backgroundColor: softColors.surface, padding: 14, fontSize: 16, minHeight: 52, color: '#172B49' },
  button: { borderRadius: 12, minHeight: 54, padding: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: '#163DB5', borderWidth: 0 }, buttonText: { fontSize: 16, lineHeight: 24, textAlign: 'center', fontWeight: '600', color: '#F4EBD3' }, secondary: { backgroundColor: softColors.gold }, secondaryText: { color: '#163DB5' }, dim: { opacity: 0.65 }, message: { paddingVertical: 10, fontSize: 16, lineHeight: 24, color: '#163DB5' }, error: { color: '#983A22' },
});
