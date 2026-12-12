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
const { weatherOutfit } = load('sunny');
test('Sunny dresses for rain before cold and only wears shades in daylight', () => {
  const sun = { daylight: true, code: 800, temperature: 14 };
  assert.equal(weatherOutfit(sun), 'sunglasses');
  assert.equal(weatherOutfit({ ...sun, daylight: false }), 'plain');
  assert.equal(weatherOutfit({ ...sun, feels: 4 }), 'scarf');
  assert.equal(weatherOutfit({ ...sun, code: 601 }), 'scarf');
  assert.equal(weatherOutfit({ ...sun, code: 501, feels: 2 }), 'raincoat');
  assert.equal(weatherOutfit(), 'plain');
});
