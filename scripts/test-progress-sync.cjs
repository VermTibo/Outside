const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(path, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(path, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    { exports, require: name => dependencies[name], Date, Set, Promise, setTimeout, clearTimeout, setInterval, clearInterval, AbortController });
  return exports;
}
const progression = load('src/lib/progression.ts');
const api = load('src/lib/progress-sync.ts', { './progression': progression });
const initial = progression.restoreProgress(null);
const reward = (id, kind = 'photo', day = '2026-11-10') => ({ id, kind, day, occurredAt: '2026-12-10T09:00:00Z', offsetMinutes: -60 });
const cache = (pending = []) => ({ version: 1, confirmed: initial, legacy: null, pending });
function storage(values = {}) {
  const data = new Map(Object.entries(values));
  return { data, getItem: async key => data.get(key) ?? null, setItem: async (key, value) => { data.set(key, value); } };
}
test('imports previous XP once and keeps two accounts separate on one device', async () => {
  const local = storage({ 'outside.progress.v1': JSON.stringify({ ...initial, xp: 180, photoDay: '2026-11-10' }) });
  const first = await api.readProgressCache(local, 'first');
  assert.equal(first.legacy.xp, 180);
  assert.equal(api.visibleProgress(first).xp, 180);
  const second = await api.readProgressCache(local, 'second');
  assert.equal(second.legacy, null);
  assert.equal(api.visibleProgress(second).xp, 0);
  assert.equal((await api.readProgressCache(local, 'first')).confirmed.xp, 180);
});
test('does not overwrite damaged or unreadable local progress', async () => {
  const local = storage({ [api.progressKey('first')]: '{broken' });
  await assert.rejects(api.readProgressCache(local, 'first'));
  assert.equal(local.data.get(api.progressKey('first')), '{broken');
});
test('pending rewards survive reopening and daily duplicates do not inflate XP', async () => {
  const pending = [reward('a'), reward('b'), reward('c', 'quiz'), reward('d', 'break'), reward('e', 'break')];
  const local = storage({ [api.progressKey('first')]: JSON.stringify(cache(pending)) });
  const restored = await api.readProgressCache(local, 'first');
  assert.equal(restored.pending.length, 5);
  assert.equal(api.visibleProgress(restored).xp, 120);
});
test('old sync replies preserve rewards earned while the request was in flight', () => {
  const photo = reward('a'), quiz = reward('b', 'quiz');
  const merged = api.confirmProgress(cache([photo, quiz]), { ...initial, xp: 40, photoDay: photo.day }, [photo]);
  assert.equal(merged.pending.length, 1);
  assert.equal(merged.pending[0].id, 'b');
  assert.equal(api.visibleProgress(merged).xp, 60);
});
test('cloud confirmation can reconcile the same daily reward from another device', () => {
  const local = { ...cache([reward('a')]), confirmed: { ...initial, xp: 40, photoDay: '2026-11-10' } };
  assert.equal(api.visibleProgress(local).xp, 40);
});
test('out-of-order offline days keep the latest reward date, including month changes', () => {
  const local = cache([reward('a', 'photo', '2026-10-1'), reward('b', 'photo', '2026-9-30')]);
  assert.equal(api.visibleProgress(local).photoDay, '2026-10-1');
  assert.equal(api.visibleProgress(local).xp, 80);
});
test('invalid server responses never acknowledge queued XP', () => {
  for (const value of [null, {}, { ...initial, xp: -1 }, { ...initial, xp: 1.5 }, { ...initial, xp: '60' }]) assert.throws(() => api.parseCloudProgress(value));
  assert.equal(api.parseCloudProgress({ ...initial, xp: 60 }).xp, 60);
});

const settle = () => new Promise(resolve => setImmediate(resolve));
function providerHarness(rpc, local = storage()) {
  const values = [], refs = [], effects = [];
  let valueIndex = 0, refIndex = 0, context, uuid = 0, appStateListener;
  const react = {
    createContext: () => ({ Provider: 'Provider' }), useContext: () => context,
    useState: initial => { const i = valueIndex++; if (!(i in values)) values[i] = initial; return [values[i], next => { values[i] = next; }]; },
    useRef: initial => { const i = refIndex++; if (!(i in refs)) refs[i] = { current: initial }; return refs[i]; },
    useCallback: fn => fn, useEffect: fn => effects.push(fn),
  };
  const provider = load('src/components/progress-provider.tsx', {
    react, 'react/jsx-runtime': { jsx: (_, props) => { context = props.value; } },
    '@/components/auth-provider': { useAuth: () => ({ session: { user: { id: 'first' } } }) },
    '@/lib/progression': progression, '@/lib/progress-sync': api,
    '@/utils/supabase': { supabase: { rpc: (name, args) => ({ abortSignal: signal => rpc(name, args, signal) }) } },
    '@react-native-async-storage/async-storage': { __esModule: true, default: local }, 'expo-crypto': { randomUUID: () => `reward-${++uuid}` },
    'react-native': { AppState: { currentState: 'active', addEventListener: (_, listener) => { appStateListener = listener; return { remove() {} }; } } },
  });
  const render = () => { valueIndex = 0; refIndex = 0; provider.ProgressProvider({ children: null }); return context; };
  render(); const cleanup = effects[0]();
  return { render, cleanup, local, resume: () => appStateListener('active') };
}
test('offline earnings persist, retry uses the same IDs, and server success clears the queue', async () => {
  let online = false;
  const calls = [];
  const h = providerHarness(async (_, args) => {
    calls.push(args);
    if (!online) throw new Error('offline');
    return { data: { ...initial, xp: args.p_events.length * 30 }, error: null };
  });
  try {
    await settle();
    assert.equal(h.render().ready, true);
    h.render().award('break');
    await settle();
    const stored = JSON.parse(h.local.data.get(api.progressKey('first')));
    assert.equal(stored.pending.length, 1);
    assert.equal(h.render().xp, 30);
    online = true;
    h.render().retrySync(); await settle();
    assert.equal(h.render().syncStatus, 'saved');
    assert.equal(h.render().xp, 30);
    assert.equal(calls.at(-1).p_events[0].id, stored.pending[0].id);
    assert.equal(calls.at(-1).p_expected_user_id, 'first');
    assert.equal(JSON.parse(h.local.data.get(api.progressKey('first'))).pending.length, 0);
  } finally { h.cleanup(); }
});
test('an in-flight reply after sign-out cannot replace the account cache', async () => {
  let finish;
  const h = providerHarness(() => new Promise(resolve => { finish = resolve; }));
  await settle();
  const saved = h.local.data.get(api.progressKey('first'));
  h.cleanup();
  finish({ data: { ...initial, xp: 600 }, error: null });
  await settle();
  assert.equal(h.local.data.get(api.progressKey('first')), saved);
});


test('photo and quiz reach level one and survive a fresh app launch without duplicate daily XP', async () => {
  let cloud = { ...initial };
  const seen = new Set();
  const rpc = async (_, args) => {
    for (const event of args.p_events) {
      if (seen.has(event.id)) continue;
      seen.add(event.id);
      if (cloud[`${event.kind}Day`] === event.day) continue;
      cloud = { ...cloud, xp: cloud.xp + progression.XP_REWARDS[event.kind], [`${event.kind}Day`]: event.day };
    }
    return { data: cloud, error: null };
  };
  const local = storage();
  const first = providerHarness(rpc, local);
  try {
    await settle(); first.render().award('photo'); await settle();
    first.render().award('quiz'); await settle();
    assert.equal(first.render().xp, 60);
    assert.equal(first.render().syncStatus, 'saved');
  } finally { first.cleanup(); }
  const reopened = providerHarness(rpc, local);
  try {
    await settle();
    assert.equal(reopened.render().xp, 60);
    assert.equal(progression.characterLevel(reopened.render().xp), 1);
    reopened.render().award('photo'); reopened.render().award('quiz'); await settle();
    assert.equal(reopened.render().xp, 60);
    assert.equal(JSON.parse(local.data.get(api.progressKey('first'))).pending.length, 0);
  } finally { reopened.cleanup(); }
});
test('returning to the foreground saves an offline reward without earning it twice', async () => {
  let online = false;
  const h = providerHarness(async (_, args) => {
    if (!online) throw new Error('offline');
    return { data: { ...initial, xp: 40, photoDay: args.p_events[0]?.day ?? progression.localDay() }, error: null };
  });
  try {
    await settle(); h.render().award('photo'); await settle();
    assert.equal(h.render().syncStatus, 'offline');
    assert.equal(h.render().xp, 40);
    online = true; h.resume(); await settle();
    assert.equal(h.render().syncStatus, 'saved');
    h.render().award('photo'); await settle();
    assert.equal(h.render().xp, 40);
    assert.equal(JSON.parse(h.local.data.get(api.progressKey('first'))).pending.length, 0);
  } finally { h.cleanup(); }
});
