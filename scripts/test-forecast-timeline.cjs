const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function load(path, imports = {}) {
  const exports = {};
  const { outputText } = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  });
  vm.runInNewContext(outputText, { exports, require: name => imports[name] });
  return exports;
}

const weather = load('src/lib/weather.ts');
const zones = load('src/lib/timezones.ts', { './weather': weather });
const jsx = (type, props) => ({ type, props });
function text(node) {
  if (Array.isArray(node)) return node.map(text).join('');
  if (node?.props) return text(node.props.children);
  return typeof node === 'string' || typeof node === 'number' ? String(node) : '';
}

// Render the actual timeline with a measured scroll view and deterministic weather.
function timeline(width = 393, fontScale = 1) {
  const hours = Array.from({ length: 5 }, (_, i) => {
    const time = Date.UTC(2026, 11, 14, 19 + 3 * i) / 1000;
    return { time, periodStart: time, periodEnd: time + 10800, temperature: 7, wind: 14, daylight: false, code: 500, rain: 20, rainAmount: 0.53 };
  });
  const state = {
    hours, weather: { source: 'OpenWeatherMap' }, displayTimezone: 'UTC', selected: hours[0],
    period: hour => weather.forecastWindow(hour, 'UTC'),
    setSelectedTime(time) { state.selected = hours.find(hour => hour.time === time) ?? hours[0]; },
  };
  const reactNative = {
    View: 'view', ScrollView: 'scroll', Text: 'text', Pressable: 'button',
    useWindowDimensions: () => ({ width, fontScale }), StyleSheet: { create: obj => obj }, Platform: { select: obj => obj.default },
  };
  const refs = [];
  let effect, index, x = 0;
  const { ForecastTimeline } = load('src/components/forecast-timeline.tsx', {
    react: {
      useState: initial => [initial], useCallback: fn => fn, useEffect: fn => { effect = fn; },
      useRef(initial) { return refs[index++] ??= { current: initial }; },
    },
    'react/jsx-runtime': { jsx, jsxs: jsx }, 'react-native': reactNative,
    '@/constants/surfaces': load('src/constants/surfaces.ts', { 'react-native': reactNative }),
    '@/lib/timezones': zones, '@/lib/weather': weather,
    './outdoor-summary': { OutdoorSummary: 'walk' }, './weather-provider': { useWeather: () => state },
  });
  function render() {
    index = 0;
    const elements = ForecastTimeline({ onReveal() {} }).props.children.filter(Boolean);
    const row = elements.find(node => node.type === 'scroll').props;
    row.ref.current = { scrollTo(position) {
      x = position.x;
      row.onScroll({ nativeEvent: { contentOffset: { x } } });
    } };
    effect();
    return { elements, row, cards: row.children, x };
  }
  return { render, state };
}

test('the timeline leads, marks midnight once and opens the recommended period', () => {
  const { render, state } = timeline();
  const { elements, cards } = render();
  assert.match(text(elements[0]), /Next 12 hours.*Mon 14 Dec/);
  assert.equal(elements[1].type, 'scroll');
  assert.match(text(elements[2]), /19:00–22:00.*20% chance of rain · 0.53 mm/);
  assert.equal(text(cards).match(/Tue 15 Dec/g)?.length, 1);
  assert.match(text(cards[1]), /22:00–01:00.*Tue 15 Dec/);
  elements.find(node => node.type === 'walk').props.onShowForecast(state.hours[3].time);
  const later = render();
  assert.equal(later.cards[3].props.accessibilityState.selected, true);
  assert.match(text(later.elements[2]), /Tue 15 Dec.*04:00–07:00/);
});

test('the last card and the reset link work on narrow screens and at larger text sizes', () => {
  for (const width of [320, 375, 393, 430]) for (const scale of [1, 1.3, 2]) {
    const { render } = timeline(width, scale);
    const { cards, row } = render();
    const cardWidth = Object.assign({}, ...cards[0].props.style({ pressed: false })).width;
    const { gap, paddingHorizontal } = row.contentContainerStyle;
    assert.equal(row.style.marginHorizontal, -paddingHorizontal);
    assert.ok(cardWidth + paddingHorizontal * 2 <= width);
    cards.at(-1).props.onPress();
    const last = render();
    assert.equal(last.x + width, paddingHorizontal * 2 + cards.length * cardWidth + (cards.length - 1) * gap);
    last.elements.find(node => text(node) === 'Back to first period').props.onPress();
    assert.equal(render().x, 0);
  }
});

test('an outing beyond the next 12 hours is identified separately from the visible cards', () => {
  const { state, render } = timeline();
  const time = Date.UTC(2026, 11, 15, 13) / 1000;
  state.selected = { ...state.hours[0], time, periodStart: time, periodEnd: time + 10800 };
  const { elements, cards } = render();
  assert.match(text(elements[2]), /From Plan · Tue 15 Dec.*13:00–16:00/);
  assert.ok(cards.every(card => !card.props.accessibilityState.selected));
});

test('the MET Norway chart labels amounts and distinguishes missing data from zero', () => {
  const { state, render } = timeline();
  state.weather.source = 'MET Norway';
  state.amountChart = true;
  state.hours[1].rainAmount = null;
  state.hours[2].rainAmount = 0;
  const { elements, cards } = render();
  assert.match(text(elements), /Rain per period \(mm\) · MET Norway/);
  assert.match(text(cards[0]), /0.53 mm/);
  assert.match(text(cards[1]), /—/);
  assert.match(text(cards[2]), /0 mm/);
});
