import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { resolveTimeZone, restoreTimeZone } from '@/lib/timezones';

const key = 'outside.time-zone.v1';
export function useTimeZone(location?: string) {
  const [timeZonePreference, setPreference] = useState('location');
  const [timeZoneReady, setReady] = useState(false);
  const [timeZoneMessage, setMessage] = useState('');
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(key).then(value => { if (active) setPreference(restoreTimeZone(value)); })
      .catch(() => { if (active) setMessage('Could not restore your time zone. Using location time.'); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  function setTimeZone(value: string) {
    if (!timeZoneReady) return;
    const preference = restoreTimeZone(value);
    setPreference(preference); setMessage('');
    writes.current = writes.current.then(() => AsyncStorage.setItem(key, preference))
      .catch(() => setMessage('Time zone changed for this session, but could not be saved.'));
  }
  return { timeZonePreference, timeZoneReady, timeZoneMessage, setTimeZone, displayTimezone: resolveTimeZone(timeZonePreference, location) };
}
