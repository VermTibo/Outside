import { ClearSignedOutWidget } from '@/components/widget-sync';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { AuthProvider, useAuth } from '@/components/auth-provider';
import { SupabaseLifecycle } from '@/components/supabase-lifecycle';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { ActivityIndicator, Platform, Text, View } from 'react-native';

if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync().catch(() => {});
function Routes() {
  const reducedMotion = useReducedMotion();
  const { session, ready } = useAuth();
  return <View style={{ flex: 1, backgroundColor: '#F4EBD3' }} onLayout={() => { if (Platform.OS !== 'web') void SplashScreen.hideAsync().catch(() => {}); }}>
    {!ready ? <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16 }}><ActivityIndicator color="#163DB5" /><Text style={{ fontSize: 16, color: '#163DB5' }}>Restoring your session…</Text></View> : <Stack screenOptions={{ animation: reducedMotion ? 'none' : 'default', headerShown: false, contentStyle: { backgroundColor: '#F4EBD3' } }}>
      <Stack.Protected guard={!!session}><Stack.Screen name="(authenticated)" /></Stack.Protected>
      <Stack.Protected guard={!session}><Stack.Screen name="login" /></Stack.Protected>
      <Stack.Screen name="auth/callback" />
    </Stack>}
  </View>;
}
export default function RootLayout() {
  return <AuthProvider><ClearSignedOutWidget /><SupabaseLifecycle /><StatusBar style="dark" /><Routes /></AuthProvider>;
}
