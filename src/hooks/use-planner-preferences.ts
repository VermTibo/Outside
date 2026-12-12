import { useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_PLANNER, restorePlannerPreferences, type PlannerPreferences } from '@/lib/planner-preferences';

const key = 'outside.planner.v1';
// A reopened screen waits for any earlier save before restoring its choices.
let writes = Promise.resolve();
export function usePlannerPreferences() {
  const [preferences, setPreferences] = useState(DEFAULT_PLANNER);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const current = useRef(DEFAULT_PLANNER);
  const mounted = useRef(false);
  const revision = useRef(0);
  useEffect(() => {
    let active = true;
    mounted.current = true;
    void writes.then(() => AsyncStorage.getItem(key)).then(raw => {
      if (!active) return;
      current.current = restorePlannerPreferences(raw);
      setPreferences(current.current);
    }).catch(() => {
      if (active) setMessage('Could not restore your choices. You can still plan an outing.');
    }).finally(() => { if (active) setReady(true); });
    return () => { active = false; mounted.current = false; };
  }, []);

  function update(patch: Partial<PlannerPreferences>) {
    if (!ready) return;
    const next = restorePlannerPreferences(JSON.stringify({ ...current.current, ...patch }));
    current.current = next;
    setPreferences(next);
    setMessage('');
    const version = ++revision.current;
    writes = writes.then(() => AsyncStorage.setItem(key, JSON.stringify(next))).catch(() => {
      if (mounted.current && revision.current === version) setMessage('Choices changed, but could not be saved for next time.');
    });
  }
  return { ...preferences, ready, message, update };
}
