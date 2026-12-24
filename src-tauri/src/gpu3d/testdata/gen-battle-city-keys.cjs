// Regenerates battle-city-keys.json: keys under an open city panel, with and without a battle over the map.
//   node src/gpu3d/testdata/gen-battle-city-keys.cjs > src/gpu3d/testdata/battle-city-keys.json   (in src-tauri/, needs the pin)
// `pan` / `zoom` / `city` = what the web does: its own listeners (cut out of the files of the pin, not rewritten) get
// each event on one jsdom page: `bindCityUxNavKeys` (cityUxFrame.ts:119-153), `_onKeyZoom`, `_setPanKey`
// (battleScene.ts:10802-10838) and `_onKeyDown` / `_onKeyUp` (render/camera.ts:222-223).
// `pan` = [right, down] of the camera on the screen (of the battle while there is one, else of the map), `zoom` = steps
// (+1 out), `city` = the panel shows the previous (-1) or the next (1) city.
// `sent` = payloads of the window with the focus: the real input.js, or cameraKeys.ts behind the listener of the panel.
// `event` = what Rust hands to `main` for a key of the 3D window, `follows` = what `main` answers (camera to the city).
// `webCity` = the web, where the port differs; `note` says why.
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
const { code: webCode } = esbuild.transformSync(`
  let frameRoot: unknown = null;
  let shown = 0;
  function navigateCityPanel(dir: -1 | 1): void { shown += dir; }
  ${cut(web('ui/cityUxFrame.ts'), 'let cityUxNavKeyHandler', 'export function getCityUxLayoutMetrics')}
  ${cut(battleScene, 'function isEditableTarget(', '\n}\n')}\n}
  class Battle {
    camDistTarget = 1;
    _camPanKeys = { left: false, right: false, up: false, down: false };
    _setZoomTarget(dist: number): void { this.camDistTarget = dist; }
    ${cut(battleScene, 'private readonly _onKeyZoom', '/** Ogranicza cel kamery')}
  }
  class MapCamera {
    keys = new Set<string>();
    ${cut(web('render/camera.ts'), 'private _onKeyDown', 'private _bind()')}
  }
  const page = {
    Battle, MapCamera,
    panel(open: boolean) { frameRoot = open ? {} : null; if (open) bindCityUxNavKeys(); else unbindCityUxNavKeys(); },
    takeCity() { const dir = shown; shown = 0; return dir; },
  };
  page;
`, { loader: 'ts' });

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
      const [on, off] = ['addEventListener', 'removeEventListener'];
      const call = open ? on : off;
      if (open) battle = new page.Battle();
      window[call]('keydown', battle._onKeyZoom);
      window[call]('keydown', battle._onKeyPanDown);
      window[call]('keyup', battle._onKeyPanUp);
      if (!open) battle = null;
    },
    key(type, dom) {
      const before = battle?.camDistTarget;
      window.document.body.dispatchEvent(new window.KeyboardEvent(type, { ...dom, bubbles: true, cancelable: true }));
      const zoom = battle ? Math.round(Math.log(battle.camDistTarget / before) / -Math.log(0.88)) : 0;
      return { city: page.takeCity(), zoom };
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
  page.module.exports.attachCameraKeys({ invoke: async (_, { input }) => { sent.push(input); } }, () => true);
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

const down = (key, code = key, more = {}) => ({ on: 'keydown', dom: { key, code, ...more.dom }, ...(more.note && more) });
const up = (key, code = key) => ({ on: 'keyup', dom: { key, code } });
const again = (key, code = key) => down(key, code, { dom: { repeat: true } });
const tap = (...args) => [down(...args), up(args[0], args[1])];
const act = (what) => ({ on: what });
const [OPENS, CLOSES, BATTLE, PEACE] = ['open', 'close', 'battle', 'peace'].map(act);
const DVORAK = 'the 3D window sends one payload for this key and it is a key of a camera: no camera moves, the city stays';

const KEYS = [
  ...tap('ArrowLeft'), ...tap('ArrowRight'), ...tap('ArrowUp'), ...tap('ArrowDown'),
  ...tap('w', 'KeyW'), ...tap('a', 'KeyA'), ...tap('s', 'KeyS'), ...tap('d', 'KeyD'),
  ...tap(',', 'Comma'), ...tap('.', 'Period'), ...tap('+', 'Equal'), ...tap('-', 'Minus'),
];
const LAYOUTS = (note) => [
  ...tap('ArrowLeft', 'Numpad4'), ...tap('ArrowRight', 'Numpad6'), ...tap('ArrowUp', 'Numpad8'),
  ...tap('б', 'Comma'), ...tap('<', 'Comma'), ...tap(';', 'Comma'), ...tap(',', 'KeyM'), ...tap('.', 'KeyE'),
  ...tap(',', 'KeyW', note), ...tap('w', 'Comma', note), ...tap('v', 'Period', note),
];
const both = (name, steps) => ['map3d', 'main'].map((focus) => [`${name}, focus in ${focus}`, focus, steps(focus)]);
const only3d = (focus) => (focus === 'map3d' ? { note: DVORAK } : {});
const scenes = [
  ...both('battle and panel', () => [OPENS, BATTLE, ...KEYS]),
  ...both('battle without the panel', () => [BATTLE, ...KEYS]),
  ...both('panel without a battle', () => [OPENS, ...KEYS]),
  ...both('no panel and no battle', () => KEYS),
  ...both('other layouts, battle and panel', (focus) => [OPENS, BATTLE, ...LAYOUTS(only3d(focus))]),
  ...both('other layouts, battle without the panel', () => [BATTLE, ...LAYOUTS({})]),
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
  const lines = steps.map(({ on, dom, note }) => {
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
    const { city, zoom } = page.key(on, dom);
    const line = { on, dom, sent: [], pan: page.pan(), ...(zoom && { zoom }), ...(city && { city }) };
    if (focus === 'main') line.sent = city ? [] : main(on, dom);
    else {
      const copy = toMainCopy(on, dom);
      line.sent = [toWindowInput(on, dom, 1), copy].filter((p) => p);
      if (note && city) {
        delete line.city;
        Object.assign(line, { webCity: city, note });
      } else if (copy ? city || !open.battle : city) line.event = { key: dom.key, code: dom.code, repeat: !!copy?.repeat };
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
