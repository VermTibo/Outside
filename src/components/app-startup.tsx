import type { ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { LoadingScreen } from './loading-screen';
import { useProgress } from './progress-provider';
import { useWeather } from './weather-provider';

export function AppStartup({ children }: { children: ReactNode }) {
  const { ready } = useProgress();
  const { restored } = useWeather();
  const loading = !ready || !restored;
  return <View style={styles.root} onLayout={() => { if (Platform.OS !== 'web') void SplashScreen.hideAsync().catch(() => {}); }}>
    <View style={styles.root} pointerEvents={loading ? 'none' : 'auto'} accessibilityElementsHidden={loading} importantForAccessibility={loading ? 'no-hide-descendants' : 'auto'}>
      {children}
    </View>
    {loading && <LoadingScreen />}
  </View>;
}
const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#F4EBD3' } });
