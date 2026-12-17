const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
const settle = () => new Promise(resolve => setImmediate(resolve));

function harness() {
  let state, effect, listener, resolve, reject, removed = false, writes = 0;
  const initial = new Promise((yes, no) => { resolve = yes; reject = no; });
  const dependencies = {
    react: {
      useState(value) { if (state === undefined) state = value; return [state, value => { state = value; writes++; }]; },
      useEffect(callback) { effect = callback; },
    },
    'react-native': { AccessibilityInfo: {
      isReduceMotionEnabled: () => initial,
      addEventListener(name, callback) { assert.equal(name, 'reduceMotionChanged'); listener = callback; return { remove() { removed = true; } }; },
    } },
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/hooks/use-reduced-motion.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, require: name => dependencies[name] });
  const render = () => exports.useReducedMotion();
  const preference = () => exports.useReduceMotionPreference();
  render(); const cleanup = effect();
  return { render, preference, resolve, reject, change: value => listener(value), cleanup, get removed() { return removed; }, get writes() { return writes; } };
}
test('startup can distinguish a pending motion preference from an explicit opt-out', async () => {
  const h = harness();
  assert.equal(h.preference(), null);
  assert.equal(h.render(), true);
  h.resolve(true); await settle();
  assert.equal(h.preference(), true);
  h.cleanup();
});
test('motion stays off until preference resolves and follows live changes', async () => {
  const h = harness();
  assert.equal(h.render(), true);
  h.resolve(false); await settle(); assert.equal(h.render(), false);
  h.change(true); assert.equal(h.render(), true);
  h.change(false); assert.equal(h.render(), false);
  h.cleanup(); assert.equal(h.removed, true);
});
test('a late initial preference cannot override a newer Reduce Motion change', async () => {
  const h = harness();
  h.change(true); h.resolve(false); await settle();
  assert.equal(h.render(), true); h.cleanup();
});
test('failed reads keep motion off and unmounted hooks ignore late results', async () => {
  const failed = harness(); failed.reject(new Error('Unavailable')); await settle();
  assert.equal(failed.preference(), true);
  assert.equal(failed.render(), true); failed.cleanup();
  const closed = harness(); closed.cleanup(); closed.resolve(false); await settle();
  assert.equal(closed.writes, 0); assert.equal(closed.removed, true);
});
