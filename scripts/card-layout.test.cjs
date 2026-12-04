const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const ts = require('typescript');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');

function load(relative, overrides = {}, cache = new Map()) {
  const filename = path.resolve(__dirname, '..', relative);
  if (cache.has(filename)) return cache.get(filename);
  const source = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  function localRequire(name) {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (!name.startsWith('.')) return require(name);
    const target = path.resolve(path.dirname(filename), name);
    const extension = fs.existsSync(target + '.ts') ? '.ts' : '.tsx';
    return load(path.relative(path.resolve(__dirname, '..'), target + extension), overrides, cache);
  }
  vm.runInThisContext('(function(require,module,exports){' + source + '\n})', { filename })(localRequire, module, module.exports);
  cache.set(filename, module.exports);
  return module.exports;
}

const { CARD_FIELDS, DEFAULT_CARD_LAYOUT, normalizeCardLayout, moveCardField, getCardFieldSide } = load('learning/cardLayout.ts');
const allLayouts = [];
for (let encoded = 0; encoded < 81; encoded++) {
  const layout = { front: [], back: [] };
  CARD_FIELDS.forEach((field, index) => {
    const side = Math.floor(encoded / (3 ** index)) % 3;
    if (side === 1) layout.front.push(field);
    if (side === 2) layout.back.push(field);
  });
  if (layout.front.length && layout.back.length) allLayouts.push(layout);
}

test('existing accounts without a layout retain the original card content', () => {
  for (const value of [undefined, null, {}, 'invalid', { front: [], back: ['country'] }, { front: ['country'], back: [] }]) {
    assert.deepEqual(normalizeCardLayout(value), DEFAULT_CARD_LAYOUT);
  }
  const result = normalizeCardLayout(undefined);
  result.front.push('flag');
  assert.deepEqual(DEFAULT_CARD_LAYOUT.front, ['country']);
});

test('unknown, repeated and overlapping fields cannot leak answers onto both sides', () => {
  assert.deepEqual(normalizeCardLayout({
    front: ['unknown', 'flag', 'flag'], back: ['flag', 'country', 'capital', 'unknown'],
  }), { front: ['flag'], back: ['country', 'capital'] });
  assert.deepEqual(normalizeCardLayout({ front: ['flag'], back: ['flag'] }), DEFAULT_CARD_LAYOUT);
});

test('every field assignment preserves a nonempty front and back without mutating the old selection', () => {
  assert.equal(allLayouts.length, 50);
  for (const layout of allLayouts) {
    const original = JSON.stringify(layout);
    for (const field of CARD_FIELDS) {
      for (const side of ['front', 'back', 'hidden']) {
        const result = moveCardField(layout, field, side);
        assert.equal(JSON.stringify(layout), original);
        if (!result) {
          const currentSide = getCardFieldSide(layout, field);
          assert.ok(currentSide !== 'hidden' && currentSide !== side && layout[currentSide].length === 1);
          continue;
        }
        assert.ok(result.front.length && result.back.length);
        assert.equal(new Set([...result.front, ...result.back]).size, result.front.length + result.back.length);
        assert.equal(getCardFieldSide(result, field), side);
        for (const other of CARD_FIELDS.filter(value => value !== field)) {
          assert.equal(getCardFieldSide(result, other), getCardFieldSide(layout, other));
        }
      }
    }
  }
});

const { FlashCard } = load('components/learning/FlashCard.tsx', {
  'react-native': require('react-native-web'),
  '../../assets/flagImages': { flagImages: { de: { uri: 'https://example.test/assets-test-flag.png' } } },
  '../../theme/useAppTheme': { useAppTheme: () => ({ colors: load('theme/colors.ts').lightColors }) },
});
const country = { code: 'DE', name: 'TEST_COUNTRY', capital: 'TEST_CAPITAL', languages: ['TEST_LANGUAGE'], flag: 'de' };
const markers = { country: country.name, capital: country.capital, languages: country.languages[0], flag: 'aria-label="Flagge"' };

test('all 50 layouts hide back-side answers until reveal and keep disabled fields hidden', () => {
  for (const layout of allLayouts) {
    for (const revealed of [false, true]) {
      const html = renderToStaticMarkup(React.createElement(FlashCard, { country, layout, revealed, onReveal() {} }));
      for (const field of CARD_FIELDS) {
        const shouldAppear = layout.front.includes(field) || (revealed && layout.back.includes(field));
        assert.equal(html.includes(markers[field]), shouldAppear, `${JSON.stringify(layout)} / ${field} / revealed=${revealed}`);
      }
    }
  }
});

function settingsService(initial) {
  let stored = structuredClone(initial);
  const writes = [];
  const service = load('services/settingsService.ts', {
    '../firebase/config': { db: {} },
    'firebase/firestore': {
      doc: (_, ...parts) => parts.join('/'),
      getDoc: async () => ({ exists: () => stored !== undefined, data: () => stored }),
      setDoc: async (ref, data, options) => {
        writes.push({ ref, data, options });
        stored = options?.merge ? { ...stored, ...structuredClone(data) } : structuredClone(data);
      },
    },
  });
  return { service, writes, stored: () => stored };
}

test('settings from existing accounts use the default layout without rewriting any data', async () => {
  for (const initial of [undefined, { newCardsPerDay: 15 }, { cardLayout: { front: [], back: [] } }]) {
    const { service, writes } = settingsService(initial);
    const settings = await service.getSetSettings('owner', 'countries');
    assert.deepEqual(settings.cardLayout, DEFAULT_CARD_LAYOUT);
    assert.equal(writes.length, 0);
  }
});

test('layout and daily-limit updates preserve one another and only write the selected set settings', async () => {
  const { service, writes, stored } = settingsService({ newCardsPerDay: 25, retained: true });
  const chosen = { front: ['flag'], back: ['country'] };
  await service.saveSetCardLayout('owner', 'countries', chosen);
  assert.equal(stored().newCardsPerDay, 25);
  assert.equal(stored().retained, true);
  assert.deepEqual((await service.getSetSettings('owner', 'countries')).cardLayout, chosen);
  await service.saveSetNewCardsPerDay('owner', 'countries', 12);
  assert.deepEqual(stored().cardLayout, chosen);
  assert.equal(stored().newCardsPerDay, 12);
  assert.ok(writes.every(write => write.ref === 'users/owner/setSettings/countries' && write.options.merge));
});
