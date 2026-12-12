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
const { skyColors } = load('sky-colors');
test('the sky passes through dawn, daylight and dusk using city sun times', () => {
  const day = ['#3975BF', '#B6DCDD'];
  const color = seconds => skyColors(day, false, { sunrise: 7200, sunset: 43000 }, seconds * 1000)[0].toLowerCase();
  assert.equal(color(1000), '#111d3b');
  assert.equal(color(7200), '#6b80ad');
  assert.notEqual(color(8000), color(7200));
  assert.equal(color(20000), '#3975bf');
  assert.equal(color(43000), '#594c86');
  assert.equal(color(47000), color(1000));
  assert.equal(skyColors(day, true, null), day);
});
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
