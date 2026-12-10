import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import { supabase } from '@/utils/supabase';

/** Register once at the app root; browsers manage visibility themselves. */
export function SupabaseLifecycle() {
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const update = (state: string | null | undefined) => {
      if (state === 'active') void supabase.auth.startAutoRefresh();
      else void supabase.auth.stopAutoRefresh();
    };
    update(AppState.currentState);
    const subscription = AppState.addEventListener('change', update);
    return () => {
      subscription.remove();
      void supabase.auth.stopAutoRefresh();
    };
  }, []);
  return null;
}
