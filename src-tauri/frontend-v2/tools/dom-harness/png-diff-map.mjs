/**
 * png-diff-map.mjs — mapa różnic dwóch zrzutów PNG dla diagnostyki harnessu (R-CLAUDE-D5-HARNESS-NEWGAME-STABILNOSC).
 *
 * Harness porównuje zrzuty bajt po bajcie (próg 0). Gdy PIX się nie zgadza, ten moduł zapisuje dowód: gdzie są
 * różnice (bbox, siatka komórek z liczbą różnych pikseli) i obraz różnic (PNG: piksele web przyciemnione, różne
 * piksele port na czerwono). Nie zmienia wyniku porównania — tylko opisuje różnicę.
 *
 * Zakres dekodera: PNG 8-bit, bez przeplotu (Adam7), typy kolorów 0, 2, 3, 4, 6 (wszystkie typy, które daje
 * Chromium/Playwright). Inne formaty → wyjątek (świadomie, zamiast cichego błędu porównania).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';

const SIG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Dekoduje PNG do RGBA (Uint8Array, 4 bajty na piksel). */
export function decodePng(buf) {
  if (!Buffer.from(buf.subarray(0, 8)).equals(SIG)) throw new Error('png-diff-map: brak sygnatury PNG');
  let off = 8;
  let ihdr = null;
  const idat = [];
  let palette = null;
  let trns = null;
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('latin1', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      ihdr = { width: data.readUInt32BE(0), height: data.readUInt32BE(4), depth: data[8], colorType: data[9], interlace: data[12] };
    } else if (type === 'PLTE') palette = data;
    else if (type === 'tRNS') trns = data;
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (!ihdr) throw new Error('png-diff-map: brak IHDR');
  if (ihdr.depth !== 8 || ihdr.interlace !== 0) throw new Error(`png-diff-map: nieobsługiwany PNG (depth=${ihdr.depth}, interlace=${ihdr.interlace})`);
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[ihdr.colorType];
  if (!channels) throw new Error(`png-diff-map: nieobsługiwany typ koloru ${ihdr.colorType}`);
  const { width, height } = ihdr;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(width * height * channels);
  let prev = new Uint8Array(stride);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    const cur = px.subarray(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? cur[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let pr;
      if (filter === 0) pr = 0;
      else if (filter === 1) pr = a;
      else if (filter === 2) pr = b;
      else if (filter === 3) pr = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        pr = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else throw new Error(`png-diff-map: zły filtr ${filter}`);
      cur[x] = (line[x] + pr) & 0xff;
    }
    prev = cur;
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const s = i * channels;
    const d = i * 4;
    if (ihdr.colorType === 3) {
      const idx = px[s];
      rgba[d] = palette[idx * 3];
      rgba[d + 1] = palette[idx * 3 + 1];
      rgba[d + 2] = palette[idx * 3 + 2];
      rgba[d + 3] = trns && idx < trns.length ? trns[idx] : 255;
    } else if (ihdr.colorType === 0 || ihdr.colorType === 4) {
      rgba[d] = rgba[d + 1] = rgba[d + 2] = px[s];
      rgba[d + 3] = ihdr.colorType === 4 ? px[s + 1] : 255;
    } else {
      rgba[d] = px[s];
      rgba[d + 1] = px[s + 1];
      rgba[d + 2] = px[s + 2];
      rgba[d + 3] = ihdr.colorType === 6 ? px[s + 3] : 255;
    }
  }
  return { width, height, rgba };
}

/** Koduje RGBA (8-bit) do PNG. */
export function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    Buffer.from(rgba.buffer, rgba.byteOffset + y * stride, stride).copy(raw, y * (stride + 1) + 1);
  }
  const chunk = (type, data) => {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(data.length, 0);
    head.write(type, 4, 'latin1');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, 'latin1'), data])), 0);
    return Buffer.concat([head, data, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6; // RGBA
  return Buffer.concat([SIG, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/**
 * Porównuje dwa PNG. Zwraca opis różnicy: rozmiar, liczbę różnych pikseli, bbox, siatkę komórek (top N)
 * i — gdy podano `diffPath`-owy bufor — PNG z zaznaczeniem różnic (`diffPng`).
 * `cell` = bok komórki siatki w pikselach; `top` = ile najgęstszych komórek zwrócić.
 */
export function diffPngs(webPng, portPng, { cell = 64, top = 12, withImage = true } = {}) {
  const a = decodePng(webPng);
  const b = decodePng(portPng);
  if (a.width !== b.width || a.height !== b.height) {
    return { sameSize: false, web: [a.width, a.height], port: [b.width, b.height], diffPixels: null, bbox: null, cells: [], diffPng: null };
  }
  const { width, height } = a;
  const counts = new Map();
  let diffPixels = 0;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -1;
  let y1 = -1;
  const out = withImage ? new Uint8Array(width * height * 4) : null;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const diff = a.rgba[i] !== b.rgba[i] || a.rgba[i + 1] !== b.rgba[i + 1] || a.rgba[i + 2] !== b.rgba[i + 2] || a.rgba[i + 3] !== b.rgba[i + 3];
      if (diff) {
        diffPixels++;
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
        const key = `${Math.floor(y / cell) * cell},${Math.floor(x / cell) * cell}`;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
      if (out) {
        // web przyciemniony do 35%, różne piksele port na czerwono (pełne krycie)
        if (diff) { out[i] = 255; out[i + 1] = 0; out[i + 2] = 0; out[i + 3] = 255; }
        else { out[i] = a.rgba[i] * 0.35; out[i + 1] = a.rgba[i + 1] * 0.35; out[i + 2] = a.rgba[i + 2] * 0.35; out[i + 3] = 255; }
      }
    }
  }
  const cells = [...counts.entries()]
    .map(([k, count]) => {
      const [y, x] = k.split(',').map(Number);
      return { x, y, w: Math.min(cell, width - x), h: Math.min(cell, height - y), count };
    })
    .sort((p, q) => q.count - p.count || p.y - q.y || p.x - q.x)
    .slice(0, top);
  return {
    sameSize: true,
    web: [width, height],
    port: [width, height],
    diffPixels,
    bbox: diffPixels ? { x0, y0, x1, y1 } : null,
    cells,
    diffPng: out ? encodePng(width, height, out) : null,
  };
}

/**
 * Zapisuje dowód rozbieżności PIX: `<scenariusz>-<WxH>-web.png`, `-port.png`, `-diff.png` (zaznaczone różnice) i
 * `-diff.json` (bbox, liczba pikseli, siatka komórek + `extra`, np. wynik czekania przed zrzutem). Zwraca ścieżkę bazową.
 */
export function writePixDiagnostics({ dir, scenario, viewport, webPng, portPng, extra = {} }) {
  mkdirSync(dir, { recursive: true });
  const base = join(dir, `${scenario.replace(/[^A-Za-z0-9._-]+/g, '_')}-${viewport}`);
  const { diffPng, ...meta } = diffPngs(webPng, portPng);
  writeFileSync(`${base}-web.png`, webPng);
  writeFileSync(`${base}-port.png`, portPng);
  if (diffPng) writeFileSync(`${base}-diff.png`, diffPng);
  writeFileSync(`${base}-diff.json`, JSON.stringify({ scenario, viewport, ...extra, ...meta }, null, 1) + '\n');
  return base;
}
