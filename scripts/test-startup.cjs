const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');

// Drive the actual launch components without a device clock or network.
function launch() {
  const data = { ready: true, restored: true, reduced: false };
  let finished = false, covered, fallback, animation, hidden = 0;
  const effects = [];
  const jsx = (type, props) => ({ type, props });
  const react = {
    createContext: () => ({ Provider: 'Provider' }),
    useContext: () => covered,
    useCallback: fn => fn,
    useEffect: fn => effects.push(fn),
    useState: initial => typeof initial === 'function'
      ? [initial()] : [finished, next => { finished = next; }],
  };
  const animated = (steps, loop = false) => ({
    steps, loop,
    start(done) { animation = this; this.done = done; },
    stop() { this.done({ finished: false }); },
  });
  const dependencies = {
    react, 'react/jsx-runtime': { jsx, jsxs: jsx },
    'react-native': {
      Platform: { OS: 'ios' }, View: 'View', StyleSheet: { create: styles => styles },
      Animated: {
        Value: class { interpolate() {} setValue() {} },
        timing: (_, options) => options, sequence: steps => animated(steps),
        loop: cycle => animated(cycle.steps, true),
      },
      Easing: { inOut() {} },
    },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    'expo-splash-screen': { hideAsync: async () => { hidden++; } },
    '@/hooks/use-reduced-motion': { useReduceMotionPreference: () => data.reduced },
    './progress-provider': { useProgress: () => data },
    './weather-provider': { useWeather: () => data },
  };
  function load(name) {
    const exports = {};
    const file = fs.readFileSync('src/components/' + name + '.tsx', 'utf8');
    const options = { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX };
    vm.runInNewContext(ts.transpileModule(file, { compilerOptions: options }).outputText, {
      exports, require: id => dependencies[id],
      setTimeout: fn => { fallback = fn; }, clearTimeout: () => { fallback = undefined; },
    });
    return exports;
  }
  dependencies['./loading-screen'] = load('loading-screen');
  const { AppLaunch, AppStartup } = load('app-startup');
  function overlay(node) {
    const { props } = node.type(node.props);
    const [content, poster] = props.children;
    return { layout: props.onLayout, content: content.props, poster };
  }
  return {
    data,
    root(ready = true) {
      const { props } = AppLaunch({ ready, children: 'routes' });
      covered = props.value;
      return overlay(props.children);
    },
    account: () => overlay(AppStartup({ children: 'tabs' })),
    mount(poster) {
      poster.type(poster.props);
      return effects.pop()();
    },
    get animation() { return animation; },
    get hidden() { return hidden; },
    get fallback() { return fallback; },
    startTimer: () => effects.shift()(),
  };
}

test('instant cache restoration keeps one poster until Sunny completes a rise and fall', () => {
  const h = launch();
  const opening = h.root(false);
  opening.layout();
  assert.equal(h.hidden, 1);
  const stop = h.mount(opening.poster);
  assert.equal(h.animation.loop, false);
  assert.deepEqual(Array.from(h.animation.steps, step => step.toValue), [1, 0]);
  assert.equal(h.root().content.pointerEvents, 'none');
  assert.equal(h.root().content['aria-hidden'], true);
  assert.equal(h.account().poster, false);
  h.animation.done({ finished: true });
  stop();
  assert.equal(h.root().poster, false);
  assert.equal(h.root().content['aria-hidden'], false);
  assert.equal(h.root().content.accessibilityElementsHidden, false);
  assert.equal(h.account().content.pointerEvents, 'auto');
});

test('slow session or local storage keeps the app covered without replaying the intro', () => {
  const h = launch();
  const stop = h.mount(h.root(false).poster);
  h.animation.done({ finished: true });
  stop();
  h.mount(h.root(false).poster);
  assert.equal(h.animation.loop, true);
  h.data.restored = false;
  assert.equal(h.root().poster, false);
  assert.equal(h.account().content.pointerEvents, 'none');
  h.data.restored = true;
  h.data.ready = false;
  assert.equal(h.account().content.accessibilityElementsHidden, true);
  h.data.ready = true;
  assert.equal(h.account().poster, false);
});

test('a pending motion preference waits and Reduce Motion skips the animation', () => {
  const h = launch();
  h.data.reduced = null;
  h.mount(h.root().poster);
  h.data.reduced = true;
  h.mount(h.root().poster);
  assert.equal(h.animation, undefined);
  assert.equal(h.root().poster, false);
});

test('an interrupted animation cannot block startup indefinitely or bypass session restoration', () => {
  const h = launch();
  const first = h.root(false);
  const cancel = h.startTimer();
  const stop = h.mount(first.poster);
  stop();
  h.fallback();
  assert.equal(h.root(false).content.pointerEvents, 'none');
  assert.equal(h.root().poster, false);
  cancel();
  assert.equal(h.fallback, undefined);
});
