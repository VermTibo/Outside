const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, dependencies) {
  const exports = {};
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  vm.runInNewContext(js, { exports, require: name => dependencies[name] });
  return exports;
}
const { authErrorMessage } = load('src/lib/auth-errors.ts', {});
function harness(sessionRequest) {
  let state, effect, callback, unsubscribed = false;
  const { AuthProvider } = load('src/components/auth-provider.tsx', {
    react: { createContext: () => ({ Provider: 'Provider' }), useState: initial => { state = initial; return [state, next => { state = next; }]; }, useEffect: fn => { effect = fn; } },
    'react/jsx-runtime': { jsx: () => null },
    '@/utils/supabase': { supabase: { auth: { getSession: () => sessionRequest, onAuthStateChange: fn => { callback = fn; return { data: { subscription: { unsubscribe: () => { unsubscribed = true; } } } }; } } } },
    '@/lib/auth-errors': { authErrorMessage },
  });
  AuthProvider({ children: null });
  const cleanup = effect();
  return { state: () => state, event: (name, session) => callback(name, session), cleanup, unsubscribed: () => unsubscribed };
}
const settle = () => new Promise(resolve => setImmediate(resolve));
test('restores a persisted session before opening the app', async () => {
  const session = { user: { id: 'returning-user' } };
  const h = harness(Promise.resolve({ data: { session }, error: null }));
  assert.equal(h.state().ready, false);
  await settle();
  assert.equal(h.state().session, session);
  assert.equal(h.state().ready, true);
  h.cleanup();
});
test('sign-out wins over a delayed saved-session response', async () => {
  let resolve;
  const h = harness(new Promise(r => { resolve = r; }));
  h.event('SIGNED_OUT', null);
  resolve({ data: { session: { user: { id: 'old-user' } } }, error: null });
  await settle();
  assert.equal(h.state().session, null);
  assert.equal(h.state().ready, true);
  h.cleanup();
});
test('login and token refresh update the session; cleanup ignores late events', async () => {
  const h = harness(Promise.resolve({ data: { session: null }, error: null }));
  await settle();
  const session = { user: { id: 'new-user' } };
  h.event('SIGNED_IN', session);
  assert.equal(h.state().session, session);
  const refreshed = { ...session, access_token: 'test-token' };
  h.event('TOKEN_REFRESHED', refreshed);
  assert.equal(h.state().session, refreshed);
  h.cleanup();
  h.event('SIGNED_OUT', null);
  assert.equal(h.state().session, refreshed);
  assert.equal(h.unsubscribed(), true);
});
test('restore errors stop loading and expose a useful message', async () => {
  const h = harness(Promise.reject(new Error('Failed to fetch')));
  await settle();
  assert.equal(h.state().ready, true);
  assert.equal(h.state().session, null);
  assert.match(h.state().restoreError, /internet connection/);
  h.cleanup();
});
test('login failures and confirmation requirements have clear messages', () => {
  assert.match(authErrorMessage({ code: 'invalid_credentials' }), /don’t match/);
  assert.match(authErrorMessage({ code: 'email_not_confirmed' }), /confirm your email/);
  assert.match(authErrorMessage({ code: 'over_request_rate_limit' }), /wait a few minutes/);
  assert.match(authErrorMessage({ status: 503 }), /temporarily unavailable/);
});
