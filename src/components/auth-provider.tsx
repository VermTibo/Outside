import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/utils/supabase';
import { authErrorMessage } from '@/lib/auth-errors';

type AuthState = { session: Session | null; ready: boolean; restoreError: string };
const AuthContext = createContext<AuthState | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ session: null, ready: false, restoreError: '' });
  useEffect(() => {
    let active = true;
    let receivedEvent = false;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      receivedEvent = true;
      setState({ session, ready: true, restoreError: '' });
    });
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active || receivedEvent) return;
      setState({ session: error ? null : data.session, ready: true, restoreError: error ? authErrorMessage(error) : '' });
    }).catch(error => {
      if (active && !receivedEvent) setState({ session: null, ready: true, restoreError: authErrorMessage(error) });
    });
    return () => { active = false; subscription.unsubscribe(); };
  }, []);
  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is missing');
  return value;
}
