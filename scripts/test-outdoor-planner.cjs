const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const exported = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/outdoor-planner.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: exported });
const { dryWalkAfterRain } = exported;
test('walk alerts follow rain, skip active periods, stale data and distant forecasts', () => {
  const now = 1000000;
  const dry = { time: 4600, temperature: 16, wind: 10, rain: 5, rainAmount: 0, daylight: true, code: 802 };
  const rain = { ...dry, time: 1000, code: 500, rain: 80 };
  const weather = { fetchedAt: now, current: { code: 800, time: 1000 }, hours: [rain, dry], intervalHours: 1 };
  assert.equal(dryWalkAfterRain(weather, now).start, 4600);
  assert.equal(dryWalkAfterRain({ ...weather, hours: [dry] }, now), undefined);
  assert.equal(dryWalkAfterRain({ ...weather, hours: [rain, { ...dry, time: 25000 }] }, now), undefined);
  assert.equal(dryWalkAfterRain({ ...weather, hours: [rain, { ...dry, daylight: false }] }, now), undefined);
  assert.equal(dryWalkAfterRain({ ...weather, fetchedAt: now - 1900000 }, now), undefined);
  assert.equal(dryWalkAfterRain({ ...weather, current: rain, hours: [dry] }, now).start, 4600);
});
const { outdoorWindows, packingAdvice } = exported;
const hour = { time: 1000, temperature: 18, wind: 10, rain: 10, rainAmount: 0, daylight: true, code: 800 };
test('excludes dark, severe, hot, windy and missing precipitation periods', () => {
  for (const change of [{ daylight: false }, { code: 211 }, { temperature: 35 }, { wind: 40 }, { rain: null, rainAmount: null }]) {
    assert.equal(outdoorWindows([{ ...hour, ...change }], 'Walk').length, 0);
  }
});
test('cycling applies a lower wind limit than walking', () => {
  const windy = { ...hour, wind: 23 };
  assert.equal(outdoorWindows([windy], 'Walk').length, 1);
  assert.equal(outdoorWindows([windy], 'Cycle').length, 0);
});
test('uses precipitation amount when probability is unavailable', () => {
  assert.equal(outdoorWindows([{ ...hour, rain: null, rainAmount: 0.1 }], 'Walk').length, 1);
  assert.equal(outdoorWindows([{ ...hour, rain: null, rainAmount: 2 }], 'Walk').length, 0);
});
test('ranks mild dry periods first and resolves equal scores chronologically', () => {
  const hours = [{ ...hour, time: 3000, rain: 20 }, { ...hour, time: 2000 }, hour];
  assert.equal(outdoorWindows(hours, 'Walk')[0].time, 1000);
  assert.equal(hours[0].time, 3000);
});
test('packing advice responds to activity and temperature', () => {
  assert.ok(packingAdvice({ ...hour, temperature: 8 }, 'Cycle').some(x => x.includes('warm')));
  assert.ok(packingAdvice(hour, 'Cycle').some(x => x.includes('helmet')));
});
const { planWindows, plannerExplanation } = exported;
const now = 1800000000000;
const start = now / 1000;
const report = (hours, extra = {}) => ({ hours, fetchedAt: now, intervalHours: 3, sun: null, ...extra });
const period = { ...hour, time: start + 3600, periodStart: start - 3600, periodEnd: start + 3600 };
test('outdoor summary ranks suitable periods within twelve hours and clips the horizon', () => {
  const later = { ...period, time: start + 11 * 3600, periodStart: start + 11 * 3600, periodEnd: start + 14 * 3600, rain: 0 };
  const best = exported.bestOutdoorWindow(report([period, later]), now);
  assert.equal(best.hour.time, later.time);
  assert.equal(best.end, start + 12 * 3600);
  assert.equal(exported.bestOutdoorWindow(report([{ ...later, periodStart: start + 12 * 3600 }]), now), undefined);
  assert.equal(exported.bestOutdoorWindow(report([{ ...later, periodStart: start + 12 * 3600 - 60 }]), now), undefined);
});
test('outdoor summary never recommends stale, dark, unknown-rain or too-short periods', () => {
  assert.equal(exported.bestOutdoorWindow(report([period], { fetchedAt: now - 31 * 60000 }), now), undefined);
  for (const change of [{ daylight: false }, { rain: null, rainAmount: null }, { periodEnd: start + 1799 }]) {
    assert.equal(exported.bestOutdoorWindow(report([{ ...period, ...change }]), now), undefined);
  }
});
test('clips elapsed time and requires room for the whole outing', () => {
  const weather = report([period]);
  assert.equal(planWindows(weather, 'Walk', 30, now)[0].start, start);
  assert.equal(planWindows(weather, 'Walk', 60, now + 60000).length, 0);
  assert.equal(planWindows(report([{ ...period, periodEnd: start }]), 'Walk', 15, now).length, 0);
});
test('clips to sunset and rejects outings after sunset', () => {
  const weather = report([period], { sun: { sunrise: start - 20000, sunset: start + 1200 } });
  assert.equal(planWindows(weather, 'Walk', 15, now)[0].end, start + 1200);
  assert.equal(planWindows(weather, 'Walk', 30, now).length, 0);
  assert.equal(planWindows(weather, 'Walk', 15, now + 1300000).length, 0);
});
test('rejects stale reports, contradictory rain amounts and invalid values', () => {
  assert.equal(planWindows(report([period], { fetchedAt: now - 31 * 60000 }), 'Walk', 15, now).length, 0);
  for (const change of [{ rain: -1 }, { rain: NaN }, { rainAmount: 4 }, { rainAmount: -1 }]) {
    assert.equal(outdoorWindows([{ ...hour, ...change }], 'Walk').length, 0);
  }
});
test('includes next-day periods within 24 hours and explains missing daylight', () => {
  assert.equal(planWindows(report([{ ...period, periodStart: start + 20 * 3600, periodEnd: start + 23 * 3600 }]), 'Walk', 60, now).length, 1);
  assert.equal(planWindows(report([{ ...period, periodStart: start + 25 * 3600, periodEnd: start + 28 * 3600 }]), 'Walk', 60, now).length, 0);
  assert.match(plannerExplanation([{ ...hour, daylight: false }], 'Walk'), /No daylight/);
});
test('supports cold outings below five degrees with matching clothing advice', () => {
  for (const temperature of [4, 0, -5, -10]) {
    assert.equal(outdoorWindows([{ ...hour, temperature }], 'Walk').length, 1);
    assert.ok(packingAdvice({ ...hour, temperature }, 'Walk').some(tip => tip.includes('gloves')));
  }
  assert.ok(packingAdvice({ ...hour, temperature: 0 }, 'Cycle').some(tip => tip.includes('ice')));
  assert.equal(outdoorWindows([{ ...hour, temperature: -11 }], 'Walk').length, 0);
  assert.equal(outdoorWindows([{ ...hour, temperature: -2, code: 601 }], 'Walk').length, 0);
});

test('a morning forecast ending in daylight only offers time after the next local sunrise', async () => {
  const evening = Date.parse('2026-12-12T21:00:00Z');
  const sunrise = Date.parse('2026-12-13T07:40:00Z') / 1000;
  const end = Date.parse('2026-12-13T09:00:00Z') / 1000;
  const morning = { ...hour, time: end, periodStart: end - 10800, periodEnd: end };
  const weather = report([morning], { fetchedAt: evening, current: { time: evening / 1000, daylight: false } });
  const api = {};
  const dependencies = {
    '@/server/openweather': { openWeather: async () => ({}) },
    '@/server/parse-weather': { parseWeather: () => weather },
  };
  const solar = { tzid: 'Europe/Brussels', days: [
    { date: '2026-12-13', sunrise, sunset: sunrise + 28800 },
    { date: '2026-12-12', sunrise: sunrise - 86460, sunset: sunrise - 57600 },
  ] };
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/app/api/weather+api.ts', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText, {
    exports: api, URL, URLSearchParams, Response, AbortSignal, Intl, require: name => dependencies[name],
    Date: class extends Date { static now() { return evening; } },
    fetch: async () => Response.json(solar),
  });
  const response = await api.GET(new Request('https://outside.test/api/weather?lat=51&lon=4'));
  const result = await response.json();
  assert.equal(result.sun.sunrise, solar.days[1].sunrise);
  assert.equal(result.hours[0].periodStart, end - 10800);
  assert.equal(exported.bestOutdoorWindow(result, evening).start, sunrise);
  assert.equal(planWindows(result, 'Cycle', 60, evening)[0].start, sunrise);
  assert.equal(planWindows(result, 'Walk', 90, evening).length, 0);
});
