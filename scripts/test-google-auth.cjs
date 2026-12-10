const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, require: name => dependencies[name], URL, URLSearchParams, setTimeout: () => 0 });
  return exports;
}
const parser = load('src/lib/oauth-callback.ts');
const native = 'myapp://auth/callback';
const callback = native + '#access_token=test-access&refresh_token=test-refresh';
function harness(result = { type: 'success', url: callback }, error = null) {
  const calls = [];
  const auth = load('src/lib/google-auth.ts', {
    'expo-auth-session': { makeRedirectUri: options => { assert.equal(options.scheme, 'myapp'); assert.equal(options.path, 'auth/callback'); return native; } },
    'expo-web-browser': { openAuthSessionAsync: async (url, redirect) => { calls.push({ browser: url, redirect }); return result; } },
    '@/utils/supabase': { supabase: { auth: {
      signInWithOAuth: async options => { calls.push(options); return { data: { url: 'https://example.supabase.co/auth/v1/authorize?provider=google' }, error }; },
      setSession: async tokens => { calls.push({ tokens }); return { data: { session: { user: { id: 'google-user' } } }, error }; },
    } } },
    './oauth-callback': parser,
  });
  return { auth, calls };
}
test('reads native fragment and web query tokens', () => {
  assert.equal(parser.tokensFromRedirect(callback, native).access_token, 'test-access');
  const web = 'http://localhost:8081/auth/callback';
  assert.equal(parser.tokensFromRedirect(web + '?access_token=a&refresh_token=r', web).refresh_token, 'r');
});
test('rejects wrong callback destinations, incomplete tokens and provider errors', () => {
  assert.throws(() => parser.tokensFromRedirect(callback.replace('myapp:', 'other:'), native), /unexpected address/);
  assert.throws(() => parser.tokensFromRedirect(native + '#access_token=a', native), /complete session/);
  assert.throws(() => parser.tokensFromRedirect(native + '#error=access_denied', native), /cancelled/);
  assert.throws(() => parser.tokensFromRedirect('not a URL', native), /could not be read/);
});
test('prepares Google then opens browser and saves the returned session', async () => {
  const { auth, calls } = harness();
  const prepared = await auth.prepareGoogleSignIn();
  assert.equal(calls[0].provider, 'google');
  assert.equal(calls[0].options.skipBrowserRedirect, true);
  assert.equal(calls[0].options.redirectTo, native);
  assert.equal(await auth.openGoogleSignIn(prepared), true);
  assert.equal(calls[2].tokens.access_token, 'test-access');
  assert.equal(calls[2].tokens.refresh_token, 'test-refresh');
});
test('cancelling never sets a session', async () => {
  const { auth, calls } = harness({ type: 'cancel' });
  assert.equal(await auth.openGoogleSignIn(await auth.prepareGoogleSignIn()), false);
  assert.equal(calls.filter(call => call.tokens).length, 0);
});
test('deduplicates browser and Router callbacks', async () => {
  const { auth, calls } = harness();
  await Promise.all([auth.finishGoogleSignIn(callback), auth.finishGoogleSignIn(callback)]);
  assert.equal(calls.filter(call => call.tokens).length, 1);
});
test('propagates OAuth setup and session-save failures', async () => {
  const { auth } = harness(undefined, new Error('Service unavailable'));
  await assert.rejects(auth.prepareGoogleSignIn(), /Service unavailable/);
  await assert.rejects(auth.finishGoogleSignIn(callback), /Service unavailable/);
});
