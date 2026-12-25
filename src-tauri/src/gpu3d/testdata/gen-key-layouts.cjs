// Regenerates key-layouts.json from frontend-v2/public/map3d/input.js and frontend-v2/src/controller/cameraKeys.ts:
//   node src/gpu3d/testdata/gen-key-layouts.cjs > src/gpu3d/testdata/key-layouts.json
// `sent` = every payload of the real script for a DOM event with the `key` and `code` a browser gives on that layout.
// `main` = what the real cameraKeys.ts sends when the `main` window has the focus instead; the web is one page, so the
// result is the same.
// `battle` / `map` = pan [right, down] while the keys stand as after the event: web battleScene.ts:10814-10834 (by
// `code`) and render/camera.ts:222-281 (by `key`) @07d2fbd72. `zoom` = steps of battleScene.ts:10802-10811 (+1 out),
// `acts` = battle keys (:10869-10925). `webBattle` / `webMap` = the web, where the port differs on purpose.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const src = fs.readFileSync(path.join(__dirname, '../../../frontend-v2/public/map3d/input.js'), 'utf8');
const sandbox = { module: { exports: {} } };
vm.runInNewContext(src, sandbox);
const { toWindowInput, toMainCopy } = sandbox.module.exports;

const front = path.join(__dirname, '../../../frontend-v2');
const { buildSync } = require(path.join(front, 'node_modules/esbuild'));
const [{ text: cameraKeys }] = buildSync({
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

const NONE = [0, 0];
const L = [-1, 0];
const R = [1, 0];
const U = [0, -1];
const D = [0, 1];
const step = (event, key, code, battle, map, more = {}) => ({ event, battle, map, ...more, dom: { key, code, ...more.dom } });
const down = (...args) => step('keydown', ...args);
const up = (key, code, battle = NONE, map = NONE, more) => step('keyup', key, code, battle, map, more);
/** One key pressed and released. */
const tap = (key, code, battle, map, more) => [down(key, code, battle, map, more), up(key, code, NONE, NONE, { dom: more?.dom })];
const ALT_GR = { dom: { ctrlKey: true, altKey: true } };
const SHIFT = { dom: { shiftKey: true } };
const REPEAT = { dom: { repeat: true } };

const cases = [
  ['QWERTY', [
    ...tap('w', 'KeyW', U, U), ...tap('a', 'KeyA', L, L), ...tap('s', 'KeyS', D, D), ...tap('d', 'KeyD', R, R),
    ...tap('ArrowUp', 'ArrowUp', U, U), ...tap('ArrowLeft', 'ArrowLeft', L, L),
    ...tap('ArrowDown', 'ArrowDown', D, D), ...tap('ArrowRight', 'ArrowRight', R, R),
    ...tap('q', 'KeyQ', NONE, NONE), ...tap('z', 'KeyZ', NONE, NONE),
    ...tap('+', 'Equal', NONE, NONE, { ...SHIFT, zoom: -1 }), ...tap('-', 'Minus', NONE, NONE, { zoom: 1 }),
    ...tap('+', 'NumpadAdd', NONE, NONE, { zoom: -1 }), ...tap('-', 'NumpadSubtract', NONE, NONE, { zoom: 1 }),
    ...tap('v', 'KeyV', NONE, NONE, { acts: ['speed'] }), ...tap('h', 'KeyH', NONE, NONE, { acts: ['bars'] }),
    ...tap('p', 'KeyP', NONE, NONE, { acts: ['pause'] }),
  ]],
  ['AZERTY', [
    ...tap('z', 'KeyW', U, NONE), ...tap('q', 'KeyA', L, NONE), ...tap('s', 'KeyS', D, D), ...tap('d', 'KeyD', R, R),
    ...tap('w', 'KeyZ', NONE, U), ...tap('a', 'KeyQ', NONE, L),
    ...tap('=', 'Equal', NONE, NONE, { zoom: -1 }), ...tap('-', 'Digit6', NONE, NONE, { zoom: 1 }),
  ]],
  ['AZERTY: the physical A and Q at once', [
    down('q', 'KeyA', L, NONE), down('a', 'KeyQ', L, L), up('q', 'KeyA', NONE, L), up('a', 'KeyQ'),
  ]],
  ['Cyrillic', [
    ...tap('ц', 'KeyW', U, NONE), ...tap('ф', 'KeyA', L, NONE), ...tap('ы', 'KeyS', D, NONE), ...tap('в', 'KeyD', R, NONE),
    ...tap('ArrowLeft', 'ArrowLeft', L, L), ...tap('м', 'KeyV', NONE, NONE, { acts: ['speed'] }),
    ...tap('р', 'KeyH', NONE, NONE), ...tap('з', 'KeyP', NONE, NONE),
  ]],
  ['Dvorak', [
    ...tap(',', 'KeyW', U, NONE), ...tap('a', 'KeyA', L, L), ...tap('o', 'KeyS', D, NONE), ...tap('e', 'KeyD', R, NONE),
    ...tap('w', 'Comma', NONE, U), ...tap('s', 'Semicolon', NONE, D), ...tap('d', 'KeyH', NONE, R),
  ]],
  ['AltGr, Polish layout on Windows', [
    ...tap('ą', 'KeyA', L, NONE, ALT_GR), ...tap('ś', 'KeyS', D, NONE, ALT_GR), ...tap('w', 'KeyW', U, U, ALT_GR),
    ...tap('v', 'KeyV', NONE, NONE, ALT_GR),
  ]],
  ['Caps Lock and Shift', [
    ...tap('W', 'KeyW', U, U), ...tap('A', 'KeyA', L, L, SHIFT), ...tap('Ц', 'KeyW', U, NONE), ...tap('Q', 'KeyA', L, NONE, SHIFT),
  ]],
  ['Shift released before the key', [
    down('Shift', 'ShiftLeft', NONE, NONE, SHIFT), down('D', 'KeyD', R, R, SHIFT), up('Shift', 'ShiftLeft', R, R),
    down('d', 'KeyD', R, R, REPEAT), up('d', 'KeyD'),
  ]],
  ['layout switched while the key is held', [
    down('w', 'KeyW', U, U), up('ц', 'KeyW', NONE, NONE, { webMap: U }),
    { ...up('w', 'KeyW'), note: 'the web map needs a second release' },
    down('d', 'KeyD', R, R), down('в', 'KeyD', R, R, REPEAT), up('в', 'KeyD', NONE, NONE, { webMap: R }), up('d', 'KeyD'),
  ]],
  ['layout switched while a letter of the map is held', [
    down('w', 'Comma', NONE, U), up('б', 'Comma', NONE, NONE, { webMap: U }), { ...up('w', 'Comma'), note: 'the web map needs a second release' },
  ]],
  ['AltGr pressed while the key is held', [
    down('a', 'KeyA', L, L), down('ą', 'KeyA', L, L, { dom: { ctrlKey: true, altKey: true, repeat: true } }),
    up('ą', 'KeyA', NONE, NONE, { ...ALT_GR, webMap: L }), up('a', 'KeyA'),
  ]],
  ['blur with keys held', [
    down('z', 'KeyW', U, NONE), down('d', 'KeyD', [1, -1], R), { event: 'blur', dom: {}, battle: [1, -1], map: R },
    up('z', 'KeyW', R, R), up('d', 'KeyD'),
  ]],
  ['two keys of one direction', [
    down('w', 'KeyW', U, U), down('ArrowUp', 'ArrowUp', U, U), up('w', 'KeyW', NONE, U), up('ArrowUp', 'ArrowUp'),
  ]],
  ['numpad arrows (NumLock off)', [
    ...tap('ArrowLeft', 'Numpad4', NONE, L), ...tap('ArrowUp', 'Numpad8', NONE, U),
  ]],
  ['keys with two jobs', [
    ...tap('d', 'KeyV', NONE, R, { acts: ['speed'], note: 'Colemak-DH' }),
    ...tap('v', 'KeyW', U, NONE, { acts: ['speed'], note: 'Neo' }),
    ...tap('p', 'KeyV', NONE, NONE, { acts: ['speed', 'pause'], note: 'Neo' }),
    ...tap('h', 'KeyD', R, NONE, { acts: ['bars'], note: 'Workman' }),
    ...tap('n', 'KeyD', R, NONE, { note: 'Halmak: also the end of turn on the map' }),
  ]],
  ['no code: by the key, as before', [
    ...tap('w', '', U, U, { webBattle: NONE }), ...tap('D', '', R, R, { webBattle: NONE }),
    ...tap('ArrowDown', '', D, D, { webBattle: NONE }), ...tap('z', '', NONE, NONE),
  ]],
];

const out = cases.map(([name, steps]) => {
  const main = mainPage();
  const lines = steps.map((s) => {
    const sent = [toWindowInput(s.event, s.dom, 1), toMainCopy(s.event, s.dom)].filter((p) => p);
    const { event, dom, ...rest } = s;
    return '    ' + JSON.stringify({ event, dom, sent, main: main(event, dom), ...rest });
  });
  return `  {"name": ${JSON.stringify(name)}, "steps": [\n${lines.join(',\n')}\n  ]}`;
});
process.stdout.write(`[\n${out.join(',\n')}\n]\n`);
