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
const zones = load('timezones'), weather = load('weather'), rub = load('sunny-rub'), plan = load('outdoor-planner'), explanation = load('forecast-explanation');
const hour = { time: 1000, temperature: 2, wind: 18, rain: 20, rainAmount: 0.1, code: 800, daylight: true };
test('clothing advice uses feels-like temperature and nearby rain without claiming dry weather', () => {
  const { clothingAdvice } = load('clothing-advice');
  const now = 1800000000000;
  const report = { fetchedAt: now, observed: true, intervalHours: 3, current: { time: now / 1000, temperature: 15, feels: 4, wind: 10, code: 800 }, hours: [] };
  assert.match(clothingAdvice(report, now), /hat and gloves/);
  assert.doesNotMatch(clothingAdvice(report, now), /dry|waterproof/);
  const rain = { ...hour, time: now / 1000, periodStart: now / 1000, periodEnd: now / 1000 + 10800 };
  assert.match(clothingAdvice({ ...report, hours: [rain] }, now), /waterproof/);
  assert.doesNotMatch(clothingAdvice({ ...report, hours: [{ ...rain, periodStart: now / 1000 + 7200 }] }, now), /waterproof/);
  assert.match(clothingAdvice({ ...report, current: { ...report.current, feels: null, wind: 25 } }, now), /light layer.*windproof/);
  assert.match(clothingAdvice({ ...report, current: { ...report.current, code: 501 } }, now), /waterproof/);
  assert.equal(clothingAdvice({ ...report, fetchedAt: now - 31 * 60000 }, now), null);
  assert.equal(clothingAdvice({ ...report, current: { ...report.current, time: now / 1000 - 7200 } }, now), null);
});
test('weather age handles new reports, minute/hour boundaries and clock skew', () => {
  const { weatherAge } = load('weather-freshness');
  const now = 10000000;
  assert.equal(weatherAge(now, now), 'Updated just now');
  assert.equal(weatherAge(now + 1000, now), 'Updated just now');
  assert.equal(weatherAge(now - 60000, now), 'Updated 1 minute ago');
  assert.equal(weatherAge(now - 59 * 60000, now), 'Updated 59 minutes ago');
  assert.equal(weatherAge(now - 3600000, now), 'Updated 1 hour ago');
  assert.equal(weatherAge(now - 7200000, now), 'Updated 2 hours ago');
  assert.equal(weatherAge(NaN, now), 'Update time unavailable');
});
test('timezone preferences validate and resolve location/device/custom independently', () => {
  assert.equal(zones.restoreTimeZone('bad/zone'), 'location');
  assert.equal(zones.restoreTimeZone(null), 'location');
  assert.equal(zones.resolveTimeZone('location', 'UTC:19800'), 'UTC:19800');
  assert.equal(zones.resolveTimeZone('device', 'Europe/Brussels', 'America/New_York'), 'America/New_York');
  assert.equal(zones.resolveTimeZone('Asia/Tokyo', 'Europe/Brussels'), 'Asia/Tokyo');
});
test('conversion handles half-hour offsets, date rollover and daylight saving', () => {
  const midnight = Date.parse('2026-11-30T00:00:00Z') / 1000;
  assert.equal(weather.localTime(midnight, 'UTC:19800'), '05:30');
  assert.equal(weather.localTime(midnight, 'America/New_York'), '19:00');
  assert.match(zones.zonedDate(midnight, 'America/New_York'), /29 Nov/);
  const spring = Date.parse('2026-03-29T00:30:00Z') / 1000;
  assert.equal(weather.localTime(spring, 'Europe/Brussels'), '01:30');
  assert.equal(weather.localTime(spring + 3600, 'Europe/Brussels'), '03:30');
  assert.match(zones.zonedRange(midnight - 1800, midnight + 1800, 'UTC'), /29 Nov.*30 Nov/);
});
test('rub recognizer leaves taps, vertical scrolling and multiple fingers alone', () => {
  assert.equal(rub.startsRub(5, 0, 1), false);
  assert.equal(rub.startsRub(12, 40, 1), false);
  assert.equal(rub.startsRub(40, 10, 2), false);
  assert.equal(rub.startsRub(40, 10, 1), true);
});
test('rub completion needs real back-and-forth strokes, not a single swipe or jitter', () => {
  let trace = rub.newRubTrace();
  for (const x of [1, 2, 1, 0]) trace = rub.traceRub(trace, x);
  assert.equal(rub.completedRub(trace), false);
  trace = rub.traceRub(trace, 100);
  assert.equal(rub.completedRub(trace), false);
  trace = rub.traceRub(trace, 30);
  trace = rub.traceRub(trace, 80);
  assert.equal(rub.completedRub(trace), true);
  assert.equal(rub.completedRub(rub.newRubTrace()), false);
});
test('suggested outing fits, even if rounding would overrun the window', () => {
  const result = plan.outingTiming({ hour, start: 1001, end: 4000 }, 30);
  assert.equal(result.departure, 1200);
  assert.equal(result.returnAt, 3000);
  assert.equal(result.latestStart, 2200);
  const tight = plan.outingTiming({ hour, start: 1001, end: 2801 }, 30);
  assert.equal(tight.departure, 1001);
  assert.equal(tight.returnAt, 2801);
});
test('planning reasons report cold weather and activity-specific limits honestly', () => {
  assert.match(plan.planningReasons(hour, 'Walk')[0], /cold/);
  assert.match(plan.planningReasons(hour, 'Cycle')[1], /20 km\/h/);
  assert.match(plan.planningReasons({ ...hour, rain: null }, 'Walk')[2], /probability is unavailable/);
});
test('forecast explanation distinguishes chance, period amounts and missing data', () => {
  assert.match(explanation.forecastExplanation(hour)[1], /20%.*does not mean/);
  assert.match(explanation.forecastExplanation(hour)[2], /whole period, not per hour/);
  const missing = explanation.forecastExplanation({ ...hour, rain: null, rainAmount: null });
  assert.match(missing[1], /not supplied/);
  assert.match(missing[2], /does not mean dry/);
});


test('gentle diagonal strokes and a short return stroke are enough for a rub', () => {
  assert.equal(rub.startsRub(12, 10, 1), true);
  let trace = rub.newRubTrace(9);
  for (const x of [21, 33, 21, 9]) trace = rub.traceRub(trace, x);
  assert.equal(trace.turns, 1);
  assert.equal(rub.completedRub(trace), true);
});
test('small direction jitter does not count as repeated petting', () => {
  let trace = rub.traceRub(rub.newRubTrace(), 30);
  for (let i = 0; i < 30; i++) {
    trace = rub.traceRub(trace, 27);
    trace = rub.traceRub(trace, 30);
  }
  assert.equal(trace.turns, 0);
  assert.equal(rub.completedRub(trace), false);
});
test('rub strokes can start in either direction and ignore invalid positions', () => {
  for (const direction of [-1, 1]) {
    let trace = rub.newRubTrace();
    for (const x of [24, 12, 0]) trace = rub.traceRub(trace, x * direction);
    assert.equal(rub.completedRub(trace), true);
    assert.equal(rub.traceRub(trace, NaN), trace);
  }
});
