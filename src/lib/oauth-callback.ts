/** Read Supabase's implicit-flow tokens without logging or displaying the URL. */
export function tokensFromRedirect(rawUrl: string, expectedRedirect: string) {
  let url: URL, expected: URL;
  try { url = new URL(rawUrl); expected = new URL(expectedRedirect); }
  catch { throw new Error('The Google login response could not be read. Please try again.'); }
  if (url.protocol !== expected.protocol || url.host !== expected.host || url.pathname !== expected.pathname) {
    throw new Error('Google returned to an unexpected address. Please start login again.');
  }
  const fragment = new URLSearchParams(url.hash.slice(1));
  const get = (name: string) => fragment.get(name) ?? url.searchParams.get(name);
  if (get('error') || get('error_code')) {
    if (get('error') === 'access_denied' || get('error_code') === 'access_denied') throw new Error('Google sign-in was cancelled or permission was declined. Please try again.');
    throw new Error('Google could not complete sign-in. Please try again or use your email and password.');
  }
  const access_token = get('access_token'), refresh_token = get('refresh_token');
  if (!access_token?.trim() || !refresh_token?.trim()) throw new Error('Google did not return a complete session. Please try signing in again.');
  return { access_token, refresh_token };
}
