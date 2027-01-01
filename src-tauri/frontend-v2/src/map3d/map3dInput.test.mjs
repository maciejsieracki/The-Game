// Integration test of the 3D window input sender (R-CLAUDE-R3D-WEJSCIE-DIAG-20261222):
// DOM event -> listener of public/map3d/input.js -> __TAURI__.core.invoke('gpu3d_input', {input})
// with a FROZEN core (as Tauri 2.11.5 ships it). The invoke payloads must equal the
// fixture src-tauri/src/gpu3d/testdata/map3d-input.json, which the Rust test
// `gpu3d::camera::tests::page_payloads_reach_camera_input` feeds through
// `parse_input("map3d", ..)` into `CameraRig` / `CameraInput`.
// Run: node --test src/map3d/map3dInput.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const SCRIPT = readFileSync(here('../../public/map3d/input.js'), 'utf8');
const CLICKS = JSON.parse(readFileSync(here('../../../src/gpu3d/testdata/map-click.json'), 'utf8'));
const BATTLE_KEYS = JSON.parse(readFileSync(here('../../../src/gpu3d/testdata/battle-keys.json'), 'utf8'));
const BATTLE_MOUSE = JSON.parse(readFileSync(here('../../../src/gpu3d/testdata/battle-mouse.json'), 'utf8'));
const MAP_DRAG = JSON.parse(readFileSync(here('../../../src/gpu3d/testdata/map-drag.json'), 'utf8'));
const MOUSE_BUTTONS = JSON.parse(readFileSync(here('../../../src/gpu3d/testdata/mouse-buttons.json'), 'utf8'));
const KEY_LAYOUTS = JSON.parse(readFileSync(here('../../../src/gpu3d/testdata/key-layouts.json'), 'utf8'));
const FIXTURE = JSON.parse(readFileSync(here('../../../src/gpu3d/testdata/map3d-input.json'), 'utf8'));

function target() {
  const listeners = {};
  return {
    listeners,
    addEventListener(type, fn) {
      (listeners[type] ||= []).push(fn);
    },
    fire(type, e) {
      for (const fn of listeners[type] || []) fn({ preventDefault() {}, ...e });
    },
  };
}

function load({ fail = false, dpr = 1.5 } = {}) {
  const calls = [];
  const core = Object.freeze({
    invoke(cmd, args) {
      calls.push({ cmd, args });
      return fail ? Promise.reject(new Error('denied')) : Promise.resolve(null);
    },
  });
  const doc = target();
  doc.documentElement = target();
  doc.body = { focus() {} };
  const win = target();
  win.document = doc;
  win.devicePixelRatio = dpr;
  win.__TAURI__ = Object.freeze({ core });
  vm.runInNewContext(SCRIPT, { window: win });
  return { win, doc, calls };
}

// Every camera key of the web (camera.ts:278-281) with modifiers, chords and
// keys that are not camera keys; the Rust test
// `gpu3d::tests::page_keys_pan_the_camera_like_the_web` replays the payloads.
const KEY_SESSION = [
  ['keyup', { key: 'W', shiftKey: true }],
  ['keydown', { key: 'ArrowUp' }],
  ['keyup', { key: 'ArrowUp' }],
  ['keydown', { key: 'ArrowDown' }],
  ['keyup', { key: 'ArrowDown' }],
  ['keydown', { key: 'ArrowLeft' }],
  ['keyup', { key: 'ArrowLeft' }],
  ['keydown', { key: 'ArrowRight' }],
  ['keyup', { key: 'ArrowRight' }],
  ['keydown', { key: 'a' }],
  ['keyup', { key: 'a' }],
  ['keydown', { key: 's', ctrlKey: true }],
  ['keyup', { key: 's', ctrlKey: true }],
  ['keydown', { key: 'D', shiftKey: true }],
  ['keyup', { key: 'd' }],
  ['keydown', { key: 'w' }],
  ['keydown', { key: 'd' }],
  ['keydown', { key: 's' }],
  ['keyup', { key: 'w' }],
  ['keyup', { key: 's' }],
  ['keyup', { key: 'd' }],
  ['keydown', { key: '+' }],
  ['keydown', { key: '-' }],
  ['keydown', { key: '=' }],
  ['keydown', { key: '_' }],
  ['keydown', { key: 'q' }],
  ['keydown', { key: 'e' }],
  ['keydown', { key: ' ' }],
  ['keydown', { key: 'Home' }],
  ['keydown', { key: 'PageUp' }],
  ['keydown', { key: 'Shift' }],
];

// Objects from the vm context have foreign prototypes: compare plain copies.
const plain = (v) => JSON.parse(JSON.stringify(v));
const tick = () => new Promise((r) => setTimeout(r, 0));

test('DOM events reach invoke(gpu3d_input) with the fixture payloads and are counted', async () => {
  const { win, doc, calls } = load();
  doc.fire('pointerdown', { button: 0, clientX: 100, clientY: 40 });
  doc.fire('pointermove', { clientX: 110.5, clientY: 42 });
  doc.fire('pointerup', { button: 0, clientX: 110.5, clientY: 42 });
  doc.fire('pointercancel', {});
  win.fire('wheel', { clientX: 20, clientY: 30, deltaY: -120 });
  win.fire('keydown', { key: 'w', repeat: false });
  win.fire('keydown', { key: 'ArrowUp', repeat: true });
  win.fire('keyup', { key: 'ArrowUp' });
  win.fire('blur', {});
  doc.documentElement.fire('pointerleave', {});
  for (const [type, e] of KEY_SESSION) win.fire(type, e);
  await tick();
  assert.ok(calls.every((c) => c.cmd === 'gpu3d_input'));
  // Each arrow goes out a second time for the `main` window; testdata/map-keys.json has the payload of the copy. So does
  // Ctrl+S, the quick save (testdata/save-keys.json).
  const sent = plain(calls.map((c) => c.args.input));
  const isCopy = (i) => i.key.startsWith('Arrow') && 'code' in i;
  const isSaveCopy = (i) => 'ctrlKey' in i;
  assert.deepEqual(sent.filter((i) => !('key' in i && (isCopy(i) || isSaveCopy(i)))), FIXTURE);
  const arrows = FIXTURE.filter((i) => i.kind === 'keyDown' && i.key.startsWith('Arrow')).map((i) => i.key);
  assert.deepEqual(sent.filter((i) => 'key' in i && isCopy(i)).map((i) => i.key), arrows);
  assert.deepEqual(sent.filter((i) => isSaveCopy(i)),
    [{ kind: 'keyDown', key: 's', code: '', repeat: false, ctrlKey: true, metaKey: false }]);
  const total = FIXTURE.length + arrows.length + 1;
  assert.deepEqual(plain(win.civMap3dInput.stats()), { sent: total, ok: total, err: 0, lastError: null });
});

// The Rust tests of `gpu3d/map_click.rs` replay the payloads into the window loop.
test('mouse gestures of the map click send the fixture payloads', () => {
  for (const { name, dpr, events, sent } of CLICKS) {
    const { doc, calls } = load({ dpr });
    for (const [type, e] of events) doc.fire(type, e);
    assert.deepEqual(plain(calls.map((c) => c.args.input)), sent, `${name} @${dpr}`);
  }
});

// The Rust test `gpu3d::battle_camera::tests::mouse_moves_the_battle_camera_like_the_web` replays the payloads.
test('mouse gestures of a battle send the fixture payloads, the page does not scroll or zoom', () => {
  const windowEvents = ['wheel', 'keydown', 'keyup', 'blur'];
  for (const { name, dpr, steps } of BATTLE_MOUSE) {
    const { win, doc, calls } = load({ dpr });
    steps.forEach(({ event, dom, sent }, i) => {
      if (!dom) return;
      const on = event === 'pointerleave' ? doc.documentElement : windowEvents.includes(event) ? win : doc;
      let prevented = false;
      on.fire(event, { ...dom, preventDefault: () => { prevented = true; } });
      // An arrow goes out a second time, for the `main` window.
      assert.deepEqual(plain(calls.splice(0)[0].args.input), sent, `${name} @${dpr} ${i}: ${event}`);
      assert.equal(prevented, event === 'wheel', `${name} @${dpr} ${i}: ${event}`);
    });
  }
});

// The Rust test `gpu3d::battle_camera::tests::a_drag_of_the_map_goes_on_under_a_battle_like_the_web` replays the payloads.
test('a drag of the map with battles over it sends the fixture payloads', () => {
  const windowEvents = ['wheel', 'keydown', 'keyup', 'blur'];
  for (const { name, dpr, steps } of MAP_DRAG) {
    const { win, doc, calls } = load({ dpr });
    steps.forEach(({ event, dom, sent }, i) => {
      if (!dom) return;
      const on = event === 'pointerleave' ? doc.documentElement : windowEvents.includes(event) ? win : doc;
      on.fire(event, dom);
      assert.deepEqual(plain(calls.splice(0)[0].args.input), sent, `${name} @${dpr} ${i}: ${event}`);
    });
  }
});

// `dom` was recorded in Chromium. The Rust tests `gpu3d::battle_camera::tests::several_buttons_work_like_in_the_web` and
// `gpu3d::map_click::tests::several_buttons_click_like_in_the_web` replay the payloads.
test('several mouse buttons at once send the fixture payloads', () => {
  let chords = 0;
  for (const { name, steps } of MOUSE_BUTTONS) {
    const { doc, calls } = load({ dpr: 1 });
    steps.forEach(({ do: what, dom, sent }, i) => {
      for (const [type, button, buttons, clientX, clientY] of dom) doc.fire(type, { button, buttons, clientX, clientY });
      assert.deepEqual(plain(calls.splice(0).map((c) => c.args.input)), sent, `${name} ${i}: ${what}`);
      // One press or release of the player is one payload besides the moves.
      if (/^[+-]/.test(what)) assert.equal(sent.filter((s) => s.kind !== 'mouseMove').length, 1, `${name} ${i}: ${what}`);
      chords += sent.filter((s) => s.kind.startsWith('button')).length;
    });
  }
  assert.ok(chords > 300, String(chords));
});

// Right button alone: the last release comes as `pointerup` (buttons 0) and its `mouseup` sends nothing, because
// `otherButtonsHeld` is false there. A release with the left still held comes as `mouseup` only (buttonUp).
// Fixture: mouse-buttons.json, steps "map: +R -R -R" and "map: +L+R -R-L -R". The Rust test
// `gpu3d::map_click::tests::a_right_release_drops_the_selection` replays the payloads.
test('the right button release sends the fixture payloads', () => {
  const { doc, calls } = load({ dpr: 1 });
  doc.fire('pointerup', { button: 2, buttons: 0, clientX: 610, clientY: 410 });
  doc.fire('mouseup', { button: 2, buttons: 0, clientX: 610, clientY: 410 });
  assert.deepEqual(plain(calls.splice(0).map((c) => c.args.input)), [{ kind: 'mouseRelease', button: 2, x: 610, y: 410 }]);
  doc.fire('mouseup', { button: 2, buttons: 1, clientX: 640, clientY: 400 });
  assert.deepEqual(plain(calls.splice(0).map((c) => c.args.input)), [{ kind: 'buttonUp', button: 2, x: 640, y: 400 }]);
});

// The Rust test `gpu3d::siege_tests::battle_keys_do_what_the_fixture_says` replays the payloads.
test('battle keys V, H and P send the fixture payloads, the keys without a port send what they did', () => {
  for (const { dom, sent, copy } of BATTLE_KEYS) {
    const { win, calls } = load();
    win.fire('keydown', dom);
    // `copy`: V at the place of the period (Dvorak) goes out a second time, for the city panel in `main`.
    assert.deepEqual(plain(calls.map((c) => c.args.input)), copy ? [sent, copy] : [sent], JSON.stringify(dom));
  }
});

// The Rust tests `gpu3d::battle_camera::tests::keyboard_layouts_pan_the_battle_and_the_map_like_the_web`,
// `no_key_stays_held_over_the_start_and_the_end_of_a_battle` and
// `gpu3d::siege_tests::keyboard_layouts_work_the_battle_keys_like_the_web` replay the payloads.
test('keyboard layouts: every key event sends the fixture payloads', () => {
  for (const { name, steps } of KEY_LAYOUTS) {
    const { win, calls } = load();
    steps.forEach(({ event, dom, sent }, i) => {
      win.fire(event, dom);
      assert.deepEqual(plain(calls.splice(0).map((c) => c.args.input)), sent, `${name} ${i}: ${event} ${JSON.stringify(dom)}`);
    });
  }
});

test('held key: every repeat is sent, as the web camera listener takes them', () => {
  const { win, calls } = load();
  win.fire('keydown', { key: 'd', repeat: false });
  win.fire('keydown', { key: 'd', repeat: true });
  win.fire('keydown', { key: 'd', repeat: true });
  assert.deepEqual(plain(calls.map((c) => c.args.input)), Array(3).fill({ kind: 'keyDown', key: 'd' }));
});

// Web dblclick (main.ts:32721) moves no camera. input.js does not listen for
// 'dblclick': a double click reaches the window as two press/release pairs
// (browser order: pointerdown, mousedown, pointerup, mouseup), and the dblclick
// event itself sends nothing. Coordinates at dpr 1.5.
test('a double click sends two press/release pairs and no dblclick input', async () => {
  const { win, doc, calls } = load();
  const at = { button: 0, clientX: 100, clientY: 40 };
  for (let i = 0; i < 2; i += 1) {
    doc.fire('pointerdown', { ...at, buttons: 1 });
    doc.fire('mousedown', { ...at, buttons: 1 });
    doc.fire('pointerup', { ...at, buttons: 0 });
    doc.fire('mouseup', { ...at, buttons: 0 });
  }
  doc.fire('dblclick', { ...at, buttons: 0, detail: 2 });
  await tick();
  assert.deepEqual(
    plain(calls.map((c) => c.args.input)),
    [
      { kind: 'mouseDown', button: 0, x: 150, y: 60 },
      { kind: 'mouseRelease', button: 0, x: 150, y: 60 },
      { kind: 'mouseDown', button: 0, x: 150, y: 60 },
      { kind: 'mouseRelease', button: 0, x: 150, y: 60 },
    ]
  );
  assert.equal(plain(win.civMap3dInput.stats()).sent, 4);
});

test('rejected invokes are counted as err with the message', async () => {
  const { win, doc } = load({ fail: true });
  doc.fire('pointerup', {});
  await tick();
  assert.deepEqual(plain(win.civMap3dInput.stats()), { sent: 1, ok: 0, err: 1, lastError: 'denied' });
});

test('a wrapper assigned to the frozen core.invoke is ignored (why trial #3 counted 0)', () => {
  const { win, doc, calls } = load();
  let wrapped = 0;
  const core = win.__TAURI__.core;
  const orig = core.invoke;
  try {
    core.invoke = () => wrapped++;
  } catch {
    // strict mode would throw; the sloppy WebDriver script ignored it silently
  }
  doc.fire('pointerup', {});
  assert.equal(core.invoke, orig);
  assert.equal(wrapped, 0);
  assert.equal(calls.length, 1);
});
