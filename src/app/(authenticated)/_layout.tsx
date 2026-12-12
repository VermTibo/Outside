import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { Stack } from 'expo-router';
import { WeatherProvider } from '@/components/weather-provider';
import { ProgressProvider } from '@/components/progress-provider';
import { AppStartup } from '@/components/app-startup';
import { useAuth } from '@/components/auth-provider';

export default function AuthenticatedLayout() {
  const reducedMotion = useReducedMotion();
  const { session } = useAuth();
  return <ProgressProvider key={session?.user.id}><WeatherProvider><AppStartup><Stack screenOptions={{ animation: reducedMotion ? 'none' : 'default', headerShown: false, contentStyle: { backgroundColor: '#F4EBD3' } }} /></AppStartup></WeatherProvider></ProgressProvider>;
}
