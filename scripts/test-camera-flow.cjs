const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const settle = () => new Promise(resolve => setImmediate(resolve));

// Exercise the real screen handlers, substituting only native camera/network APIs.
function cameraHarness(validate, web = false) {
  const states = [], refs = [], effects = [], focusEffects = [], awards = [], requests = [];
  let si = 0, ri = 0, tree, pictures = 0, closed = false;
  const react = {
    useState(initial) { const i = si++; if (!(i in states)) states[i] = initial; return [states[i], value => { states[i] = typeof value === 'function' ? value(states[i]) : value; }]; },
    useRef(initial) { const i = ri++; if (!(i in refs)) refs[i] = { current: initial }; return refs[i]; },
    useMemo: fn => fn(), useCallback: fn => fn, useEffect: fn => effects.push(fn),
  };
  const jsx = (type, props) => ({ type, props });
  const camera = { takePictureAsync: async () => { pictures++; if (web) return { uri: 'data:image/png;base64,c2t5', base64: 'data:image/png;base64,c2t5' }; return { uri: 'test-photo.jpg', base64: 'c2t5' }; } };
  const weather = { BRUSSELS: { name: 'Brussels', latitude: 50, longitude: 4, country: 'BE' }, requestJSON: async (url, signal, init) => { requests.push({ url, signal, init }); return validate(signal); }, fetchWeather: async () => { throw new Error('Weather offline'); } };
  const dependencies = {
    react, 'react/jsx-runtime': { jsx, jsxs: jsx },
    'react-native': { ActivityIndicator: 'Spinner', Image: 'Image', Pressable: 'Button', ScrollView: 'ScrollView', Text: 'Text', View: 'View', StyleSheet: { create: x => x, absoluteFill: {} }, Platform: { OS: web ? 'web' : 'ios' }, AppState: { addEventListener: () => ({ remove() {} }) } },
    'react-native-safe-area-context': { SafeAreaView: 'SafeAreaView' },
    'expo-camera': { CameraView: 'Camera', useCameraPermissions: () => [{ granted: true }, async () => {}, async () => {}] },
    'expo-router': { router: { canGoBack: () => true, back: () => { closed = true; }, replace: () => {} }, useFocusEffect: fn => focusEffects.push(fn), useLocalSearchParams: () => ({}) },
    '@/components/sky-journal': { SaveToJournal: 'Journal' },
    '@/components/collection-provider': { useCollection: () => ({ update: () => {} }) },
    '@/components/weather-provider': { useWeather: () => ({ timeZonePreference: 'location' }) },
    '@/components/progress-provider': { useProgress: () => ({ award: kind => awards.push(kind), ready: true, message: '' }) },
    '@/lib/timezones': { resolveTimeZone: () => 'Europe/Brussels' },
    '@/constants/surfaces': { posterFont: 'test', surfaces: {} }, '@/lib/weather': weather,
  };
  const exports = {};
  vm.runInNewContext(ts.transpileModule(fs.readFileSync('src/app/(authenticated)/camera.tsx', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText,
    { exports, require: name => dependencies[name], Date, Error, AbortController, setTimeout, clearTimeout });
  function nodes(node) {
    if (!node || typeof node !== 'object') return [];
    if (Array.isArray(node)) return node.flatMap(item => nodes(item));
    return [node, ...nodes(node.props?.children)];
  }
  function render() {
    si = 0; ri = 0; tree = exports.default();
    const preview = nodes(tree).find(node => node.type === 'Camera');
    if (preview) preview.props.ref.current = camera;
    return tree;
  }
  render(); const cleanup = focusEffects[0](); const cleanEffects = effects.map(fn => fn());
  render(); nodes(tree).find(node => node.type === 'Camera').props.onCameraReady(); render();
  return {
    render, awards, requests, get pictures() { return pictures; },
    capture() { nodes(tree).find(node => ['Take photo and verify sky', 'Retry sky verification'].includes(node.props?.accessibilityLabel)).props.onPress(); },
    close() { nodes(tree).find(node => node.props?.accessibilityLabel === 'Back to weather').props.onPress(); },
    get closed() { return closed; },
    text() { return JSON.stringify(tree); },
    cleanup() { cleanup(); cleanEffects.forEach(fn => fn?.()); },
  };
}

test('camera awards XP only after validation and ignores a double tap', async () => {
  let finish;
  const h = cameraHarness(() => new Promise(resolve => { finish = resolve; }));
  try {
    h.capture(); h.capture(); await settle();
    assert.equal(h.pictures, 1);
    assert.equal(h.requests.length, 1);
    assert.equal(h.awards.length, 0);
    finish({ valid: true }); await settle(); h.render();
    assert.deepEqual(h.awards, ['photo']);
    assert.match(h.text(), /Your sky photo/);
    assert.match(h.text(), /Weather offline/); // Weather failure must not discard validated reward/photo.
  } finally { h.cleanup(); }
});
test('failed sky check retains the photo and retries without taking another picture', async () => {
  let online = false;
  const h = cameraHarness(async () => { if (!online) throw new Error('Sky checker offline'); return { valid: true }; });
  try {
    h.capture(); await settle(); h.render();
    assert.equal(h.awards.length, 0);
    assert.match(h.text(), /Retry sky check/);
    online = true; h.capture(); await settle(); h.render();
    assert.equal(h.pictures, 1);
    assert.equal(h.requests[0].init.body, h.requests[1].init.body);
    assert.deepEqual(h.awards, ['photo']);
  } finally { h.cleanup(); }
});
test('browser cameras send only the payload and preserve the original journal URL', async () => {
  const h = cameraHarness(async () => ({ valid: true }), true);
  try {
    h.capture(); await settle(); h.render();
    assert.equal(JSON.parse(h.requests[0].init.body).image, 'c2t5');
    assert.match(h.text(), /"uri":"data:image\/png;base64,c2t5"/);
    assert.doesNotMatch(h.text(), /base64,data:image/);
  } finally { h.cleanup(); }
});
test('rejected sky images never earn XP', async () => {
  const h = cameraHarness(async () => ({ valid: false }));
  try {
    h.capture(); await settle(); h.render();
    assert.equal(h.awards.length, 0);
    assert.match(h.text(), /Sky could not be confirmed/);
    assert.match(h.text(), /Retake photo/);
  } finally { h.cleanup(); }
});
test('leaving the camera aborts validation and ignores a late successful reply', async () => {
  let finish;
  const h = cameraHarness(() => new Promise(resolve => { finish = resolve; }));
  try {
    h.capture(); await settle(); h.close();
    assert.equal(h.closed, true);
    assert.equal(h.requests[0].signal.aborted, true);
    finish({ valid: true }); await settle();
    assert.equal(h.awards.length, 0);
  } finally { h.cleanup(); }
});
