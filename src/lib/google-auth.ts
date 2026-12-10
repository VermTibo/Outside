import { makeRedirectUri } from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '@/utils/supabase';
import { tokensFromRedirect } from './oauth-callback';

export function googleRedirectUri() {
  return makeRedirectUri({ scheme: 'myapp', path: 'auth/callback' });
}

export async function prepareGoogleSignIn() {
  const redirectTo = googleRedirectUri();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;
  if (!data.url) throw new Error('Google login could not be started. Please try again.');
  return { url: data.url, redirectTo };
}

// Android can deliver the same redirect to both the browser promise and Router.
let pending: { url: string; promise: Promise<void> } | undefined;
export function finishGoogleSignIn(url: string, redirectTo = googleRedirectUri()): Promise<void> {
  if (pending?.url === url) return pending.promise;
  const promise = (async () => {
    const tokens = tokensFromRedirect(url, redirectTo);
    const { data, error } = await supabase.auth.setSession(tokens);
    if (error) throw error;
    if (!data.session) throw new Error('Your Google session could not be saved. Please try again.');
  })();
  pending = { url, promise };
  // Keep the completed promise briefly so duplicate deep-link events are harmless.
  void promise.then(() => {
    setTimeout(() => { if (pending?.promise === promise) pending = undefined; }, 30000);
  }, () => { if (pending?.promise === promise) pending = undefined; });
  return promise;
}

export async function openGoogleSignIn(prepared: Awaited<ReturnType<typeof prepareGoogleSignIn>>) {
  // Called directly from the button after preparation, preserving browser user activation.
  const result = await WebBrowser.openAuthSessionAsync(prepared.url, prepared.redirectTo);
  if (result.type === 'success') {
    await finishGoogleSignIn(result.url, prepared.redirectTo);
    return true;
  }
  return false;
}
