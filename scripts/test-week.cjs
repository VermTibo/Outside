const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(name) {
  const result = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/' + name + '.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: result });
  return result;
}
const { parseWeek, dayCondition } = load('week');
const week = {
  time: Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2026, 11, 29 + i)).toISOString().slice(0, 10)),
  temperature_2m_min: Array(7).fill(-1.7), temperature_2m_max: Array(7).fill(5.1),
  precipitation_probability_max: [0, null, 100, -1], weather_code: [0, 2, 3, 45, 80, 85, 95],
};
test('preserves local dates over New Year and distinguishes zero from unavailable', () => {
  const days = parseWeek(week);
  assert.equal(days[3].date, '2027-01-01');
  assert.equal(days[0].low, -2);
  assert.equal(days[0].chance, 0);
  assert.equal(days[1].chance, null);
  assert.equal(days[3].chance, null);
  assert.equal(days.map(day => dayCondition(day.code)).join(), 'Clear,Partly cloudy,Overcast,Fog,Rain,Snow,Storms');
});
test('rejects missing temperatures, repeated days and short weeks', () => {
  for (const change of [{ time: week.time.slice(1) }, { time: Array(7).fill(week.time[0]) }, { temperature_2m_min: [null] }]) {
    assert.throws(() => parseWeek({ ...week, ...change }));
  }
});
