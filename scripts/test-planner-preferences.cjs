const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
const settle = () => new Promise(resolve => setImmediate(resolve));
function load(file, dependencies = {}) {
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports, require: name => dependencies[name] });
  return exports;
}
const preferences = load('src/lib/planner-preferences.ts');
function harness(storage) {
  let instance;
  const react = {
    useState(initial) { const target = instance, index = target.si++; if (!(index in target.states)) target.states[index] = initial; return [target.states[index], value => { target.states[index] = value; }]; },
    useRef(initial) { const index = instance.ri++; return instance.refs[index] ??= { current: initial }; },
    useEffect(callback) { instance.effect = callback; },
  };
  const { usePlannerPreferences } = load('src/hooks/use-planner-preferences.ts', {
    react, '@/lib/planner-preferences': preferences,
    '@react-native-async-storage/async-storage': { __esModule: true, default: storage },
  });
  return function mount() {
    const target = { states: [], refs: [], si: 0, ri: 0 };
    const render = () => { instance = target; target.si = target.ri = 0; return usePlannerPreferences(); };
    render(); const cleanup = target.effect();
    return { render, cleanup };
  };
}
test('planner preferences validate each field and tolerate malformed storage', () => {
  for (const raw of [null, 'bad', 'null', '[]']) assert.deepEqual(JSON.parse(JSON.stringify(preferences.restorePlannerPreferences(raw))), { activity: 'Walk', minutes: 30, order: 'Best weather' });
  const restored = preferences.restorePlannerPreferences('{"activity":"Cycle","minutes":999,"order":"Soonest"}');
  assert.equal(restored.activity, 'Cycle'); assert.equal(restored.minutes, 30); assert.equal(restored.order, 'Soonest');
});
test('rapid planner changes persist together and restore after reopening', async () => {
  let saved = null;
  const mount = harness({ getItem: async () => saved, setItem: async (_, raw) => { saved = raw; } });
  const h = mount();
  h.render().update({ activity: 'Errands' }); assert.equal(saved, null);
  await settle(); const controls = h.render();
  controls.update({ activity: 'Cycle' }); controls.update({ minutes: 60 }); controls.update({ order: 'Soonest' });
  h.cleanup(); const reopened = mount(); await settle();
  assert.equal(reopened.render().activity, 'Cycle'); assert.equal(reopened.render().minutes, 60); assert.equal(reopened.render().order, 'Soonest');
  reopened.cleanup();
});
test('storage failures leave planning usable and the next change can save', async () => {
  let fail = true, saved;
  const mount = harness({ getItem: async () => { throw new Error('Read failed'); }, setItem: async (_, raw) => { if (fail) throw new Error('Write failed'); saved = raw; } });
  const h = mount(); await settle();
  assert.equal(h.render().ready, true); assert.match(h.render().message, /Could not restore/);
  h.render().update({ minutes: 15 }); await settle();
  assert.equal(h.render().minutes, 15); assert.match(h.render().message, /could not be saved/);
  fail = false; h.render().update({ activity: 'Errands' }); await settle();
  assert.equal(h.render().message, ''); assert.equal(JSON.parse(saved).minutes, 15); h.cleanup();
});
