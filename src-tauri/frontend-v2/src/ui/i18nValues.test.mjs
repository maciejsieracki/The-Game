// Count labels and fixed Polish values drawn in the chosen language (R-CLAUDE-I18N-TEKSTY-UI-B-20261222).
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'values-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const W = new JSDOM('<!doctype html><body></body>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'CustomEvent']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}

const names = ['i18n/index', 'ui/formatPl', 'ui/formatPlI18n', 'ui/i18nValues', 'ui/armyStackLabel'];
await bundle(names.map((n) => join(root, `src/${n}.ts`)), out);
const [I, web, port, values, stack] = await Promise.all(names.map((n) => import(pathToFileURL(join(out, `${n}.js`)))));
const counts = ['formatJednostkiCount', 'formatArmiaLabel', 'formatMiastaCount', 'formatKolejkiCount', 'formatZaznaczArmieLabel'];
const samples = [...Array(31).keys(), 101, 102, 1000, 12345];

// Świadome odstępstwo od weba (decyzja właściciela 2026-12-23, rejestr D5 poz. 25; R-CLAUDE-D5-I18N-ODMIANA-PL-20261223).
// Web (formatPl.ts) odmienia przez 1 / 2–4 / 5+, więc daje „22 jednostek”, „22 miast”, „22 kolejek” i tak dalej.
// Polska odmiana (CLDR pl: one / few / many) daje tam „22 jednostki”, „22 miasta”, „22 kolejki”. Dotyczy to kluczy
// fpl-units, fpl-cities, fpl-queues oraz etykiet armii, które je osadzają (fpl-army, fpl-select-army).
// Ten test sprawdza tylko liczby z `samples` (0…30, 101, 102, 1000, 12345), a nie cały zakres: dla nich port
// jest równy webowi, z wyjątkiem liczb, w których odmiana CLDR różni się od weba (`deviatesFromWeb`); te
// sprawdzane są tekstem CLDR. Pełny zakres 0…1000 względem bazy i CLDR sprawdza formatPlOdmiana.test.mjs.
const cldrPl = (n) => (n === 1 ? 'one' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'few' : 'many');
const deviatesFromWeb = (n) => cldrPl(n) === 'few' && n > 4;
const CLDR_FORMS = {
  formatJednostkiCount: { one: 'jednostka', few: 'jednostki', many: 'jednostek' },
  formatMiastaCount: { one: 'miasto', few: 'miasta', many: 'miast' },
  formatKolejkiCount: { one: 'kolejka', few: 'kolejki', many: 'kolejek' },
};
const cldrCount = (fn, n) => `${n} ${CLDR_FORMS[fn][cldrPl(n)]}`;
const CLDR_EXPECTED = {
  formatJednostkiCount: (n) => cldrCount('formatJednostkiCount', n),
  formatMiastaCount: (n) => cldrCount('formatMiastaCount', n),
  formatKolejkiCount: (n) => cldrCount('formatKolejkiCount', n),
  formatArmiaLabel: (n) => `Armia — ${cldrCount('formatJednostkiCount', n)}`,
  formatZaznaczArmieLabel: (n) => `Zaznacz armię — ${cldrCount('formatJednostkiCount', n)}`,
};

test('Polish count labels are the web ones, except the deliberate CLDR plural deviations', () => {
  I.setLanguage('pl');
  assert.ok(samples.some(deviatesFromWeb), 'the samples must cover a deliberate deviation (e.g. 22)');
  for (const name of counts) {
    for (const n of samples) {
      const expected = deviatesFromWeb(n) ? CLDR_EXPECTED[name](n) : web[name](n);
      assert.equal(port[name](n), expected, `${name}(${n})`);
    }
  }
  for (const value of ['Wódz', 'Generał', 'Wojna', 'Sojusz', 'Kamień', 'coś innego']) assert.equal(values.valueLabel(value), value);
});

test('English count labels, values and commander cards, and back to Polish', () => {
  I.setLanguage('en');
  assert.equal(port.formatJednostkiCount(1), '1 unit');
  assert.equal(port.formatArmiaLabel(3), 'Army — 3 units');
  assert.equal(port.formatMiastaCount(1), '1 city');
  assert.equal(port.formatKolejkiCount(5), '5 queues');
  assert.equal(port.formatZaznaczArmieLabel(2), 'Select army — 2 units');
  assert.equal(stack.armyStackCardLabel({ name: 'X', commanderTitle: 'Wódz' }), 'Chief — X');
  assert.equal(values.valueLabel('Żelazo'), 'Iron');
  I.setLanguage('pl');
  assert.equal(stack.armyStackCardLabel({ name: 'X', commanderTitle: 'Generał' }), 'Generał — X');
});

// Identifiers must not follow the language (R-CLAUDE-I18N-TEKSTY-UI-B-POPRAWKA-20261222): the same views are
// drawn in Polish and in English and everything but the texts has to be equal. Runs the converted modules,
// so it also catches a key that reaches the DOM or a data lookup through a variable.
for (const key of ['HTMLElement', 'HTMLInputElement', 'HTMLButtonElement', 'Element', 'Node', 'Event', 'MouseEvent']) {
  Object.defineProperty(globalThis, key, { value: W[key], configurable: true, writable: true });
}
W.Element.prototype.scrollIntoView = () => {};

const viewsOut = mkdtempSync(join(tmpdir(), 'keys-'));
test.after(() => rmSync(viewsOut, { recursive: true, force: true }));
const views = [
  'i18n/index', 'controller/staticCatalog', 'ui/entityCards/unitAdapter', 'ui/entityCards/renderer',
  'ui/cityPanel/k05b-jednostki', 'ui/cityPanel/k05b-host', 'ui/bottomBarHud', 'ui/empireDetailPanel',
  'ui/scienceHubHud', 'ui/diploListHud', 'ui/victoryScreen',
];
await bundle(views.map((n) => join(root, `src/${n}.ts`)), viewsOut);
const load = (n) => import(pathToFileURL(join(viewsOut, `${n}.js`)));

// A unit with every data field the cards read by name.
const unit = {
  Jednostka: 'Testowa', Typ: 'Piechota', Epoka: 'Kamień', 'Rola (linia)': 'Piechota', Tech: '-', Klasa: 'Lekka',
  Budynek: 'Koszary', Opis: 'Opis jednostki.', Historia: 'Rys historyczny.', Atak: 2, Obrona: 1, Health: 10,
  'Bonus szarży': 3, 'Morale bazowe': 40, 'Morale ucieczki': 15,
};
const LABEL_KEYS = ['Lekka', 'Koszary', 'Opis jednostki.', '3', '40', '15'];
// The panels read catalog constants when their modules are evaluated, so the catalog goes in first.
(await load('controller/staticCatalog')).installStaticCatalog({
  units: [unit], counters: [], buildings: [], tech: { technologie: [] }, terrainImprovements: {},
  wonders: { cuda: [] }, unitCategory: {}, unitCategoryNameOnly: {}, terrainImprovementWorkCost: {}, civs: { cywilizacje: [] }, wiki: {},
  techTerrainUnlockLabels: {},
  uiParams: { panel_miasta: { font_scale: [], font_scale_domyslna_px: 14 }, menu: { ustawienia: [] }, nowa_gra: { ustawienia: [] } },
  labels: { podzialPracyPulaLbl: '', podzialPracyPulaPelna: '', podzialPracyPulaTip: '', improvementPracaUpkeepGroups: [] },
  constants: {
    handelPctStep: 10, maxProcentNauka: 60, maxProcentPuliImperium: 50, wyzywienieMin: 0.5, wyzywienieMax: 6,
    wyzywienieStep: 0.5,
  },
});
const lang = await load('i18n/index');
const adapter = await load('ui/entityCards/unitAdapter');
const card = await load('ui/entityCards/renderer');
const units = await load('ui/cityPanel/k05b-jednostki');
const host = await load('ui/cityPanel/k05b-host');
const bottom = await load('ui/bottomBarHud');
const empire = await load('ui/empireDetailPanel');
const science = await load('ui/scienceHubHud');
const diplo = await load('ui/diploListHud');
const victory = await load('ui/victoryScreen');

/** Every class, id, data-*, for and name of a subtree; `data-lock-hint` holds a tooltip text. */
const identifiers = (rootEl) => [rootEl, ...rootEl.querySelectorAll('*')].flatMap((el) => [...el.attributes]
  .filter((a) => /^(class|id|for|name|data-.*)$/.test(a.name) && a.name !== 'data-lock-hint')
  .map((a) => `${el.tagName} ${a.name}=${a.value}`));

/** Draws in Polish and in English and returns both, leaving the document empty and Polish. */
function inBothLanguages(draw) {
  const result = ['pl', 'en'].map((language) => {
    lang.setLanguage(language);
    W.document.body.innerHTML = '';
    return draw(language);
  });
  lang.setLanguage('pl');
  W.document.body.innerHTML = '';
  return result;
}

test('unit entity card: same sections, rows and data values in English as in Polish', () => {
  const [pl, en] = inBothLanguages(() => {
    const data = adapter.unitAdapter(unit);
    const el = card.renderEntityCard(data);
    return {
      sections: data.sections.map((s) => [s.key, s.rows.map((r) => r.value)]),
      historicalNote: data.historicalNote,
      identifiers: identifiers(el),
      text: el.textContent,
    };
  });
  assert.deepEqual(en.sections, pl.sections);
  assert.equal(en.historicalNote, unit.Historia);
  assert.equal(pl.historicalNote, unit.Historia);
  const values = pl.sections.flatMap(([, rows]) => rows);
  for (const value of LABEL_KEYS) assert.ok(values.includes(value), value);
  assert.ok(pl.identifiers.length > 0);
  assert.deepEqual(en.identifiers, pl.identifiers);
  assert.notEqual(en.text, pl.text, 'the English card must have English labels');
});

test('recruit unit detail card: same data fields and identifiers in English as in Polish', () => {
  host.setK05bHost({ cfg: {}, rules: { unitResourceUpkeep: () => ({}) } });
  const [pl, en] = inBothLanguages(() => {
    const el = units._legacyBuildUnitDetailCard(unit, { buildings: [], tech: { technologie: [] } });
    return { identifiers: identifiers(el), values: [...el.querySelectorAll('.dc-v')].map((v) => v.textContent), rows: el.querySelectorAll('.dc-l').length };
  });
  assert.equal(en.rows, pl.rows);
  assert.deepEqual(en.identifiers, pl.identifiers);
  for (const value of ['Lekka', '3', '40', '15']) {
    assert.ok(pl.values.includes(value), `PL ${value}`);
    assert.ok(en.values.includes(value), `EN ${value}`);
  }
});

test('bottom bar: the Execute button keeps its classes in English', () => {
  const [pl, en] = inBothLanguages(() => {
    const hud = bottom.createBottomBarHud({ getTurn: () => 3, getBlockingCount: () => 1, getBlockingTitles: () => ['X'] });
    const result = { identifiers: identifiers(hud.el), styled: hud.el.querySelectorAll('button.wykonaj.on').length };
    hud.destroy();
    return result;
  });
  assert.equal(en.styled, 1);
  assert.equal(pl.styled, 1);
  assert.deepEqual(en.identifiers, pl.identifiers);
});

const economy = {
  zloto: 0, praca: 0, nauka: 0, kultura: 0, bogactwo: 0, ludnosc: 0, osiedla: 0, osiedlaMax: 1, tura: 1,
  epoka: 'Brąz', zywnoscLabel: '0', zywnoscMax: 100,
};
const snap = {
  global: { civName: 'Rzym', religiaPanstwowa: '-', bonusy: [] },
  economy,
  kultura: { total: 0, rate: 0, thresholds: [], nextThreshold: null, pctToNext: null, happinessNote: '', cities: [] },
  power: { power: 0, powerBase: 0, components: [], ranking: [], rekruci: 0, rekruciLabel: '0', rekruciMaxLabel: '0', rekrutEkw: 0, ludnoscAbsLabel: '0' },
  cityEcon: [], cityPobor: [], resources: [], armiaProdukcja: [],
  food: { zapasy: 0, maxCap: 0, perCityRows: [], glodWojska: false, wplywMiast: 0, kosztWojska: 0, rate: 0 },
  trade: { routes: [], activeDeals: [], resourceGrants: [], totalIncome: 0, tradeBaseIncome: 0, wonderBonusLadPct: 0, wonderBonusMorzePct: 0, daninaLabel: 'Danina' },
  religion: { cities: [], stateReligionLabel: '-' }, research: {}, happiness: { cities: [] },
  massRecruitment: { stock: {}, queuedCount: 0, completedCount: 0, treasury: 0, manpower: 0, options: [] },
};

test('empire food slider: keeps its data key and reacts in English', async () => {
  const changes = [];
  empire.configureEmpireGlobalDefaults({
    getOwnerDefaultPoziomRacji: () => 4,
    onOwnerDefaultPoziomRacjiChange: (owner, poziom) => changes.push(poziom),
    getActiveOwnerId: () => 0,
  });
  empire.mountEmpireDetailPanel(() => snap);
  const drawn = {};
  for (const language of ['pl', 'en']) {
    lang.setLanguage(language);
    empire.showEmpireDetailPanel('spichlerz');
    await Promise.resolve(); // the slider is wired in a microtask
    const body = W.document.querySelector('.civ-emp-body');
    drawn[language] = identifiers(body);
    const slider = body.querySelector('input[data-racje-key="poziom"]');
    assert.ok(slider, language);
    slider.value = '6';
    slider.dispatchEvent(new W.Event('input', { bubbles: true }));
    empire.hideEmpireDetailPanel();
  }
  lang.setLanguage('pl');
  assert.deepEqual(changes, [3, 3]);
  assert.deepEqual(drawn.en, drawn.pl);
  W.document.body.innerHTML = '';
});

test('era names are translated where they are drawn', () => {
  const drawers = {
    victory: () => {
      victory.showVictoryScreen({ rodzaj: 'dominacja', stats: { turn: 5, eraLabel: 'Brąz' } }, () => {});
      return W.document.body.textContent;
    },
    diplomacy: () => {
      const hud = diplo.createDiploListHud({
        getEntries: () => [], onSelectEntry: () => {},
        getPlayerSummary: () => ({ civName: 'Rzym', epochLabel: 'Brąz' }),
      });
      hud.show();
      const text = hud.el.textContent;
      hud.destroy();
      return text;
    },
    science: () => {
      const hud = science.createScienceHubHud({
        getProgress: () => null, getEntries: () => [], onSelectTech: () => {}, onOpenFullTree: () => {}, onShowInTree: () => {},
        getEraGateInfo: () => ({ blocked: true, nextEraLabel: 'Brąz', eraLabel: 'Kamień', missingTechs: [], allEraTechsResearched: false, eraOwnWonderSatisfied: true }),
      });
      hud.show();
      const text = hud.el.textContent;
      hud.destroy();
      return text;
    },
  };
  for (const [name, draw] of Object.entries(drawers)) {
    const [pl, en] = inBothLanguages(draw);
    assert.ok(pl.includes('Brąz'), `${name} PL: ${pl.slice(0, 300)}`);
    assert.ok(!en.includes('Brąz') && en.includes('Bronze'), `${name} EN: ${en.slice(0, 300)}`);
  }
});
