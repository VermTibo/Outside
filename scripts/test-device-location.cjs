const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(file, dependencies, extra = {}) {
  const exports = {};
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(js, { exports, require: (name) => dependencies[name], setTimeout, clearTimeout, AbortController, URL, URLSearchParams, Response, ...extra });
  return exports;
}
function harness(getPosition, lookup = async () => ({ name: 'Antwerp', country: 'BE' })) {
  const state = [], effects = [];
  let index = 0;
  const requests = [];
  const hooks = load('src/hooks/use-device-location.ts', {
    react: { useEffectEvent: (callback) => callback, useState: (initial) => { const i = index++; if (i >= state.length) state[i] = initial; return [state[i], (value) => { state[i] = typeof value === 'function' ? value(state[i]) : value; }]; }, useEffect: (effect) => effects.push(effect) },
    'react-native': { Platform: { OS: 'web' }, AppState: { addEventListener: () => ({ remove() {} }) } },
    'expo-location': {},
    '@/lib/weather': { requestJSON: async (url, signal) => { requests.push(url); return lookup(url, signal); } },
  }, { navigator: { geolocation: { getCurrentPosition: getPosition } } });
  hooks.useDeviceLocation(true, () => {});
  const cleanup = effects[0]();
  return { state, requests, cleanup, render: (enabled) => { index = 0; return hooks.useDeviceLocation(enabled, () => {}); } };
}
const settle = () => new Promise((resolve) => setImmediate(resolve));

test('uses device coordinates, not the geocoded city centre', async () => {
  const h = harness((success) => success({ coords: { latitude: 51.219448, longitude: 4.402464 } }));
  await settle();
  assert.equal(h.state[0].latitude, 51.219);
  assert.equal(h.state[0].longitude, 4.402);
  assert.equal(h.state[0].name, 'Antwerp');
  assert.equal(h.requests[0], '/api/location?lat=51.219&lon=4.402');
  assert.equal(h.state[2], false);
  h.cleanup();
});
test('denied permission gives an actionable message without a location request', async () => {
  const h = harness((_, fail) => fail({ code: 1 }));
  await settle();
  assert.equal(h.state[0], null);
  assert.match(h.state[1], /Location access is off/);
  assert.equal(h.requests.length, 0);
  h.cleanup();
});
test('name lookup failure retains the actual coordinates', async () => {
  const h = harness((success) => success({ coords: { latitude: 0, longitude: 0 } }), async () => { throw new Error('offline'); });
  await settle();
  assert.equal(h.state[0].latitude, 0);
  assert.equal(h.state[0].name, 'Current location');
  h.cleanup();
});
test('late detection cannot override a manual selection or unmounted screen', async () => {
  let finish;
  const h = harness((success) => { finish = success; });
  h.cleanup();
  finish({ coords: { latitude: 51, longitude: 4 } });
  await settle();
  assert.equal(h.state[0], null);
  assert.equal(h.requests.length, 0);
});
test('reverse-geocoding route rejects missing and invalid coordinates', async () => {
  let calls = 0;
  const route = load('src/app/api/location+api.ts', { '@/server/openweather': { openWeather: async () => { calls++; return [{ name: 'Test', country: 'BE' }]; }, serviceError: () => Response.json({}, { status: 503 }) } });
  for (const query of ['', '?lat=&lon=4', '?lat=91&lon=4', '?lat=NaN&lon=4', '?lat=51&lon=181']) {
    assert.equal((await route.GET(new Request('https://outside.test/api/location'+query))).status, 400);
  }
  assert.equal(calls, 0);
  const valid = await route.GET(new Request('https://outside.test/api/location?lat=0&lon=0'));
  assert.equal(valid.status, 200);
  assert.equal(valid.headers.get('Cache-Control'), 'no-store');
});


test('switching off detection immediately clears the visible busy state', async () => {
  let finish;
  const h = harness((success) => { finish = success; });
  assert.equal(h.state[2], true);
  const disabled = h.render(false);
  assert.equal(disabled.locating, false);
  assert.equal(disabled.city, null);
  h.cleanup();
  finish({ coords: { latitude: 51, longitude: 4 } });
  await settle();
});

test('map embeds the forecast coordinates and remains bounded at the poles/dateline', () => {
  const { locationMapUrls } = load('src/lib/location-map.ts', {});
  for (const city of [{ latitude: 51.219, longitude: 4.402 }, { latitude: 90, longitude: 180 }, { latitude: -90, longitude: -180 }, { latitude: 0, longitude: 0 }]) {
    const urls = locationMapUrls(city);
    const embed = new URL(urls.embed);
    assert.equal(embed.searchParams.get('marker'), `${city.latitude},${city.longitude}`);
    const [west, south, east, north] = embed.searchParams.get('bbox').split(',').map(Number);
    assert.ok(west < east && south < north);
    assert.ok(west >= -180 && east <= 180 && south >= -85 && north <= 85);
    assert.ok(urls.full.includes(`mlat=${city.latitude}`));
  }
  assert.throws(() => locationMapUrls({ latitude: NaN, longitude: 4 }));
});
