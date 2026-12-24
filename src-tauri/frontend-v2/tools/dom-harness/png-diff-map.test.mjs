// Testy png-diff-map.mjs (node --test tools/dom-harness/png-diff-map.test.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deflateSync } from 'node:zlib';
import { decodePng, diffPngs, encodePng } from './png-diff-map.mjs';

const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function crcOf(buf) {
  // niezależna implementacja CRC-32 (wielomian 0xEDB88320) — do zbudowania PNG w teście
  let c = 0xffffffff;
  for (const byte of buf) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crcOf(Buffer.concat([Buffer.from(type, 'latin1'), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** Buduje PNG 8-bit z zadanym typem koloru i filtrem per wiersz (kodowanie w teście, niezależne od dekodera). */
function buildPng(width, height, colorType, channels, pixels, filters) {
  const stride = width * channels;
  const raw = [];
  for (let y = 0; y < height; y++) {
    const f = filters[y % filters.length];
    raw.push(f);
    for (let x = 0; x < stride; x++) {
      const cur = pixels[y * stride + x];
      const a = x >= channels ? pixels[y * stride + x - channels] : 0;
      const b = y > 0 ? pixels[(y - 1) * stride + x] : 0;
      const c = y > 0 && x >= channels ? pixels[(y - 1) * stride + x - channels] : 0;
      let pr = 0;
      if (f === 1) pr = a;
      else if (f === 2) pr = b;
      else if (f === 3) pr = (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      raw.push((cur - pr) & 0xff);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = colorType;
  return Buffer.concat([SIG, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.from(raw))), chunk('IEND', Buffer.alloc(0))]);
}

test('encodePng → decodePng zwraca te same piksele RGBA', () => {
  const w = 5;
  const h = 4;
  const rgba = new Uint8Array(w * h * 4);
  for (let i = 0; i < rgba.length; i++) rgba[i] = (i * 37 + 11) & 0xff;
  const back = decodePng(encodePng(w, h, rgba));
  assert.equal(back.width, w);
  assert.equal(back.height, h);
  assert.deepEqual(Buffer.from(back.rgba), Buffer.from(rgba));
});

test('dekoder: filtry 0–4 na wierszach, typ RGB (colorType 2)', () => {
  const w = 3;
  const h = 5;
  const px = new Uint8Array(w * h * 3);
  for (let i = 0; i < px.length; i++) px[i] = (i * 53 + 7) & 0xff;
  const png = buildPng(w, h, 2, 3, px, [0, 1, 2, 3, 4]);
  const back = decodePng(png);
  for (let i = 0; i < w * h; i++) {
    assert.equal(back.rgba[i * 4], px[i * 3]);
    assert.equal(back.rgba[i * 4 + 1], px[i * 3 + 1]);
    assert.equal(back.rgba[i * 4 + 2], px[i * 3 + 2]);
    assert.equal(back.rgba[i * 4 + 3], 255);
  }
});

test('dekoder: skala szarości z alfa (colorType 4) i szarość (colorType 0)', () => {
  const w = 4;
  const h = 2;
  const ga = new Uint8Array(w * h * 2);
  for (let i = 0; i < ga.length; i++) ga[i] = (i * 29 + 3) & 0xff;
  const back = decodePng(buildPng(w, h, 4, 2, ga, [4, 2]));
  assert.equal(back.rgba[0], ga[0]);
  assert.equal(back.rgba[3], ga[1]);
  const g = new Uint8Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = (i * 17) & 0xff;
  const back0 = decodePng(buildPng(w, h, 0, 1, g, [1, 3]));
  assert.equal(back0.rgba[4], g[1]);
  assert.equal(back0.rgba[7], 255);
});

test('dekoder odrzuca nie-PNG i nieobsługiwane formaty', () => {
  assert.throws(() => decodePng(Buffer.from('nie png')), /sygnatury/);
  const rgba = new Uint8Array(4);
  const png = encodePng(1, 1, rgba);
  // zmiana bit depth na 16 w IHDR → błąd zamiast cichego złego wyniku
  const bad = Buffer.from(png);
  bad[8 + 8 + 8] = 16; // IHDR: dane zaczynają się po 8 (sygnatura) + 8 (długość+typ); bit depth = bajt 8 danych
  assert.throws(() => decodePng(bad), /nieobsługiwany/);
});

test('diffPngs: identyczne obrazy → 0 różnic, bbox null', () => {
  const rgba = new Uint8Array(70 * 10 * 4).fill(128);
  const a = encodePng(70, 10, rgba);
  const r = diffPngs(a, a);
  assert.equal(r.sameSize, true);
  assert.equal(r.diffPixels, 0);
  assert.equal(r.bbox, null);
  assert.deepEqual(r.cells, []);
});

test('diffPngs: jeden piksel obok granicy komórki — bbox, komórka i obraz różnic', () => {
  const w = 70;
  const h = 10;
  const base = new Uint8Array(w * h * 4).fill(100);
  const moved = Uint8Array.from(base);
  const i = (3 * w + 64) * 4; // x=64, y=3 → komórka (y=0, x=64)
  moved[i] = 101;
  const r = diffPngs(encodePng(w, h, base), encodePng(w, h, moved), { cell: 64 });
  assert.equal(r.diffPixels, 1);
  assert.deepEqual(r.bbox, { x0: 64, y0: 3, x1: 64, y1: 3 });
  assert.deepEqual(r.cells, [{ x: 64, y: 0, w: 6, h: 10, count: 1 }]);
  const img = decodePng(r.diffPng);
  assert.deepEqual([...img.rgba.slice(i, i + 4)], [255, 0, 0, 255]);
});

test('diffPngs: różny rozmiar zgłaszany wprost (bez porównania pikseli)', () => {
  const r = diffPngs(encodePng(2, 2, new Uint8Array(16)), encodePng(3, 2, new Uint8Array(24)));
  assert.equal(r.sameSize, false);
  assert.deepEqual(r.web, [2, 2]);
  assert.deepEqual(r.port, [3, 2]);
  assert.equal(r.diffPixels, null);
});

test('writePixDiagnostics zapisuje oba PNG, obraz różnic i opis JSON', async () => {
  const { mkdtempSync, readFileSync, existsSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { writePixDiagnostics } = await import('./png-diff-map.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'pixdiag-test-'));
  try {
    const base = Uint8Array.from({ length: 8 * 8 * 4 }, () => 90);
    const moved = Uint8Array.from(base);
    moved[(5 * 8 + 2) * 4 + 1] = 0;
    const b = writePixDiagnostics({ dir, scenario: 'k2-epoka', viewport: '8x8', webPng: encodePng(8, 8, base), portPng: encodePng(8, 8, moved), extra: { settle: { images: 1, broken: 0 } } });
    assert.ok(b.endsWith('k2-epoka-8x8'));
    for (const f of ['-web.png', '-port.png', '-diff.png', '-diff.json']) assert.equal(existsSync(b + f), true, f);
    const j = JSON.parse(readFileSync(b + '-diff.json', 'utf8'));
    assert.equal(j.diffPixels, 1);
    assert.deepEqual(j.bbox, { x0: 2, y0: 5, x1: 2, y1: 5 });
    assert.deepEqual(j.settle, { images: 1, broken: 0 });
    assert.equal('diffPng' in j, false);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
