const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
const cache = {};
function load(name) {
  if (cache[name]) return cache[name];
  const exports = cache[name] = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(`src/lib/${name}.ts`, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, require: path => load(path.replace('./', '')), Intl, Date });
  return exports;
}
const { restoreWeatherSnapshot } = load('weather-storage');
const now = Date.now();
const city = { id: 'test', name: 'Brussels', country: 'BE', latitude: 50.85, longitude: 4.35 };
const hour = { time: now / 1000, temperature: 12, rain: null, rainAmount: 0.1, wind: 10, code: 804, daylight: true };
const report = { source: 'MET Norway', sourceUrl: 'https://www.met.no/', observed: false, timezone: 'Europe/Brussels', intervalHours: 1, fetchedAt: now, current: { ...hour, feels: null }, hours: [hour], sun: null };
const restore = weather => restoreWeatherSnapshot(JSON.stringify({ city, weather }));
test('complete weather snapshots restore, including missing precipitation and polar sun events', () => {
  assert.equal(restore(report).weather.current.temperature, 12);
  const polar = { ...report, timezone: 'UTC:19800', hours: [{ ...hour, rainAmount: null }], sun: { sunrise: null, sunset: null } };
  assert.equal(restore(polar).weather.timezone, 'UTC:19800');
});
test('incomplete or corrupt reports preserve the selected city while discarding weather', () => {
  for (const change of [
    { hours: [{ ...hour, rain: undefined }] }, { hours: [{ ...hour, rainAmount: undefined }] }, { hours: [null] },
    { hours: [{ ...hour, rain: 101 }] }, { hours: [{ ...hour, periodStart: 2000, periodEnd: 1000 }] },
    { current: { ...report.current, wind: undefined } }, { current: { ...report.current, feels: 'cold' } },
    { intervalHours: 0 }, { timezone: 'UTC:999999' }, { timezone: 'Invalid/Zone' }, { sun: {} },
    { sourceUrl: null }, { sunError: {} }, { fetchedAt: now - 86400001 }, { fetchedAt: now + 120000 },
  ]) {
    const restored = restore({ ...report, ...change });
    assert.equal(restored.city.name, 'Brussels'); assert.equal(restored.weather, null, JSON.stringify(change));
  }
});
test('invalid saved cities and malformed JSON safely fall back to the default city', () => {
  for (const raw of [null, 'bad', 'null', '{}', JSON.stringify({ city: { ...city, latitude: 100 }, weather: report })]) assert.equal(restoreWeatherSnapshot(raw), null);
});
