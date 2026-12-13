const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function load(path, imports) {
  const result = {};
  const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  vm.runInNewContext(code, { exports: result, require: name => imports[name] || require(name) });
  return result;
}

test('the web wardrobe reports the same checked state as the visible outfit choice', () => {
  const collection = load('src/lib/collection.ts', {});
  let hidden = [];
  const { Wardrobe } = load('src/components/wardrobe.tsx', {
    'react-native': require('react-native-web'),
    '@/lib/collection': collection,
    '@/constants/surfaces': { softColors: { border: '#ccc' } },
    './collection-provider': { useCollection: () => ({ data: { hidden }, ready: true }) },
    './disclosure': { Disclosure: ({ children }) => children },
  });
  function render() {
    const html = renderToStaticMarkup(React.createElement(Wardrobe, { level: 2 }));
    return html.match(/<[^>]*role="switch"[^>]*>/g);
  }
  const enabled = render();
  assert.match(enabled[0], /aria-label="Dress for the weather"/);
  assert.match(enabled[0], /aria-checked="true"/);
  assert.match(enabled[1], /aria-checked="true"/);
  assert.match(enabled[2], /aria-checked="false"/);
  hidden = [0];
  assert.match(render()[0], /aria-checked="false"/);
});
