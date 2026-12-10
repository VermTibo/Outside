import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;
if (!url || !key) {
  throw new Error('Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY in .env.local, then restart Expo.');
}

// Expo also renders web routes on the server. Never persist a browser session
// or run a refresh timer in that shared server-side client.
const serverRender = Platform.OS === 'web' && typeof window === 'undefined';
export const supabase = createClient(url, key, {
  auth: {
    ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
    autoRefreshToken: !serverRender,
    persistSession: !serverRender,
    detectSessionInUrl: false,
    flowType: 'implicit',
  },
});
