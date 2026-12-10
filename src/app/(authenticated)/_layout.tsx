import { Stack } from 'expo-router';
import { WeatherProvider } from '@/components/weather-provider';
import { ProgressProvider } from '@/components/progress-provider';
import { AppStartup } from '@/components/app-startup';
import { useAuth } from '@/components/auth-provider';

export default function AuthenticatedLayout() {
  const { session } = useAuth();
  return <ProgressProvider key={session?.user.id}><WeatherProvider><AppStartup><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F4EBD3' } }} /></AppStartup></WeatherProvider></ProgressProvider>;
}
