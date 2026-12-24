// Testy capture-settle.mjs (node --test tools/dom-harness/capture-settle.test.mjs). Przeglądarka jest zastąpiona atrapą.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { forceFullRepaint, settleForCapture } from './capture-settle.mjs';

const saved = {
  document: globalThis.document,
  window: globalThis.window,
  requestAnimationFrame: globalThis.requestAnimationFrame,
};
afterEach(() => {
  globalThis.document = saved.document;
  globalThis.window = saved.window;
  globalThis.requestAnimationFrame = saved.requestAnimationFrame;
});

/** Atrapa <html>: `style.display` zapisuje każdą zmianę do `log` (kolejność względem klatek RAF). */
function fakeRoot(log, display = '') {
  const attrs = new Map([['style', '']]);
  const style = {
    _display: display,
    get display() { return this._display; },
    set display(v) { this._display = v; log.push(`display=${v || '""'}`); },
  };
  return {
    style,
    getAttribute: (n) => (attrs.has(n) ? attrs.get(n) : null),
    removeAttribute: (n) => { attrs.delete(n); log.push(`remove-attr:${n}`); },
  };
}

/** Atrapa elementu z przewinięciem i opcjonalną obsługą fokusu/zaznaczenia. */
function fakeEl(name, { scrollTop = 0, scrollLeft = 0, selection } = {}) {
  const el = {
    name,
    scrollTop,
    scrollLeft,
    isConnected: true,
    focusCalls: 0,
    focus() { this.focusCalls++; },
  };
  if (selection) {
    el.selectionStart = selection[0];
    el.selectionEnd = selection[1];
    el.selectionDirection = 'none';
    el.setSelectionRange = (s, e) => { el.selectionStart = s; el.selectionEnd = e; };
  }
  return el;
}

/** Klatki RAF: każda rejestruje się w `log`, ale wykonuje się po jednym `setTimeout`. */
function installFrames(log) {
  globalThis.requestAnimationFrame = (cb) => { log.push('raf'); setTimeout(cb, 0); };
}

test('settleForCapture czeka na fonty i zwraca ich stan (bez decode i bez czekania na animacje)', async () => {
  globalThis.document = { fonts: { ready: Promise.resolve(), status: 'loaded' } };
  assert.deepEqual(await settleForCapture(), { fonts: 'loaded' });
});

test('forceFullRepaint: display:none, dwie klatki, przywrócenie, usunięcie pustego style, dwie klatki', async () => {
  const log = [];
  const root = fakeRoot(log);
  globalThis.document = { documentElement: root, querySelectorAll: () => [], activeElement: null };
  globalThis.window = { scrollX: 0, scrollY: 0, scrollTo: () => log.push('scrollTo') };
  installFrames(log);
  const res = await forceFullRepaint();
  assert.deepEqual(log, [
    'display=none', 'raf', 'raf',
    'display=""', 'remove-attr:style',
    'raf', 'raf',
  ]);
  assert.deepEqual(res, { scrolled: 0, window: false, focusRestored: null });
});

test('forceFullRepaint przywraca poprzednią wartość display i nie usuwa niepustego style', async () => {
  const log = [];
  const root = fakeRoot(log, 'flex');
  root.getAttribute = () => 'display: flex';
  globalThis.document = { documentElement: root, querySelectorAll: () => [], activeElement: null };
  globalThis.window = { scrollX: 0, scrollY: 0, scrollTo: () => log.push('scrollTo') };
  installFrames(log);
  await forceFullRepaint();
  assert.equal(root.style.display, 'flex');
  assert.equal(log.includes('remove-attr:style'), false);
});

test('forceFullRepaint zachowuje przewinięcia elementów i okna (display:none je resetuje)', async () => {
  const log = [];
  const root = fakeRoot(log);
  const content = fakeEl('content', { scrollTop: 420, scrollLeft: 0 });
  const list = fakeEl('list', { scrollTop: 0, scrollLeft: 0 });
  globalThis.document = { documentElement: root, querySelectorAll: () => [content, list], activeElement: null };
  const winCalls = [];
  globalThis.window = { scrollX: 0, scrollY: 75, scrollTo: (x, y) => winCalls.push([x, y]) };
  globalThis.requestAnimationFrame = (cb) => {
    log.push('raf');
    // Symulacja: przy display:none przeglądarka zeruje przewinięcie elementu (układ nie istnieje).
    if (root.style.display === 'none') content.scrollTop = 0;
    setTimeout(cb, 0);
  };
  const res = await forceFullRepaint();
  assert.equal(content.scrollTop, 420, 'przewinięcie .content po przerysowaniu takie jak przed');
  assert.deepEqual(winCalls, [[0, 75]]);
  assert.equal(res.scrolled, 1, 'tylko elementy z przewinięciem są zapisywane');
  assert.equal(res.window, true);
});

test('forceFullRepaint zachowuje fokus i zaznaczenie w polu', async () => {
  const log = [];
  const root = fakeRoot(log);
  const input = fakeEl('input', { selection: [2, 5] });
  // Symulacja: display:none gubi fokus (activeElement wraca do body).
  let focused = input;
  input.focus = function () { this.focusCalls++; focused = this; };
  globalThis.document = {
    documentElement: root,
    querySelectorAll: () => [],
    get activeElement() { return focused; },
  };
  globalThis.window = { scrollX: 0, scrollY: 0, scrollTo: () => {} };
  globalThis.requestAnimationFrame = (cb) => {
    if (root.style.display === 'none') focused = null;
    setTimeout(cb, 0);
  };
  const res = await forceFullRepaint();
  assert.equal(input.focusCalls, 1, 'fokus przywrócony wywołaniem focus() bez przewijania');
  assert.equal(res.focusRestored, true);
  assert.equal(input.selectionStart, 2);
  assert.equal(input.selectionEnd, 5);
});

test('forceFullRepaint nie dotyka fokusu, który nie został utracony', async () => {
  const log = [];
  const root = fakeRoot(log);
  const btn = fakeEl('btn');
  globalThis.document = { documentElement: root, querySelectorAll: () => [], activeElement: btn };
  globalThis.window = { scrollX: 0, scrollY: 0, scrollTo: () => {} };
  installFrames(log);
  const res = await forceFullRepaint();
  assert.equal(btn.focusCalls, 0);
  assert.equal(res.focusRestored, true);
});
