// Testy capture-settle.mjs (node --test tools/dom-harness/capture-settle.test.mjs). Przeglądarka jest zastąpiona atrapą.
import { test, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { settleForCapture } from './capture-settle.mjs';

const saved = { document: globalThis.document, requestAnimationFrame: globalThis.requestAnimationFrame };
afterEach(() => {
  globalThis.document = saved.document;
  globalThis.requestAnimationFrame = saved.requestAnimationFrame;
});

/** Atrapa obrazu: `decode()` kończy się dopiero, gdy test wywoła `finish()` (dekodowanie „w toku”). */
function pendingImage(log, name) {
  let finish;
  const decoded = new Promise((ok) => { finish = ok; });
  return {
    name,
    decode() {
      log.push(`decode-start:${name}`);
      return decoded.then(() => log.push(`decode-done:${name}`));
    },
    finish,
  };
}

test('czeka na dekodowanie każdego obrazu PRZED klatkami RAF', async () => {
  const log = [];
  const a = pendingImage(log, 'hero');
  const b = pendingImage(log, 'ikona');
  globalThis.document = { fonts: { ready: Promise.resolve() }, images: [a, b], getAnimations: () => [] };
  globalThis.requestAnimationFrame = (cb) => { log.push('raf'); setTimeout(cb, 0); };
  const done = settleForCapture();
  await new Promise((r) => setTimeout(r, 5));
  assert.deepEqual(log, ['decode-start:hero', 'decode-start:ikona'], 'RAF nie może ruszyć przed dekodowaniem');
  a.finish();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(log.includes('raf'), false, 'RAF nie może ruszyć, dopóki jeden obraz się nie dekoduje');
  b.finish();
  const res = await done;
  assert.deepEqual(log.slice(0, 4), ['decode-start:hero', 'decode-start:ikona', 'decode-done:hero', 'decode-done:ikona']);
  assert.equal(log.filter((x) => x === 'raf').length, 2, 'dwie klatki RAF po dekodowaniu');
  assert.deepEqual(res, { images: 2, broken: 0, animations: 0 });
});

test('uszkodzony obraz nie przerywa czekania i jest policzony', async () => {
  const broken = { decode: () => Promise.reject(new Error('EncodingError')) };
  const ok = { decode: () => Promise.resolve() };
  globalThis.document = { fonts: { ready: Promise.resolve() }, images: [broken, ok], getAnimations: () => [] };
  globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
  const res = await settleForCapture();
  assert.deepEqual(res, { images: 2, broken: 1, animations: 0 });
});

test('brak obrazów: tylko fonty i dwie klatki', async () => {
  let frames = 0;
  globalThis.document = { fonts: { ready: Promise.resolve() }, images: [], getAnimations: () => [] };
  globalThis.requestAnimationFrame = (cb) => { frames++; setTimeout(cb, 0); };
  assert.deepEqual(await settleForCapture(), { images: 0, broken: 0, animations: 0 });
  assert.equal(frames, 2);
});

test('czeka na skończone animacje/przejścia, pomija nieskończone i wstrzymane', async () => {
  const log = [];
  const finiteAnim = {
    playState: 'running',
    effect: { getComputedTiming: () => ({ iterations: 1 }) },
    finished: new Promise((ok) => setTimeout(() => { log.push('finite-done'); ok(); }, 10)),
  };
  const infiniteAnim = {
    playState: 'running',
    effect: { getComputedTiming: () => ({ iterations: Infinity }) },
    finished: new Promise(() => {}), // nigdy się nie kończy — nie wolno na nią czekać
  };
  const pausedAnim = { playState: 'paused', effect: { getComputedTiming: () => ({ iterations: 1 }) }, finished: new Promise(() => {}) };
  globalThis.document = { fonts: { ready: Promise.resolve() }, images: [], getAnimations: () => [finiteAnim, infiniteAnim, pausedAnim] };
  globalThis.requestAnimationFrame = (cb) => setTimeout(cb, 0);
  const res = await settleForCapture();
  assert.deepEqual(log, ['finite-done']);
  assert.deepEqual(res, { images: 0, broken: 0, animations: 1 });
});
