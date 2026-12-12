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
const { recordPhoto } = load('collection');
test('photo milestones count distinct verified captures without inflating the streak', () => {
  const time = new Date(2026, 11, 12, 8).getTime();
  assert.equal(recordPhoto(empty, time - 1).early, true);
  let data = recordPhoto(empty, time);
  assert.equal(data.early, false);
  assert.equal(recordPhoto(data, time), data);
  for (let i = 1; i < 10; i++) data = recordPhoto(data, time + i);
  assert.equal(data.photos, 10);
  assert.equal(data.streak.count, 1);
  assert.equal(restoreCollection(JSON.stringify(data)).photos, 10);
});
const { activeDays, recordDay, empty } = load('collection');
test('outdoor days count once across local midnight and retain the best after a gap', () => {
  const at = (day, hour = 12) => new Date(2026, 2, day, hour).getTime();
  const start = recordDay(empty, at(28));
  assert.equal(recordDay(start, at(28, 22)), start);
  const earned = recordDay(recordDay(start, at(29)), at(30));
  assert.equal(activeDays(earned.streak, at(31)), 3);
  assert.equal(activeDays(earned.streak, at(32)), 0);
  assert.equal(recordDay(earned, at(32)).streak.best, 3);
  assert.equal(recordDay(earned, at(32)).streak.count, 1);
});
const { wears } = load('collection');
test('unlocks are gated by level, individually removable and backwards compatible', () => {
  assert.equal(wears(3, 4, []), false);
  assert.equal(wears(4, 4, []), true);
  assert.equal(wears(6, 4, [4]), false);
  assert.equal(wears(6, 3, [4]), true);
  assert.equal(restoreCollection('{"cities":[]}').hidden.length, 0);
});
const { restoreCollection, cityKey } = load('collection');
test('validates saved cities and compares locations independently of provider ids', () => {
  const city = { latitude: 51.2, longitude: 4.2, name: 'Antwerp', country: 'BE' };
  const { cities } = restoreCollection(JSON.stringify({ cities: [city, null, { ...city, latitude: 91 }] }));
  assert.equal(cities.length, 1);
  assert.equal(cityKey(city), cityKey({ ...city, id: 'device' }));
  assert.throws(() => restoreCollection('bad'));
});
