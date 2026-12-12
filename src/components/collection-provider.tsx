import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { empty, restoreCollection, type Collection } from '@/lib/collection';
import { useAuth } from './auth-provider';

type Change = (previous: Collection) => Collection;
type Store = { data: Collection; ready: boolean; error: string; update: (change: Change) => void };
const CollectionContext = createContext<Store | null>(null);

// The authenticated layout remounts this provider whenever the account changes.
export function CollectionProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const key = session && 'outside.collection.v1.' + session.user.id;
  const [data, setData] = useState(empty);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const current = useRef<Collection | null>(null);
  const writes = useRef(Promise.resolve());
  useEffect(() => {
    if (!key) return;
    let active = true;
    AsyncStorage.getItem(key).then(raw => {
      if (!active) return;
      current.current = restoreCollection(raw);
      setData(current.current);
      setReady(true);
    }).catch(() => { if (active) setError('Couldn’t load your saved items. Reopen Outside to retry.'); });
    return () => { active = false; };
  }, [key]);
  const update = useCallback((change: Change) => {
    if (!key || !current.current) return;
    const next = change(current.current);
    if (next === current.current) return;
    current.current = next;
    setData(next);
    writes.current = writes.current.then(() => AsyncStorage.setItem(key, JSON.stringify(next)))
      .then(() => setError('')).catch(() => setError('Couldn’t save your changes on this device.'));
  }, [key]);
  return <CollectionContext.Provider value={{ data, ready, error, update }}>{children}</CollectionContext.Provider>;
}

export function useCollection() {
  const store = useContext(CollectionContext);
  if (!store) throw Error('Missing CollectionProvider');
  return store;
}
