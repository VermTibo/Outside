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
