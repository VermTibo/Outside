const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const output = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/server/sky-classification.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: output });
const { assessSky, skyLabels, otherLabels } = output;
test('accepts dominant overcast sky evidence below the old 80 percent cutoff', () => {
  assert.equal(assessSky([{ label: skyLabels[2], score: .58 }, { label: skyLabels[3], score: .15 }, { label: otherLabels[1], score: .27 }]), true);
});
test('does not accept indoor images or ambiguous sky evidence', () => {
  assert.equal(assessSky([{ label: otherLabels[1], score: .8 }, { label: skyLabels[2], score: .2 }]), false);
  assert.equal(assessSky([{ label: skyLabels[2], score: .3 }, { label: skyLabels[3], score: .36 }, { label: otherLabels[1], score: .34 }]), false);
});
test('rejects empty or invalid model results', () => {
  assert.equal(assessSky([]), false);
  assert.equal(assessSky([{ label: skyLabels[0], score: NaN }]), false);
});
