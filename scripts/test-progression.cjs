const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
const api = {};
vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/lib/progression.ts', 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText, { exports: api });

test('starts at level zero and earns a new level every 60 XP', () => {
  for (const [xp, level] of [[0, 0], [59, 0], [60, 1], [119, 1], [120, 2], [360, 6]]) {
    assert.equal(api.characterLevel(xp), level);
  }
  assert.equal(api.nextAppearance(0), 'Your first level');
  assert.equal(api.nextAppearance(1), 'Rosy cheeks');
});

test('resets old boosted progress once without clearing daily reward history', () => {
  const old = { xp: 460, allAccessoriesGranted: true, photoDay: '2026-11-30', quizDay: '2026-11-30', eveningDay: '2026-11-29' };
  const reset = api.restoreProgress(old);
  assert.equal(reset.xp, 0);
  assert.equal(reset.version, 2);
  for (const key of ['photoDay', 'quizDay', 'eveningDay']) assert.equal(reset[key], old[key]);
  assert.equal('allAccessoriesGranted' in reset, false);
  const earned = { ...reset, xp: api.XP_REWARDS.photo + api.XP_REWARDS.quiz };
  const reopened = api.restoreProgress(JSON.parse(JSON.stringify(earned)));
  assert.equal(reopened.xp, 60);
  assert.equal(api.characterLevel(reopened.xp), 1);
});

test('new installs and older saves never receive the former accessory grant', () => {
  for (const saved of [null, {}, { xp: 300 }, { xp: 360, allAccessoriesGranted: false }]) {
    assert.equal(api.restoreProgress(saved).xp, 0);
  }
});

test('invalid saved XP cannot produce negative or nonnumeric levels', () => {
  for (const xp of [-60, NaN, Infinity, 1.5, '300', Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(api.restoreProgress({ version: 2, xp }).xp, 0);
  }
});
