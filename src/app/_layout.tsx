import { ClearSignedOutWidget } from '@/components/widget-sync';
import { AppLaunch } from '@/components/app-startup';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { AuthProvider, useAuth } from '@/components/auth-provider';
import { SupabaseLifecycle } from '@/components/supabase-lifecycle';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { Platform } from 'react-native';

if (Platform.OS !== 'web') void SplashScreen.preventAutoHideAsync().catch(() => {});
function Routes() {
  const reducedMotion = useReducedMotion();
  const { session, ready } = useAuth();
  return <AppLaunch ready={ready}>
    {ready && <Stack screenOptions={{ animation: reducedMotion ? 'none' : 'default', headerShown: false, contentStyle: { backgroundColor: '#F4EBD3' } }}>
      <Stack.Protected guard={!!session}><Stack.Screen name="(authenticated)" /></Stack.Protected>
      <Stack.Protected guard={!session}><Stack.Screen name="login" /></Stack.Protected>
      <Stack.Screen name="auth/callback" />
    </Stack>}
  </AppLaunch>;
}
export default function RootLayout() {
  return <AuthProvider><ClearSignedOutWidget /><SupabaseLifecycle /><StatusBar style="dark" /><Routes /></AuthProvider>;
}
