import { supabase } from '@/utils/supabase';

export function profileErrorMessage(error: unknown) {
  const value = error as { code?: string; message?: string } | null;
  if (['PGRST205', 'PGRST202', '42P01', '42883'].includes(value?.code ?? '')) return 'Profile saving isn’t set up yet. Run the profile SQL in Supabase, then retry.';
  if (value?.code === '42501') return 'Your account cannot access this profile. Please log in again; if it continues, check the profile RLS policies.';
  if (/fetch|network|abort|timeout/i.test(value?.message ?? '')) return 'Couldn’t reach your profile. Check your connection and try again.';
  return value?.message || 'Your profile could not be saved. Please try again.';
}
export function cleanDisplayName(value: string) {
  const name = value.trim();
  if (Array.from(name).length < 1 || Array.from(name).length > 60) throw new Error('Your name must contain 1–60 characters.');
  return name;
}
export async function loadDisplayName(userId: string, signal: AbortSignal): Promise<string | null> {
  const { data, error } = await supabase.from('outside_profiles').select('display_name').eq('user_id', userId).abortSignal(signal).maybeSingle();
  if (error) throw error;
  return data?.display_name ?? null;
}
export async function saveDisplayName(value: string, signal: AbortSignal): Promise<string> {
  const name = cleanDisplayName(value);
  const { data, error } = await supabase.rpc('save_my_profile', { p_display_name: name }).abortSignal(signal);
  if (error) throw error;
  const profile = Array.isArray(data) ? data[0] : data;
  if (typeof profile?.display_name !== 'string') throw new Error('The server did not confirm your saved name. Please reload your profile.');
  return profile.display_name;
}
