import { useAuth } from '@/components/auth-provider';
import { confirmProgress, parseCloudProgress, progressKey, readProgressCache, visibleProgress, type ProgressCache, type RewardKind } from '@/lib/progress-sync';
import { characterLevel, isEvening, localDay, restoreProgress, XP_REWARDS, type Progress } from '@/lib/progression';
import { supabase } from '@/utils/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

type SyncStatus = 'loading' | 'saving' | 'saved' | 'offline' | 'error';
type ProgressContextValue = Progress & { ready: boolean; message: string; syncStatus: SyncStatus; retrySync: () => void; award: (kind: RewardKind) => void };
const ProgressContext = createContext<ProgressContextValue | null>(null);
const initial = restoreProgress(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const userId = session?.user.id;
  const [progress, setProgress] = useState(initial);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');
  const cache = useRef<ProgressCache | null>(null);
  const alive = useRef(false);
  const generation = useRef(0);
  const busy = useRef(false);
  const request = useRef<AbortController | null>(null);
  const writes = useRef(Promise.resolve());

  const persist = useCallback((value: ProgressCache) => {
    const serialized = JSON.stringify(value);
    const write = writes.current.catch(() => {}).then(() => AsyncStorage.setItem(progressKey(userId!), serialized));
    writes.current = write;
    return write;
  }, [userId]);

  const sync = useCallback(async () => {
    if (!userId || !alive.current || busy.current) return;
    const epoch = generation.current;
    const active = () => alive.current && generation.current === epoch;
    busy.current = true;
    let savingLocally = true;
    try {
      await writes.current.catch(() => {});
      if (!active()) return;
      setSyncStatus('saving');
      if (!cache.current) {
        const restored = await readProgressCache(AsyncStorage, userId);
        if (!active()) return;
        cache.current = restored;
        setProgress(visibleProgress(restored));
        setReady(true);
      }
      // Save before sending. Replaying a request uses the same reward IDs.
      // Keep newly queued rewards when an older server response arrives.
      do {
        savingLocally = true;
        await persist(cache.current);
        if (!active()) return;
        savingLocally = false;
        const sent = cache.current.pending.slice(0, 100);
        const controller = new AbortController();
        request.current = controller;
        const timeout = setTimeout(() => controller.abort(), 15000);
        let data: unknown;
        try {
          const result = await supabase.rpc('sync_my_progress', {
            p_expected_user_id: userId, p_events: sent, p_legacy: cache.current.legacy,
          }).abortSignal(controller.signal);
          if (result.error) throw result.error;
          data = result.data;
        } finally { clearTimeout(timeout); }
        if (!active()) return;
        cache.current = confirmProgress(cache.current, parseCloudProgress(data), sent);
        setProgress(visibleProgress(cache.current));
        savingLocally = true;
        await persist(cache.current);
      } while (active() && cache.current.pending.length);
      if (active()) setSyncStatus('saved');
    } catch (error) {
      if (!active()) return;
      setReady(true);
      const code = (error as { code?: string })?.code;
      setSyncStatus(!savingLocally && cache.current && !['PGRST202', '42501'].includes(code ?? '') ? 'offline' : 'error');
    } finally { if (active()) busy.current = false; }
  }, [userId, persist]);

  useEffect(() => {
    alive.current = true;
    const epoch = ++generation.current;
    void Promise.resolve().then(sync);
    const interval = setInterval(() => { if (AppState.currentState === 'active') void sync(); }, 60000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void sync(); });
    return () => { alive.current = false; generation.current = epoch + 1; busy.current = false; request.current?.abort(); clearInterval(interval); subscription.remove(); };
  }, [sync]);

  function award(kind: RewardKind) {
    if (!ready || !cache.current) { setMessage('Progress is still loading. Please retry in a moment.'); return; }
    const current = visibleProgress(cache.current);
    const day = localDay();
    if (kind !== 'break' && current[`${kind}Day`] === day) {
      setMessage('Today’s XP is already collected.');
      return;
    }
    if (kind === 'evening' && !isEvening()) return;
    const now = new Date();
    cache.current = { ...cache.current, pending: [...cache.current.pending, { id: randomUUID(), kind, day, occurredAt: now.toISOString(), offsetMinutes: now.getTimezoneOffset() }] };
    const next = visibleProgress(cache.current);
    setProgress(next);
    setMessage(`${characterLevel(next.xp) > characterLevel(current.xp) ? 'Level up! ' : ''}+${XP_REWARDS[kind]} XP.`);
    setSyncStatus('saving');
    void persist(cache.current).then(() => sync()).catch(() => {
      if (alive.current) { setSyncStatus('error'); setMessage('XP earned, but saving failed. Keep the app open and retry.'); }
    });
  }

  return <ProgressContext.Provider value={{ ...progress, ready, message, syncStatus, retrySync: () => { void sync(); }, award }}>{children}</ProgressContext.Provider>;
}
export function useProgress() {
  const progress = useContext(ProgressContext);
  if (!progress) throw new Error('ProgressProvider is missing.');
  return progress;
}
