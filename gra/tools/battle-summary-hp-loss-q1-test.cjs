'use strict';
/**
 * R-WEB-BATTLE-LENGTH-HP-Q1: regresja sumy faktycznie utraconych HP w wynikach
 * auto-bitwy i szturmu. Uruchom: node tools/battle-summary-hp-loss-q1-test.cjs
 * z katalogu gra/. Bundluje rzeczywiste battle-summary.ts i postBattleSummary.ts;
 * jsdom służy wyłącznie do odczytu DOM utworzonego przez produkcyjny renderer.
 */
const path = require('path');
const vm = require('vm');
const { JSDOM } = require(path.join(
  process.env.CIV_TEST_DEPS_GRA || path.resolve(__dirname, '../../../r46-qa-exact/r3-combined/gra'),
  'node_modules/jsdom',
));
const esbuild = require(path.join(
  process.env.CIV_TEST_DEPS_GRA || path.resolve(__dirname, '../../../r46-qa-exact/r3-combined/gra'),
  'node_modules/esbuild',
));

const ROOT = path.resolve(__dirname, '..');
let pass = 0;
let fail = 0;
function check(ok, label) {
  if (ok) pass++;
  else { fail++; console.error('FAIL:', label); }
}
function eq(actual, expected, label) {
  check(Object.is(actual, expected), `${label}: expected ${expected}, got ${actual}`);
}

async function loadProductionModules(dom) {
  const stub = (filter, name, contents) => ({
    name,
    setup(build) {
      build.onResolve({ filter }, args => ({ path: args.path, namespace: name }));
      build.onLoad({ filter: /.*/, namespace: name }, () => ({ contents, loader: 'js' }));
    },
  });
  const theme = `
    export const PB_SVG={commander:'',unitMounted:'',unitRanged:'',unitSiege:'',unitMelee:''};
    export const BATTLE_GOLD='#e8d88a', BATTLE_PLAYER='#3a6ad0', BATTLE_PLAYER_TEXT='#8fb6e0';
    export const BATTLE_ENEMY='#c84040', BATTLE_ENEMY_TEXT='#e08a8a';
    export const BATTLE_TEXT='#e8e0c8', BATTLE_TEXT_DIM='#8a8070';
    export const BATTLE_FONT='sans-serif', BATTLE_FONT_TITLE='serif';
    export const battleLossTextColor=()=>'#fff'; export const applyBtnStartBattle=()=>{};
  `;
  const entry = `
    export { buildPostBattleSummary } from './src/game/battle-summary';
    export { showPostBattleSummary, hidePostBattleSummary } from './src/ui/postBattleSummary';
  `;
  const result = await esbuild.build({
    stdin: { contents: entry, resolveDir: ROOT, sourcefile: 'battle-summary-hp-loss-entry.ts' },
    bundle: true, platform: 'node', format: 'cjs', target: 'es2020', write: false,
    logLevel: 'silent',
    plugins: [
      stub(/terrain-names/, 'terrain', `export const terenLabelDoWyswietlenia=x=>x;`),
      stub(/battleHudTheme/, 'theme', theme),
      stub(/escapeOverlayStack/, 'overlay-stack', `export const pushOverlay=()=>{}; export const popOverlay=()=>{};`),
      stub(/brandAssets/, 'brand', `export const civIconSvg=()=>''; export const brandIconSvg=()=>'';`),
      stub(/leaderPortraits/, 'portraits', `export const leaderPortraitUrl=()=>null;`),
    ],
  });
  const module = { exports: {} };
  const sandbox = {
    module, exports: module.exports, require, console, process,
    window: dom.window, document: dom.window.document,
    HTMLElement: dom.window.HTMLElement, HTMLDivElement: dom.window.HTMLDivElement,
    KeyboardEvent: dom.window.KeyboardEvent, setTimeout, clearTimeout,
  };
  vm.runInNewContext(result.outputFiles[0].text, sandbox, { filename: 'battle-summary-hp-loss-test-bundle.cjs' });
  return module.exports;
}

const atkBefore = [
  { id: 'atk-wounded', typeId: 'Wojownik', kategoria: 'Wręcz', hp: 17, maxHp: 30 }, // rana przed walką: strata bieżąca 5
  { id: 'atk-dead', typeId: 'Łucznik', kategoria: 'Dystans', hp: 13, maxHp: 30 }, // brak po walce = poległ, strata 13
  { id: 'atk-unchanged', typeId: 'Wojownik', kategoria: 'Wręcz', hp: 8, maxHp: 30 }, // zero strat
  { id: 'atk-healed', typeId: 'Wojownik', kategoria: 'Wręcz', hp: 10, maxHp: 30 }, // leczenie nie tworzy ujemnej straty
  { id: 'atk-zero', typeId: 'Wojownik', kategoria: 'Wręcz', hp: 0, maxHp: 30 }, // zero początkowych HP
];
const defBefore = [
  { id: 'def-wounded', typeId: 'Wojownik', kategoria: 'Wręcz', hp: 9, maxHp: 30 }, // wcześniejsza rana: strata 5
  { id: 'def-dead', typeId: 'Łucznik', kategoria: 'Dystans', hp: 30, maxHp: 30 }, // 30 HP
  { id: 'def-healed', typeId: 'Wojownik', kategoria: 'Wręcz', hp: 7, maxHp: 30 }, // leczenie
  { id: 'def-unchanged', typeId: 'Wojownik', kategoria: 'Wręcz', hp: 4, maxHp: 30 }, // zero strat
  { id: 'def-fractional', typeId: 'Wojownik', kategoria: 'Wręcz', hp: 4.5, maxHp: 30 }, // zachowaj precyzję
];
const finalHp = new Map([
  ['atk-wounded', 12], ['atk-dead', null], ['atk-unchanged', 8], ['atk-healed', 15], ['atk-zero', 0],
  ['def-wounded', 4], ['def-dead', 0], ['def-healed', 11], ['def-unchanged', 4], ['def-fractional', 2.25],
]);

function summaryInput(mode, showTotalHpLoss) {
  return {
    winner: 'atakujacy', atkLabel: 'Rzymianie', defLabel: 'Grecy', mode,
    atkBefore, defBefore,
    ...(showTotalHpLoss === undefined ? {} : { showTotalHpLoss }),
    lookupHp: id => finalHp.get(id) ?? null,
  };
}

function renderAndCheck(api, mode, expectedAtk, expectedDef) {
  const data = api.buildPostBattleSummary(summaryInput(mode));
  eq(data.atakujacy.totalHpLoss, expectedAtk, `${mode}: niezależna suma HP atakującego`);
  eq(data.obronca.totalHpLoss, expectedDef, `${mode}: niezależna suma HP obrońcy`);
  // Liczniki rosteru i poległych są istniejącym kontraktem; nowe sumy HP ich nie zmieniają.
  eq(data.atakujacy.totalBefore, 5, `${mode}: atakujący totalBefore zachowany`);
  eq(data.atakujacy.totalAfter, 3, `${mode}: atakujący totalAfter zachowany`);
  eq(data.atakujacy.totalDead, 2, `${mode}: atakujący totalDead zachowany`);
  eq(data.obronca.totalBefore, 5, `${mode}: obrońca totalBefore zachowany`);
  eq(data.obronca.totalAfter, 4, `${mode}: obrońca totalAfter zachowany`);
  eq(data.obronca.totalDead, 1, `${mode}: obrońca totalDead zachowany`);
  check(data.atakujacy.totalHpLoss <= atkBefore.reduce((n, u) => n + u.hp, 0), `${mode}: straty atakującego nie przekraczają HP początkowych`);
  check(data.obronca.totalHpLoss <= defBefore.reduce((n, u) => n + u.hp, 0), `${mode}: straty obrońcy nie przekraczają HP początkowych`);

  api.showPostBattleSummary(data, () => {});
  const nodes = [...document.querySelectorAll('[data-total-hp-loss]')];
  if (mode === 'auto' || mode === 'szturm') {
    eq(nodes.length, 2, `${mode}: renderer pokazuje dwa osobne podsumowania`);
    const bySide = Object.fromEntries(nodes.map(n => [n.getAttribute('data-side'), n]));
    check(!!bySide.atk && !!bySide.def, `${mode}: osobne kolumny atakującego i obrońcy`);
    if (bySide.atk) {
      eq(bySide.atk.getAttribute('data-total-hp-loss'), String(expectedAtk), `${mode}: DOM data dla atakującego`);
      check(bySide.atk.textContent.includes('Łączne straty HP: ' + expectedAtk), `${mode}: etykieta UI atakującego`);
    }
    if (bySide.def) {
      eq(bySide.def.getAttribute('data-total-hp-loss'), String(expectedDef), `${mode}: DOM data dla obrońcy`);
      check(bySide.def.textContent.includes('Łączne straty HP: ' + expectedDef), `${mode}: etykieta UI obrońcy`);
    }
    for (const n of nodes) {
      check(n.parentElement.classList.contains('pbs-roster-col'), `${mode}: podsumowanie pozostaje w niezależnej kolumnie przewijania`);
      eq(n.parentElement.lastElementChild, n, `${mode}: stopka znajduje się po wierszach składu`);
    }
  } else {
    eq(nodes.length, 0, 'manual: bez nowej sumy HP w widoku walki ręcznej');
  }
  api.hidePostBattleSummary();
}

function renderZeroLoss(api) {
  const same = [{ id: 'zero-atk', typeId: 'Wojownik', kategoria: 'Wręcz', hp: 6, maxHp: 30 }];
  const sameDef = [{ id: 'zero-def', typeId: 'Łucznik', kategoria: 'Dystans', hp: 12, maxHp: 30 }];
  const data = api.buildPostBattleSummary({
    winner: 'remis', atkLabel: 'A', defLabel: 'B', mode: 'auto',
    atkBefore: same, defBefore: sameDef, lookupHp: id => id === 'zero-atk' ? 6 : 12,
  });
  eq(data.atakujacy.totalHpLoss, 0, 'brak obrażeń: suma strony atakującej wynosi zero');
  eq(data.obronca.totalHpLoss, 0, 'brak obrażeń: suma strony obrońcy wynosi zero');
  api.showPostBattleSummary(data, () => {});
  const nodes = [...document.querySelectorAll('[data-total-hp-loss]')];
  eq(nodes.length, 2, 'zero strat: obie stopki nadal widoczne');
  check(nodes.every(n => n.textContent.includes('Łączne straty HP: 0')),
    'zero strat: UI pokazuje jawne 0 zamiast pomijać wynik');
  api.hidePostBattleSummary();
}

function renderManualSiegeExclusion(api) {
  const data = api.buildPostBattleSummary(summaryInput('szturm', false));
  eq(data.mode, 'szturm', 'ręczny szturm zachowuje tytuł/wariant szturmu');
  eq(data.showTotalHpLoss, false, 'ręczny szturm przekazuje wyłączoną widoczność sumy');
  api.showPostBattleSummary(data, () => {});
  eq(document.querySelectorAll('[data-total-hp-loss]').length, 0,
    'ręczny szturm nie pokazuje stopki mimo mode=szturm');
  const columns = [...document.querySelectorAll('.pbs-roster-col')];
  eq(columns.length, 2, 'ręczny szturm zachowuje obie kolumny rosteru');
  for (const column of columns) {
    eq(column.style.overflowY, 'auto', 'ręczny szturm zachowuje dotychczasowe przewijanie całej kolumny');
    eq(column.querySelector('.pbs-roster-list').style.display, 'contents', 'ręczny szturm nie tworzy osobnego scrollera');
  }
  api.hidePostBattleSummary();
}

function renderLongRosters(api) {
  const many = (prefix, hp) => Array.from({ length: 57 }, (_, i) => ({
    id: `${prefix}-${i}`, typeId: 'Wojownik', kategoria: 'Wręcz', hp, maxHp: 30,
  }));
  const atk = many('long-atk', 10);
  const def = many('long-def', 20);
  const data = api.buildPostBattleSummary({
    winner: 'atakujacy', atkLabel: 'A', defLabel: 'B', mode: 'auto',
    atkBefore: atk, defBefore: def,
    lookupHp: id => id.startsWith('long-atk') ? 9 : 19,
  });
  eq(data.atakujacy.totalHpLoss, 57, '57 jednostek: suma atakującego');
  eq(data.obronca.totalHpLoss, 57, '57 jednostek: niezależna suma obrońcy');
  api.showPostBattleSummary(data, () => {});
  const footers = [...document.querySelectorAll('[data-total-hp-loss]')];
  eq(footers.length, 2, '57 jednostek: dwie stopki');
  for (const footer of footers) {
    const column = footer.parentElement;
    eq(column.className, 'pbs-roster-col', '57 jednostek: stopka w odpowiedniej kolumnie składu');
    eq(column.style.overflowY, 'hidden', '57 jednostek: zewnętrzna kolumna nie przewija stopki');
    eq(column.children.length, 4, '57 jednostek: nagłówek, stan, lista i osobna stopka');
    eq(column.lastElementChild, footer, '57 jednostek: stopka po wszystkich wierszach');
    const list = column.querySelector('.pbs-roster-list');
    eq(list.style.overflowY, 'auto', '57 jednostek: przewijana jest wyłącznie lista');
    eq(list.children.length, 57, '57 jednostek: scroll zawiera wszystkie wiersze rosteru');
    eq(footer.previousElementSibling, list, '57 jednostek: stopka jest poza przewijanym kontenerem');
    check(footer.textContent.includes('Łączne straty HP: 57'), '57 jednostek: tekst sumy w stopce');
  }
  api.hidePostBattleSummary();
}

async function main() {
  const dom = new JSDOM('<!doctype html><html><head></head><body></body></html>', { url: 'http://localhost/' });
  global.window = dom.window;
  global.document = dom.window.document;
  const api = await loadProductionModules(dom);
  renderAndCheck(api, 'auto', 18, 37.25);
  renderAndCheck(api, 'szturm', 18, 37.25);
  renderAndCheck(api, 'manual', 18, 37.25);
  renderZeroLoss(api);
  renderManualSiegeExclusion(api);
  renderLongRosters(api);
  console.log(`battle-summary-hp-loss-q1-test: pass=${pass} fail=${fail}`);
  dom.window.close();
  if (fail > 0) process.exit(1);
}

main().catch(error => { console.error(error); process.exit(1); });
