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
const readings = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/widget-readings.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText,
  { exports: readings, require: () => load('weather') });
const weather = {
  observed: true, timezone: 'UTC:3600', intervalHours: 3, fetchedAt: 1000000,
  current: { time: 1000, temperature: 12, code: 800 },
  hours: [{ time: 10800, temperature: 15, code: 500, periodStart: 0, periodEnd: 10800 }],
};
test('widget labels observations separately from forecasts and clears old readings', () => {
  const entries = readings.widgetReadings('Antwerp', weather, weather.fetchedAt);
  assert.equal(entries[0].props.caption, 'Observed 01:16');
  assert.equal(entries[0].props.degrees, '12°');
  assert.equal(entries[1].props.caption, 'Forecast 04:00');
  assert.equal(entries[1].date.getTime(), 2800000);
  assert.equal(entries.at(-1).props.city, 'Outside');
  const stale = readings.widgetReadings('Antwerp', weather, weather.fetchedAt + 7 * 3600000);
  assert.equal(stale.length, 1);
  assert.equal(stale[0].props.degrees, '');
});
test('widget clears a missing period and resumes at the next forecast', () => {
  const hour = weather.hours[0];
  const hours = [hour, { ...hour, time: 21000, periodStart: 15500, periodEnd: 21000 }];
  const entries = readings.widgetReadings('Antwerp', { ...weather, hours }, weather.fetchedAt);
  assert.equal(entries[2].date.getTime(), 10800000);
  assert.equal(entries[2].props.degrees, '');
  assert.equal(entries[3].date.getTime(), 15500000);
  assert.equal(entries[3].props.degrees, '15°');
  assert.equal(entries.at(-1).date.getTime(), 21000000);
});
test('iOS widget registration matches the configured extension and bundled layout', () => {
  const config = require('../app.json').expo.plugins.find(p => p[0] === 'expo-widgets')[1].widgets[0];
  const layout = fs.readFileSync(config.ios.initialLayout, 'utf8');
  assert.ok(layout.includes("createWidget('" + config.name + "'"));
  assert.ok(layout.includes("'widget';"));
  assert.ok(layout.includes('containerBackground('));
});
