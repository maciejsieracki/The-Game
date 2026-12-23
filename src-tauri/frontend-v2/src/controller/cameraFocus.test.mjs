// R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223: every camera focus of the web (gra/src/main.ts @07d2fbd72) sends the
// same focus to the 3D window. The ported panels are mounted in jsdom and clicked; only the transport is fake.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { JSDOM } from 'jsdom';
import { bundle } from '../../tools/dom-harness/build.mjs';

const SRC = fileURLToPath(new URL('..', import.meta.url));
const OUT = mkdtempSync(join(tmpdir(), 'camera-focus-'));
after(() => rmSync(OUT, { recursive: true, force: true }));

const { window } = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true, url: 'http://localhost/' });
for (const name of ['document', 'Node', 'Element', 'HTMLElement', 'HTMLButtonElement', 'HTMLInputElement', 'Event',
  'MouseEvent', 'KeyboardEvent', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'localStorage']) {
  globalThis[name] = window[name];
}
globalThis.window = window;
window.HTMLCanvasElement.prototype.getContext = () => null; // jsdom has no canvas; the click needs only its size

const MODULES = {
  focus: 'controller/cameraFocus.ts',
  armies: 'ui/armyListHud.ts',
  stack: 'ui/armyStackHud.ts',
  side: 'ui/sidePanelHud.ts',
  minimap: 'ui/minimapHud.ts',
  wonder: 'ui/wonderCompletedNotice.ts',
  diploList: 'ui/diploListHud.ts',
  audience: 'ui/diplomacyAudience.ts',
};
const CATALOG = ['controller/staticCatalog.ts', 'controller/mockCatalog.ts'];
await bundle([...CATALOG, ...Object.values(MODULES)].map((m) => join(SRC, m)), OUT);
const load = (m) => import(pathToFileURL(join(OUT, m.replace(/\.ts$/, '.js'))).href);
// Panels read the static catalog while they load, so it goes first.
const [{ installStaticCatalog }, { MOCK_STATIC_CATALOG }] = await Promise.all(CATALOG.map(load));
installStaticCatalog(MOCK_STATIC_CATALOG);
const M = Object.fromEntries(await Promise.all(Object.entries(MODULES).map(async ([k, m]) => [k, await load(m)])));

const UNITS = { u1: { q: 4, r: 5 }, u2: { q: -3, r: 8 } };
const NEXT = { all: { q: 1, r: 2 }, active: { q: 3, r: 4 }, moves: { q: 5, r: 6 } };
const EVENTS = {
  'village-1': { kind: 'hex', hex: { q: 7, r: 9 } },
  'farm-1': { kind: 'hex', hex: { q: 8, r: 1 } },
  'revolt-c1': { kind: 'revolt', cityId: 'c1', hex: { q: 20, r: 11 } },
};

/** Triggers over a fake transport; `log` = focus inputs and host calls in order. */
function setup(host = {}) {
  document.body.replaceChildren();
  const log = [];
  const transport = {
    invoke: async (command, args) => {
      assert.equal(command, 'gpu3d_input');
      log.push(args.input);
    },
  };
  const focus = M.focus.createCameraFocusTriggers(M.focus.createCameraFocus(transport), {
    unitHex: (id) => UNITS[id] ?? null,
    selectUnit: (id) => log.push(`select ${id}`),
    cycleUnit: (delta, queue) => { log.push(`cycle ${delta} ${queue}`); return NEXT[queue]; },
    canCycleWithSpace: () => true,
    capitalHex: (ownerId) => (ownerId === 2 ? { q: 30, r: 31 } : null),
    wonderHex: (id) => (id === 'w1' ? { q: 14, r: 15 } : null),
    eventTarget: (id) => EVENTS[id] ?? null,
    openCityPanel: (id) => log.push(`panel ${id}`),
    ...host,
  });
  return { focus, log };
}
const hex = (q, r, dist) => ({ kind: 'focusHex', q, r, ...(dist === undefined ? {} : { dist }) });
const click = (element, init) => {
  assert.ok(element, 'the panel must render the clicked element');
  element.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
};

test('army list: click selects the unit and focuses it, zoom kept (:26552)', () => {
  const { focus, log } = setup();
  M.armies.createArmyListHud({
    getArmies: () => [{ id: 'u2', name: 'Hoplici', unitCount: 1, hexLabel: '-3,8', status: null }],
    onSelectArmy: focus.onSelectArmy,
  }).show();
  click([...document.querySelectorAll('.civ-army-list-hud [role="button"]')].at(-1));
  assert.deepEqual(log, ['select u2', hex(-3, 8)]);
});

test('army bar arrows focus the next army of all (:26950)', () => {
  const { focus, log } = setup();
  const card = { id: 'u1', name: 'A', icon: '', hp: 10, hpMax: 10, ruchLeft: 1, ruchMax: 2, active: true };
  const combat = Object.fromEntries(['atak', 'obrona', 'hpMax', 'pancerz', 'weaponDamage', 'piercing', 'chargeBonus', 'missileAttack']
    .flatMap((k) => [[`${k}Base`, 1], [`${k}Effective`, 1]]));
  const badges = { softPath: 0, armorPath: 0, veteranStars: 0 };
  const hud = M.stack.createArmyStackHud({
    getStack: () => ({ hexLabel: '4,5', unitCount: 1, cards: [card], combat, mov: 2, rng: 0, hp: 10, actions: [], badges }),
    onSelectUnit() {}, onAction() {}, onClose() {},
    onCycleUnit: focus.onCycleUnit,
    canCycleUnits: () => true,
  });
  document.body.append(hud.el);
  hud.update();
  click(hud.el.querySelector('[data-cycle="-1"]'));
  assert.deepEqual(log, ['cycle -1 all', hex(1, 2)]);
});

test('unit card arrows focus the next army of all (:27022)', () => {
  const { focus, log } = setup();
  const hud = M.side.createSidePanelHud({
    getContextPanel: () => ({ kind: 'unit', html: '<b>Legion</b>', ownUnit: true }),
    onContextCycleUnit: focus.onCycleUnit,
    canContextCycleUnit: () => true,
  });
  hud.update();
  click(hud.ctxEl.querySelector('[data-sp-cycle="1"]'));
  assert.deepEqual(log, ['cycle 1 all', hex(1, 2)]);
});

test('Space focuses the next active unit, with the web guards (:43931)', () => {
  let allowed = true;
  const { focus, log } = setup({ canCycleWithSpace: () => allowed });
  const press = (init) => {
    const event = new window.KeyboardEvent('keydown', { code: 'Space', key: ' ', cancelable: true, ...init });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };
  window.addEventListener('keydown', focus.onKeyDown);
  try {
    assert.equal(press(), true);
    assert.deepEqual(log.splice(0), ['cycle 1 active', hex(3, 4)]);
    press({ repeat: true });
    press({ code: 'KeyN', key: 'n' });
    const input = document.body.appendChild(document.createElement('input'));
    input.focus();
    assert.equal(press(), false);
    input.blur();
    allowed = false;
    press();
    assert.deepEqual(log, []);
  } finally {
    window.removeEventListener('keydown', focus.onKeyDown);
  }
});

test('unit without moves or set to explore: next unit with moves (:44203, :26120)', () => {
  const { focus, log } = setup();
  focus.onUnitDone();
  assert.deepEqual(log, ['cycle 1 moves', hex(5, 6)]);
});

test('an empty cycle moves nothing (:7317)', () => {
  const { focus, log } = setup({ cycleUnit: () => null });
  focus.onUnitDone();
  focus.onCycleUnit(1);
  assert.deepEqual(log, []);
});

test('turn start focuses the selected unit only (:7133)', () => {
  const { focus, log } = setup();
  focus.onTurnStart(null);
  focus.onTurnStart('gone');
  assert.deepEqual(log, []);
  focus.onTurnStart('u1');
  assert.deepEqual(log, [hex(4, 5)]);
});

test('march step and new unit focus the unit (:31541, :15000)', () => {
  const { focus, log } = setup();
  focus.onMarchStep('u1');
  focus.onUnitSpawned('u2');
  assert.deepEqual(log, [hex(4, 5), hex(-3, 8)]);
});

test('minimap click focuses the clicked hex, zoom kept (:26981)', () => {
  const { focus, log } = setup();
  const hud = M.minimap.createMinimapHud({
    getMinimapData: () => ({ cols: 3, rows: 1, hexes: [10, 11, 12].map((q) => ({ q, r: 4, teren: 'laka', fog: 'visible' })) }),
    onMinimapClick: focus.onMinimapClick,
  });
  hud.canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 200, height: 100 });
  click(hud.canvas, { clientX: 100, clientY: 50 }); // centre of the map = the middle hex
  assert.deepEqual(log, [hex(11, 4)]);
});

test('event cards: place on the map, revolt with its panel, others untouched (:27043, :18993, :27082)', () => {
  const { focus, log } = setup();
  const seen = [];
  const event = (id) => ({ id, icon: '', title: id, kind: 'info', turnCreated: 1 });
  const hud = M.side.createSidePanelHud({
    getEvents: () => [event('village-1'), event('farm-1'), { ...event('revolt-c1'), blocking: true }, event('era-2')],
    getEventLink: () => ({ label: 'Show' }),
    onEventClick: (id) => seen.push([id, focus.onEventClick(id)]),
  });
  hud.update();
  for (const id of ['village-1', 'farm-1', 'revolt-c1', 'era-2']) {
    // A blocking card leads on through its own button, an info card as a whole.
    click(hud.el.querySelector(`[data-sp-open="${id}"]`) ?? hud.el.querySelector(`.sp-event[data-id="${id}"]`));
  }
  assert.deepEqual(seen, [['village-1', true], ['farm-1', true], ['revolt-c1', true], ['era-2', false]]);
  assert.deepEqual(log, [hex(7, 9, 22), hex(8, 1, 22), hex(20, 11, 22), 'panel c1']);
});

test('city panel: camera saved, city framed by its range, camera restored (:6589-6605)', () => {
  const { focus, log } = setup();
  focus.onCityPanelOpen({ q: 40, r: 33, rangeHexes: 2 });
  focus.onCityPanelOpen({ q: 50, r: 20, rangeHexes: 3 }); // switched city
  focus.onCityPanelClose();
  assert.deepEqual(log.map((i) => i.kind), ['saveFocus', 'focusHex', 'saveFocus', 'focusHex', 'restoreFocus']);
  assert.deepEqual(log[1], hex(40, 33, 17.6));
  assert.deepEqual(log[3], hex(50, 20, 10 + 3 * 3.8));
  assert.equal(M.focus.cityPanelFocusDist(0), 14);
  assert.equal(M.focus.cityPanelFocusDist(20), 42);
});

test('wonder notice "Show on map" (:5524)', () => {
  const { focus, log } = setup();
  M.wonder.showWonderCompletedNotice({
    variant: 'mine', nazwa: 'Kolos', locationLabel: 'Rodos', bodyHtml: '', onShowOnMap: () => focus.onShowWonder('w1'),
  });
  click(document.querySelector('[data-act="map"]'));
  focus.onShowWonder('not-placed');
  assert.deepEqual(log, [hex(14, 15)]);
});

test('diplomacy list and audience: crosshair focuses the capital (:35115)', () => {
  const { focus, log } = setup();
  M.diploList.createDiploListHud({
    getEntries: () => [M.diploList.diploListEntryFromRelation({ ownerId: 2, civ: 'Sparta', tier: 0, zaufanie: 3, lines: {} })],
    onSelectEntry: () => log.push('entry'),
    onFocusCapital: focus.onFocusCapital,
  }).show();
  click(document.querySelector('.civ-diplo-list-hud .dip-capital-locate'));
  assert.deepEqual(log.splice(0), [hex(30, 31)]);
  M.audience.showDiplomacyAudience({
    ownerId: 2,
    getState: () => ({
      playerTitle: 'A', playerCivName: 'B', otherTitle: 'C', otherCivName: 'D', zaufanie: 10, respekt: 5, tier: 1,
      layer: 'pre_contact', contactEstablished: false, actions: [],
      nastawienie: { scores: { zaufanie: 10, respekt: 5 }, label: '', hint: '' },
    }),
    onAction() {}, onBack() {},
    onFocusCapital: focus.onFocusCapital,
  });
  click(document.querySelector('.da-card.them .dip-capital-locate'));
  M.audience.hideDiplomacyAudience();
  focus.onFocusCapital(9); // no capital on the map
  assert.deepEqual(log, [hex(30, 31)]);
});

test('hot seat: capital of the new seat, or its start hex without a city (:14021, :43878)', () => {
  const { focus, log } = setup();
  focus.onSeatChanged(2, null);
  focus.onSeatChanged(3, { q: 6, r: 6 });
  assert.deepEqual(log, [hex(30, 31), hex(6, 6, 22)]);
});

test('payloads equal the fixture which the Rust test sends from `main`', () => {
  const { focus, log } = setup();
  focus.onCityPanelOpen({ q: 40, r: 33, rangeHexes: 2 });
  focus.onCityPanelClose();
  focus.onMinimapClick(12, -5);
  focus.onEventClick('village-1');
  const fixture = new URL('../../../src/gpu3d/testdata/ui-focus.json', import.meta.url);
  assert.deepEqual(JSON.parse(JSON.stringify(log)), JSON.parse(readFileSync(fixture, 'utf8')));
});

test('without the 3D window the UI goes on', async () => {
  const camera = M.focus.createCameraFocus({ invoke: async () => { throw new Error('gpu3d: 3D loop is not running'); } });
  camera.focusHex({ q: 1, r: 1 });
  await new Promise((resolve) => setTimeout(resolve, 0)); // an unhandled rejection would fail the test
});
