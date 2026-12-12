const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const settle = () => new Promise(resolve => setImmediate(resolve));
function harness(searchCities, local = new Map()) {
  const states = [], refs = [], effects = [];
  let si = 0, ri = 0, context, dismissed = 0;
  const react = {
    createContext: () => ({ Provider: 'Provider' }), useContext: () => context,
    useState(initial) { const i = si++; if (!(i in states)) states[i] = typeof initial === 'function' ? initial() : initial; return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
    useRef(initial) { const i = ri++; if (!(i in refs)) refs[i] = { current: initial }; return refs[i]; },
    useEffect: fn => effects.push(fn),
  };
  const dependencies = {
    react, 'react/jsx-runtime': { jsx: (_, props) => { context = props.value; } },
    'react-native': { Keyboard: { dismiss: () => dismissed++ }, AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) } },
    '@react-native-async-storage/async-storage': { __esModule: true, default: { getItem: async key => local.get(key) ?? null, setItem: async (key, value) => { local.set(key, value); } } },
    '@/components/progress-provider': { useProgress: () => ({ xp: 0 }) },
    '@/hooks/use-device-location': { useDeviceLocation: () => ({ retry() {} }) },
    '@/hooks/use-time-zone': { useTimeZone: () => ({ displayTimezone: 'Europe/Brussels' }) },
    '@/lib/timezones': {}, '@/lib/progression': { characterLevel: () => 0, localDay: () => '2026-12-12' },
    '@/lib/weather-storage': { restoreWeatherSnapshot: raw => raw ? JSON.parse(raw) : null },
    '@/lib/weather': { BRUSSELS: { name: 'Brussels', latitude: 50.85, longitude: 4.35, country: 'BE' }, searchCities, findBreak: () => undefined, upcomingHours: () => [] },
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/components/weather-provider.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    { exports, require: name => dependencies[name], Date, Error, AbortController, setTimeout, clearTimeout, setInterval, clearInterval });
  function render() { si = 0; ri = 0; exports.WeatherProvider({ children: null }); return context; }
  render(); const cleanup = effects.map(fn => fn()).filter(Boolean);
  return { render, local, get dismissed() { return dismissed; }, cleanup: () => cleanup.forEach(fn => fn()) };
}
const antwerp = { id: 'a', name: 'Antwerp', country: 'BE', latitude: 51.219, longitude: 4.403 };
test('short queries and empty/error responses have actionable feedback', async () => {
  let calls = 0, fail = false;
  const h = harness(async () => { calls++; if (fail) throw new Error('Search offline'); return []; });
  try {
    await settle(); h.render().updateQuery('a'); await h.render().search();
    assert.equal(calls, 0); assert.match(h.render().searchMessage, /two letters/);
    h.render().updateQuery('unknown'); await h.render().search();
    assert.match(h.render().searchMessage, /No matching cities/);
    fail = true; await h.render().search();
    assert.equal(h.render().searchMessage, 'Search offline');
    assert.equal(h.render().searching, false);
  } finally { h.cleanup(); }
});
test('editing the query prevents an older response from replacing new results', async () => {
  const pending = [];
  const h = harness((query, signal) => new Promise(resolve => pending.push({ query, signal, resolve })));
  try {
    await settle(); h.render().updateQuery('Ant'); const old = h.render().search();
    h.render().updateQuery('Bru'); const next = h.render().search();
    assert.equal(pending[0].signal.aborted, true);
    pending[1].resolve([{ ...antwerp, name: 'Brussels' }]); await next;
    pending[0].resolve([antwerp]); await old;
    assert.equal(h.render().results[0].name, 'Brussels');
  } finally { h.cleanup(); }
});
test('choosing a city closes search, dismisses the keyboard and persists across a fresh launch', async () => {
  const local = new Map(); const h = harness(async () => [antwerp], local);
  try {
    await settle(); h.render().setShowSearch(true); h.render().updateQuery('Antwerp');
    await h.render().search(); h.render().chooseCity(h.render().results[0]); await settle();
    assert.equal(h.render().city.name, 'Antwerp');
    assert.equal(h.render().automaticLocation, false);
    assert.equal(h.render().showSearch, false);
    assert.equal(h.render().query, '');
    assert.equal(h.render().results.length, 0);
    assert.equal(h.dismissed, 1);
    assert.equal(local.get('outside.location-mode.v1'), 'manual');
  } finally { h.cleanup(); }
  const reopened = harness(async () => [], local);
  try { await settle(); assert.equal(reopened.render().city.name, 'Antwerp'); assert.equal(reopened.render().automaticLocation, false); }
  finally { reopened.cleanup(); }
});

test('city results keep distinct places at the same coordinates and remove exact duplicates', async () => {
  const exports = {};
  const village = { name: 'Village of Antwerp', country: 'US', state: 'New York', lat: 44.199436, lon: -75.60688 };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/app/api/cities+api.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText,
    { exports, URL, URLSearchParams, Response, require: () => ({ openWeather: async () => [village, { ...village, name: 'Town of Antwerp' }, { ...village }], serviceError: error => { throw error; } }) });
  const response = await exports.GET(new Request('https://outside.test/api/cities?q=Antwerp'));
  const cities = await response.json();
  assert.equal(response.status, 200);
  assert.equal(cities.length, 2);
  assert.equal(new Set(cities.map(city => city.id)).size, 2);
  assert.deepEqual(cities.map(city => city.name), ['Village of Antwerp', 'Town of Antwerp']);
});
