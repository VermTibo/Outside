import { characterLevel, isEvening, localDay, restoreProgress, XP_REWARDS, type Progress } from '@/lib/progression';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

type ProgressContextValue = Progress & { ready: boolean; message: string; award: (kind: 'photo' | 'break' | 'quiz' | 'evening') => void };
const ProgressContext = createContext<ProgressContextValue | null>(null);
const storageKey = 'outside.progress.v1';
const initial: Progress = restoreProgress(null);

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState(initial);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');
  const current = useRef(initial);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(storageKey).then((saved) => {
      if (!active) return;
      const restored = restoreProgress(saved ? JSON.parse(saved) : null);
      current.current = restored;
      setProgress(restored);
      const serialized = JSON.stringify(restored);
      if (saved !== serialized) {
        if (saved && restored.xp === 0) setMessage('Sunny starts again at level 0.');
        writes.current = writes.current.then(() => AsyncStorage.setItem(storageKey, serialized))
          .catch(() => { if (active) setMessage('Progress updated this session, but saving failed. Reopen the app to retry.'); });
      }
    }).catch(() => { if (active) setMessage('Saved progress could not be loaded. Progress starts fresh this session.'); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, []);
  function award(kind: 'photo' | 'break' | 'quiz' | 'evening') {
    if (!ready) return;
    const day = localDay();
    if (kind === 'photo' && current.current.photoDay === day) {
      setMessage('Sky photo accepted. Today’s photo XP is already collected.');
      return;
    }
    if (kind === 'quiz' && current.current.quizDay === day) return;
    if (kind === 'evening' && (!isEvening() || current.current.eveningDay === day)) return;
    const points = XP_REWARDS[kind];
    const next = { ...current.current, xp: current.current.xp + points, photoDay: kind === 'photo' ? day : current.current.photoDay, quizDay: kind === 'quiz' ? day : current.current.quizDay, eveningDay: kind === 'evening' ? day : current.current.eveningDay };
    const levelUp = characterLevel(next.xp) > characterLevel(current.current.xp);
    current.current = next;
    setProgress(next);
    setMessage(`${levelUp ? 'Level up! ' : ''}+${points} XP for ${kind === 'photo' ? 'today’s sky photo' : kind === 'quiz' ? 'today’s sky quiz' : kind === 'evening' ? 'your evening reflection' : 'finishing your break'}.`);
    writes.current = writes.current.then(() => AsyncStorage.setItem(storageKey, JSON.stringify(next)))
      .catch(() => setMessage('XP earned this session. Saving failed, so it may be lost when the app closes.'));
  }
  return <ProgressContext.Provider value={{ ...progress, ready, message, award }}>{children}</ProgressContext.Provider>;
}
export function useProgress() {
  const progress = useContext(ProgressContext);
  if (!progress) throw new Error('ProgressProvider is missing.');
  return progress;
}
