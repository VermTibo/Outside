import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { LoadingScreen } from './loading-screen';
import { useProgress } from './progress-provider';
import { useWeather } from './weather-provider';

const LaunchVisible = createContext(false);
type Children = { children: ReactNode };

// Keep one poster mounted across session restoration, even if the cache is instant.
export function AppLaunch({ ready, children }: Children & { ready: boolean }) {
  const [finished, setFinished] = useState(false);
  const finish = useCallback(() => setFinished(true), []);
  const visible = !finished || !ready;

  useEffect(() => {
    if (finished) return;
    // A missing motion preference or interrupted native callback must never trap the user.
    const fallback = setTimeout(finish, 3000);
    return () => clearTimeout(fallback);
  }, [finish, finished]);

  return <LaunchVisible.Provider value={visible}>
    <StartupOverlay loading={visible} onLayout={hideSplash} onIntroEnd={finished ? undefined : finish}>
      {children}
    </StartupOverlay>
  </LaunchVisible.Provider>;
}

export function AppStartup({ children }: Children) {
  const { ready } = useProgress();
  const { restored } = useWeather();
  const launching = useContext(LaunchVisible);
  return <StartupOverlay loading={!launching && (!ready || !restored)}>{children}</StartupOverlay>;
}

function hideSplash() {
  if (Platform.OS !== 'web') void SplashScreen.hideAsync().catch(() => {});
}

type OverlayProps = Children & { loading: boolean; onLayout?: () => void; onIntroEnd?: () => void };
function StartupOverlay({ children, loading, onLayout, onIntroEnd }: OverlayProps) {
  return <View style={styles.root} onLayout={onLayout}>
    <View style={styles.root} pointerEvents={loading ? 'none' : 'auto'}
      aria-hidden={loading} accessibilityElementsHidden={loading}
      importantForAccessibility={loading ? 'no-hide-descendants' : 'auto'}>
      {children}
    </View>
    {loading && <LoadingScreen onIntroEnd={onIntroEnd} />}
  </View>;
}
const styles = StyleSheet.create({ root: { flex: 1, backgroundColor: '#F4EBD3' } });
