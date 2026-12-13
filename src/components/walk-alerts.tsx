import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { layout, softColors } from '@/constants/surfaces';
import { dryWalkAfterRain } from '@/lib/outdoor-planner';
import { localTime, type Weather } from '@/lib/weather';
import { useCollection } from './collection-provider';
import { useWeather } from './weather-provider';

const id = 'outside.dry-walk';
const mobile = Platform.OS === 'ios' || Platform.OS === 'android';
const Status = createContext('');
let queue = Promise.resolve();

async function permissions() {
  const api = await import('expo-notifications');
  if (Platform.OS === 'android') {
    await api.setNotificationChannelAsync(id, { name: 'Walk reminders', importance: api.AndroidImportance.DEFAULT });
  }
  return (await api.requestPermissionsAsync({ ios: { allowAlert: true, allowBadge: false, allowSound: false } })).granted;
}

// Serialize replacements so a slower request for the previous city cannot win.
function replaceAlert(city: string, weather: Weather | null, report: (message: string) => void) {
  queue = queue.then(async () => {
    const api = await import('expo-notifications');
    await api.cancelScheduledNotificationAsync(id);
    if (!weather) { report(''); return; }
    if (!(await api.getPermissionsAsync()).granted) {
      report('Notifications are off in your phone settings.');
      return;
    }
    const walk = dryWalkAfterRain(weather, Date.now());
    if (!walk) { report('No upcoming break in the rain to report.'); return; }
    api.setNotificationHandler({ handleNotification: async () => ({
      shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false,
    }) });
    const date = new Date(walk.start * 1000);
    const start = localTime(walk.start, weather.timezone);
    await api.scheduleNotificationAsync({
      identifier: id,
      content: { title: 'A drier spell in ' + city, body: 'The forecast looks good for a walk from ' + start + ' local time. Check the sky before heading out.' },
      trigger: { type: api.SchedulableTriggerInputTypes.DATE, date, channelId: id },
    });
    report('Next reminder · ' + city + ' at ' + start + ' local time');
  }).catch(() => report('Couldn’t update your reminder. Check notifications in phone settings.'));
}

export function WalkAlerts({ children }: { children: ReactNode }) {
  const { data: { alerts }, ready } = useCollection();
  const { city, weather, restored, stale } = useWeather();
  const [message, setMessage] = useState('');
  const enabled = mobile && ready && alerts;
  useEffect(() => {
    if (!enabled) return;
    return () => replaceAlert('', null, () => {});
  }, [enabled]);
  useEffect(() => {
    if (!enabled || !restored) return;
    let active = true;
    replaceAlert(city.name, stale ? null : weather, value => { if (active) setMessage(value); });
    return () => { active = false; };
  }, [enabled, restored, city.name, weather, stale]);
  return <Status.Provider value={enabled ? message : ''}>{children}</Status.Provider>;
}

export function WalkAlertSettings() {
  const { data: { alerts }, ready, update, error } = useCollection();
  const message = useContext(Status);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  if (!mobile) return null;
  async function toggle() {
    setNotice('');
    setBusy(true);
    try {
      if (!alerts && !await permissions()) {
        setNotice('Allow notifications in phone settings to enable reminders.');
        return;
      }
      update(data => ({ ...data, alerts: !alerts }));
    } catch { setNotice('Couldn’t enable notifications on this phone.'); }
    finally { setBusy(false); }
  }
  return <View style={styles.section}>
    <Text style={styles.title}>A walk after rain</Text>
    <Text style={styles.note}>When Outside refreshes, schedule one quiet reminder for a drier daylight walk in the next six hours. Forecasts can change while the app is closed.</Text>
    <Pressable accessibilityRole="switch" accessibilityLabel="Walk reminders" disabled={busy || !ready}
      aria-checked={alerts} accessibilityState={{ checked: alerts, busy, disabled: busy || !ready }} onPress={toggle} style={styles.button}>
      <Text style={styles.link}>{alerts ? 'Turn off reminders' : 'Enable reminders'}</Text>
    </Pressable>
    {!!(error || notice || message) && <Text accessibilityLiveRegion="polite" style={styles.note}>{error || notice || message}</Text>}
  </View>;
}
const styles = StyleSheet.create({
  section: { backgroundColor: softColors.surface, borderRadius: layout.radius, padding: layout.panelPadding, gap: 12 },
  title: { color: '#172B49', fontSize: 18, fontWeight: '600' },
  note: { color: '#4B5668', fontSize: 16, lineHeight: 24 },
  button: { backgroundColor: softColors.blue, minHeight: 50, padding: 14, alignItems: 'center', justifyContent: 'center', borderRadius: layout.radius },
  link: { fontWeight: '600', fontSize: 16, color: '#163DB5' },
});
