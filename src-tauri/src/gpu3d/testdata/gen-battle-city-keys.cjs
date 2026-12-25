// Regenerates battle-city-keys.json: keys under an open city panel, with and without a battle over the map.
//   node src/gpu3d/testdata/gen-battle-city-keys.cjs > src/gpu3d/testdata/battle-city-keys.json   (in src-tauri/, needs the pin)
// `pan` / `zoom` / `city` = what the web does: its own listeners (cut out of the files of the pin, not rewritten) get
// each event on one jsdom page: `bindCityUxNavKeys` (cityUxFrame.ts:119-153), the stack of Escape with the entry of the
// panel (ui/escapeOverlayStack.ts, cityUxFrame.ts:266-271), the listener of the game (main.ts:43908-44040) with
// `dismissPlayerUnitSelectionIfAny` (:7138), the keys of the battle (battleScene.ts:10802-10838, :10869-10919, :17406)
// and `_onKeyDown` / `_onKeyUp` (render/camera.ts:222-223).
// `pan` = [right, down] of the camera on the screen (of the battle while there is one, else of the map), `zoom` = steps
// (+1 out), `city` = the panel shows the previous (-1) or the next (1) city, `closes` = the panel closes, `drops` = the
// selected unit is no longer selected, `turn` = the end of turn, `acts` = speed, bars or pause of the battle.
// `sent` = payloads of the window with the focus: the real input.js, or cameraKeys.ts behind the listener of the panel.
// `event` = what Rust hands to `main` for a key of the 3D window, `follows` = what `main` answers (camera to the city,
// camera from before the panel, an Escape that no panel took).
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const PIN = '07d2fbd72';
const front = path.join(__dirname, '../../../frontend-v2');
const esbuild = require(path.join(front, 'node_modules/esbuild'));
const { JSDOM } = require(path.join(front, 'node_modules/jsdom'));
const web = (file) => execFileSync('git', ['show', `${PIN}:gra/src/${file}`], { cwd: __dirname, encoding: 'utf8', maxBuffer: 1 << 26 });
const cut = (text, from, to) => {
  const [a, b] = [text.indexOf(from), text.indexOf(to, text.indexOf(from))];
  if (a < 0 || b < 0) throw new Error(`not in the pin: ${from}`);
  return text.slice(a, b);
};
const battleScene = web('battle/battleScene.ts');
const cityUxFrame = web('ui/cityUxFrame.ts');
const main = web('main.ts');
const { code: webCode } = esbuild.transformSync(`(() => {
  let frameRoot: unknown = null;
  let shown = 0;
  function navigateCityPanel(dir: -1 | 1): void { shown += dir; }
  ${web('ui/escapeOverlayStack.ts').replace(/^export /gm, '')}
  ${cut(cityUxFrame, 'let cityUxNavKeyHandler', 'export function getCityUxLayoutMetrics')}
  let frameOnClose: (() => void) | null = null;
  function hideCityUxFrame(): void {
    ${cut(cityUxFrame, 'unbindCityUxNavKeys();\n  popOverlay(', 'clearCityPanelUxMode();\n  frameOnClose = null;')}
    frameOnClose = null;
    frameRoot = null;
  }
  function showCityUxFrame(onClose: () => void): void {
    hideCityUxFrame();
    frameRoot = {};
    ${cut(cityUxFrame, 'frameOnClose = () => {', 'paintCityPanelSections(mounts, city, map, paint, frameOnClose);')}
    ${cut(cityUxFrame, "pushOverlay('city-panel'", '\n}\n')}
  }
  let selectedId: string | null = null;
  let turns = 0;
  let battleOpen = false;
  const no = (): boolean => false;
  const nothing = (): void => {};
  const isCityPanelOpen = (): boolean => frameRoot !== null;
  const isBattleSceneOpen = (): boolean => battleOpen;
  const [isPreBattleOpen, isPostBattleSummaryOpen, isArmyMergePanelOpen, isArmyMergePickPanelOpen, isArmySplitPanelOpen,
    isSiegeMapPanelOpen, isCityUnitPickOpen, isSaveLoadDialogOpen, isGamePauseMenuOpen] = Array(9).fill(no);
  const [hideSaveLoadDialog, hideGamePauseMenu, exitOkolicaMapMode, showHintMessage, refreshD1bHud, tryFoundPlayerCityAt,
    cycleToAdjacentPlayerUnit] = Array(7).fill(nothing);
  const [okolicaMapEditCityId, lastBHex, hoverKey] = [null, null, null];
  const [GALLERY_DEV_SHORTCUT, FOG_DEV_SHORTCUTS, galleryOn, isAnimating, endTurnInProgress] = Array(5).fill(false);
  const units: never[] = [];
  // The panel closes only with \`frameRoot\`: with no overlay and no selection the listener has nothing left to close.
  const hideCityPanelFull = (): void => { if (frameRoot) throw new Error('not by the stack'); };
  const clearPlayerUnitSelection = (): void => { selectedId = null; };
  const advanceSeat = (): void => { turns += 1; };
  ${cut(main, 'function isWorldMapUnitMode(): boolean {', '\n    }\n')}\n}
  ${cut(main, 'function dismissPlayerUnitSelectionIfAny(): boolean {', '\n    }\n')}\n}
  ${cut(main, "window.addEventListener('keydown', (e: KeyboardEvent) => {\n      // --- Escape", '// Render loop (jedna')}
  ${cut(battleScene, 'function isEditableTarget(', '\n}\n')}\n}
  class Battle {
    camDistTarget = 1;
    _camPanKeys = { left: false, right: false, up: false, down: false };
    _setZoomTarget(dist: number): void { this.camDistTarget = dist; }
    ${cut(battleScene, 'private readonly _onKeyZoom', '/** Ogranicza cel kamery')}
    acts: string[] = [];
    [field: string]: any;
    atk = [];
    def = [];
    deployPhase = false;
    started = true;
    _attackMoveMode = false;
    barsVisible = true;
    _settingsBarsToggle = (): void => { this.acts.push('bars'); };
    _cycleSpeed(): void { this.acts.push('speed'); }
    _flashSpeedHud(): void {}
    _togglePause(): void { this.acts.push('pause'); }
    _toggleManualMode(): void {}
    ${cut(battleScene, 'private readonly _onKeySpeed', "/** I ")}
    ${cut(battleScene, 'private readonly _onKeyPause', 'private _togglePause')}
    ${cut(battleScene, 'private readonly _onKeyManual', '/** SPACJA')}
  }
  class MapCamera {
    keys = new Set<string>();
    ${cut(web('render/camera.ts'), 'private _onKeyDown', 'private _bind()')}
  }
  const page = {
    Battle, MapCamera,
    panel(open: boolean) { if (open) showCityUxFrame(nothing); else hideCityUxFrame(); },
    battle(open: boolean) { battleOpen = open; },
    select() { selectedId = 'u1'; },
    look: () => ({ panel: frameRoot !== null, selected: selectedId !== null }),
    take() { const done = { city: shown, turn: turns }; shown = 0; turns = 0; return done; },
  };
  return page;
})()`, { loader: 'ts' });

/** The web as one page: map camera, city panel and battle. */
function webPage() {
  const { window } = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only' });
  const page = window.eval(webCode);
  const map = new page.MapCamera();
  window.addEventListener('keydown', map._onKeyDown);
  window.addEventListener('keyup', map._onKeyUp);
  let battle = null;
  return {
    panel: (open) => page.panel(open),
    battle(open) {
      page.battle(open);
      const [on, off] = ['addEventListener', 'removeEventListener'];
      const call = open ? on : off;
      if (open) battle = new page.Battle();
      window[call]('keydown', battle._onKeyZoom);
      window[call]('keydown', battle._onKeyPanDown);
      window[call]('keyup', battle._onKeyPanUp);
      for (const key of ['_onKeySpeed', '_onKeyToggleBars', '_onKeyPause', '_onKeyManual']) window[call]('keydown', battle[key]);
      if (!open) battle = null;
    },
    key(type, dom) {
      const before = battle?.camDistTarget;
      // The web drops the selection when the panel opens (main.ts:7211). A unit is selected here before every key, so
      // that a key which drops it cannot pass unseen.
      page.select();
      const { panel } = page.look();
      window.document.body.dispatchEvent(new window.KeyboardEvent(type, { ...dom, bubbles: true, cancelable: true }));
      const zoom = battle ? Math.round(Math.log(battle.camDistTarget / before) / -Math.log(0.88)) : 0;
      const now = page.look();
      const acts = battle ? [...battle.acts.splice(0)] : [];
      const { city, turn } = page.take();
      return {
        city, zoom, seen: {
          ...(panel && !now.panel && { closes: true }), ...(!now.selected && { drops: true }), ...(turn && !battle && { turn: true }),
          ...(acts.length && { acts }),
        },
      };
    },
    pan() {
      const has = (...names) => names.some((n) => map.keys.has(n));
      const k = battle?._camPanKeys ?? {
        left: has('a', 'arrowleft'), right: has('d', 'arrowright'), up: has('w', 'arrowup'), down: has('s', 'arrowdown'),
      };
      return [Number(k.right) - Number(k.left), Number(k.down) - Number(k.up)];
    },
  };
}

const map3d = { module: { exports: {} } };
vm.runInNewContext(fs.readFileSync(path.join(front, 'public/map3d/input.js'), 'utf8'), map3d);
const { toWindowInput, toMainCopy } = map3d.module.exports;
const [{ text: cameraKeys }] = esbuild.buildSync({
  entryPoints: [path.join(front, 'src/controller/cameraKeys.ts')], bundle: true, format: 'cjs', write: false,
}).outputFiles;
/** cameraKeys.ts attached to a new page: DOM event -> payloads. */
function mainPage() {
  const listeners = {};
  const page = { module: { exports: {} }, Element: class {}, window: { addEventListener: (type, fn) => { listeners[type] = fn; } } };
  vm.runInNewContext(cameraKeys, page);
  let sent = [];
  page.module.exports.attachCameraKeys({ invoke: async (_, { input }) => { sent.push(input); }, listen: async () => () => {} }, () => true);
  return (event, dom) => {
    sent = [];
    listeners[event]({ target: null, ...dom });
    return sent;
  };
}

/** Own cities from left to right, as the test game has them: Rome of city-panel.json and two more on its row. */
const CITIES = ['Rome', 'Ostia', 'Veii'];
const [{ inputs: OPEN }] = JSON.parse(fs.readFileSync(path.join(__dirname, 'city-panel.json'), 'utf8'));
const toCity = (at) => OPEN.map((input) => (input.kind === 'focusHex' ? { ...input, q: input.q + 5 * at } : input));

const down = (key, code = key, more = {}) => ({ on: 'keydown', dom: { key, code, ...more.dom } });
const up = (key, code = key) => ({ on: 'keyup', dom: { key, code } });
const again = (key, code = key) => down(key, code, { dom: { repeat: true } });
const tap = (...args) => [down(...args), up(args[0], args[1])];
const act = (what) => ({ on: what });
const [OPENS, CLOSES, BATTLE, PEACE] = ['open', 'close', 'battle', 'peace'].map(act);

const KEYS = [
  ...tap('ArrowLeft'), ...tap('ArrowRight'), ...tap('ArrowUp'), ...tap('ArrowDown'),
  ...tap('w', 'KeyW'), ...tap('a', 'KeyA'), ...tap('s', 'KeyS'), ...tap('d', 'KeyD'),
  ...tap(',', 'Comma'), ...tap('.', 'Period'), ...tap('+', 'Equal'), ...tap('-', 'Minus'),
];
const LAYOUTS = [
  ...tap('ArrowLeft', 'Numpad4'), ...tap('ArrowRight', 'Numpad6'), ...tap('ArrowUp', 'Numpad8'),
  ...tap('б', 'Comma'), ...tap('<', 'Comma'), ...tap(';', 'Comma'), ...tap(',', 'KeyM'), ...tap('.', 'KeyE'),
  ...tap(',', 'KeyW'), ...tap('w', 'Comma'), ...tap('v', 'Period'),
];
// Every pair of xkeyboard-config 2.41 (588 layouts) where a key of the panel is a key of the cameras, V, H or P too:
// Dvorak, Dvorak for one hand, BEPO, Colemak-DH, Lithuanian Ratise, French Dvorak, Lao and Georgian with Shift, AltGr.
const SHIFT = { dom: { shiftKey: true } };
const TWO_JOBS = [
  ...tap(',', 'KeyW'), ...tap('w', 'Comma'), ...tap('W', 'Comma', SHIFT), ...tap('v', 'Period'), ...tap(',', 'KeyV'),
  ...tap('.', 'KeyV'), ...tap('v', 'Comma'), ...tap('h', 'Comma'), ...tap('h', 'Period'), ...tap('p', 'Period'), ...tap('p', 'KeyP'),
  ...tap('d', 'Comma'), ...tap('.', 'KeyD', SHIFT), ...tap('S', 'Comma', SHIFT),
  ...tap('v', 'Period', { dom: { ctrlKey: true, altKey: true } }),
];
// The same for the other keys of the map: B, F, G, M (AZERTY, Turkish F, BEPO, Nativo) and N, the end of turn (Ergo-L).
const MAP_KEYS = [
  ...tap(',', 'KeyM'), ...tap('.', 'KeyM'), ...tap(',', 'KeyF', SHIFT), ...tap('b', 'Comma'), ...tap('b', 'Period'),
  ...tap('f', 'Period'), ...tap('g', 'Comma'), ...tap('g', 'Period'),
];
const N_KEYS = [...tap('n', 'Period'), ...tap('.', 'KeyN'), ...tap('b', 'KeyN')];
const ESC = tap('Escape');
const HELD_ESC = [down('Escape'), down('Escape', 'Escape', { dom: { repeat: true } }), up('Escape')];
const ARROWS = [...tap('ArrowLeft'), ...tap('ArrowRight'), ...tap('ArrowUp')];
const both = (name, steps) => ['map3d', 'main'].map((focus) => [`${name}, focus in ${focus}`, focus, steps(focus)]);
const scenes = [
  ...both('battle and panel', () => [OPENS, BATTLE, ...KEYS]),
  ...both('battle without the panel', () => [BATTLE, ...KEYS]),
  ...both('panel without a battle', () => [OPENS, ...KEYS]),
  ...both('no panel and no battle', () => KEYS),
  ...both('other layouts, battle and panel', () => [OPENS, BATTLE, ...LAYOUTS]),
  ...both('other layouts, battle without the panel', () => [BATTLE, ...LAYOUTS]),
  ...both('keys with two jobs, battle and panel', () => [OPENS, BATTLE, ...TWO_JOBS, ...MAP_KEYS, ...N_KEYS]),
  ...both('keys with two jobs, battle without the panel', () => [BATTLE, ...TWO_JOBS, ...MAP_KEYS]),
  ...both('keys with two jobs, panel without a battle', () => [OPENS, ...TWO_JOBS, ...MAP_KEYS, ...N_KEYS]),
  ...both('keys with two jobs, no panel and no battle', () => [...TWO_JOBS, ...MAP_KEYS, ...N_KEYS]),
  ...both('w on the comma held while the panel opens and closes', () => [
    BATTLE, down('w', 'Comma'), OPENS, again('w', 'Comma'), CLOSES, up('w', 'Comma'), PEACE]),
  ...both('Escape in a battle under the panel, then without it', () => [OPENS, BATTLE, ...ARROWS, ...ESC, ...ARROWS, ...ESC]),
  ...both('Escape in a battle that began before the panel', () => [BATTLE, OPENS, ...ESC, ...ESC, ...KEYS.slice(8, 12)]),
  ...both('Escape held in a battle under the panel', () => [OPENS, BATTLE, ...HELD_ESC]),
  ...both('Escape in a battle without the panel', () => [BATTLE, ...ESC, ...HELD_ESC, ...ARROWS]),
  ...both('Escape under the panel, then a battle', () => [OPENS, ...ESC, BATTLE, ...ESC, ...ARROWS]),
  ...both('Escape on the map', () => [...ESC, OPENS, ...ESC, ...ESC]),
  ...['ArrowLeft', 'ArrowRight'].flatMap((key) => [
    ...both(`${key} held while the panel opens`, () => [BATTLE, down(key), OPENS, again(key), again(key), up(key)]),
    ...both(`${key} held while the panel closes`, () => [OPENS, BATTLE, down(key), CLOSES, again(key), up(key)]),
    ...both(`${key} held over the whole panel`, () => [BATTLE, down(key), OPENS, again(key), CLOSES, up(key), PEACE]),
    ...both(`${key} held while a battle opens and ends under the panel`, () => [
      OPENS, down(key), BATTLE, again(key), PEACE, again(key), up(key)]),
    ...both(`${key} held from the map through panel and battle`, () => [
      down(key), OPENS, BATTLE, again(key), PEACE, CLOSES, up(key)]),
    ...both(`${key} released in the battle`, () => [down(key), OPENS, BATTLE, up(key), PEACE, CLOSES]),
    ...both(`${key} still held when all is closed`, () => [OPENS, BATTLE, down(key), CLOSES, PEACE, again(key), up(key)]),
  ]),
  ...both('up and an arrow of the panel at once', () => [
    OPENS, BATTLE, down('ArrowUp'), down('ArrowRight'), up('ArrowRight'), up('ArrowUp')]),
];

const out = scenes.map(([name, focus, steps]) => {
  const page = webPage();
  const main = mainPage();
  const open = { panel: false, battle: false };
  let at = 0;
  const lines = steps.map(({ on, dom }) => {
    if (on === 'open' || on === 'close') {
      open.panel = on === 'open';
      page.panel(open.panel);
      if (open.panel) at = 0;
      return { on, sent: open.panel ? OPEN : [{ kind: 'restoreFocus' }], pan: page.pan() };
    }
    if (on === 'battle' || on === 'peace') {
      open.battle = on === 'battle';
      page.battle(open.battle);
      return { on, pan: page.pan() };
    }
    const { city, zoom, seen } = page.key(on, dom);
    const line = { on, dom, sent: [], pan: page.pan(), ...(zoom && { zoom }), ...(city && { city }), ...seen };
    if (focus === 'main') line.sent = city ? [] : main(on, dom);
    else {
      const copy = toMainCopy(on, dom);
      line.sent = [toWindowInput(on, dom, 1), copy].filter((p) => p);
      // A key of `main` is the payload with all its fields: the copy, or the one payload of a game key.
      const own = line.sent.find((p) => p.kind === 'keyDown' && 'code' in p);
      if (city || line.closes || (own && !own.panelOnly && !open.battle)) {
        line.event = { key: dom.key, code: dom.code, repeat: !!own?.repeat };
      }
    }
    if (line.closes) {
      open.panel = false;
      line.follows = [{ kind: 'restoreFocus' }];
    } else if (on === 'keydown' && dom.key === 'Escape' && (line.event || focus === 'main')) {
      // No panel took it: `main` tells the 3D window, where a battle ignores it and the map drops the selection.
      line.follows = [{ kind: 'keyDown', key: 'Escape' }];
    }
    if (line.city) {
      at = (at + city + CITIES.length) % CITIES.length;
      line.follows = toCity(at);
    }
    return line;
  });
  return `  {"name": ${JSON.stringify(name)}, "focus": "${focus}", "steps": [\n${lines.map((l) => `    ${JSON.stringify(l)}`).join(',\n')}\n  ]}`;
});
process.stdout.write(`[\n${out.join(',\n')}\n]\n`);
