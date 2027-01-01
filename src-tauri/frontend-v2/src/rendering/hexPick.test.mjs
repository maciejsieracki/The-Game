import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { clientToHex, clientToSvgPoint, parseViewBox, svgPointToHex } from './hexPick.ts';
import { center, projectVisibleMap, HEX_SIZE } from './visibleMap.ts';
import { renderVisibleMapSvg } from './visibleMapSvg.ts';
import { attachHexSelection, HEX_SELECTED_EVENT } from '../controller/hexSelection.ts';

function makeMap(width, height) {
  const hexes = [];
  for (let r = 0; r < height; r += 1) for (let q = 0; q < width; q += 1) hexes.push({ coord: { q, r }, terenBazowy: ['laka', 'morze', 'gory'][(q + r) % 3], rzekaKrawedzie: [] });
  return { width, height, seed: 1, hexes, rivers: [], riverRenderPaths: [] };
}

function sampleTiles(width, height, count) {
  const out = new Set();
  // wszystkie narożniki i brzegi (nieparzyste i parzyste wiersze), potem deterministyczna próbka
  for (const r of [0, 1, height - 2, height - 1]) for (const q of [0, 1, width - 2, width - 1]) out.add(`${q},${r}`);
  for (let q = 0; q < width; q += 1) { out.add(`${q},0`); out.add(`${q},${height - 1}`); }
  for (let r = 0; r < height; r += 1) { out.add(`0,${r}`); out.add(`${width - 1},${r}`); }
  for (let i = 0; out.size < count; i += 1) out.add(`${(i * 37) % width},${(i * 53 + 7) % height}`);
  return [...out].map((k) => { const [q, r] = k.split(',').map(Number); return { q, r }; });
}

for (const [w, h, minTiles] of [[8, 5, 40], [168, 120, 600]]) {
  test(`round-trip środek heksa -> piksel -> heks, mapa ${w}x${h} (${minTiles} kafli)`, () => {
    const map = makeMap(w, h);
    const vb = parseViewBox(projectVisibleMap(map).viewBox);
    const rect = { left: 17, top: 31, width: 900, height: 600 }; // z letterboxem
    const scale = Math.min(rect.width / vb.width, rect.height / vb.height);
    const offX = (rect.width - vb.width * scale) / 2;
    const offY = (rect.height - vb.height * scale) / 2;
    const tiles = w * h <= minTiles ? sampleTiles(w, h, w * h) : sampleTiles(w, h, minTiles);
    assert.ok(tiles.length >= Math.min(minTiles, w * h));
    for (const t of tiles) {
      const [cx, cy] = center(t);
      assert.deepEqual(svgPointToHex(cx, cy, w, h), t, `środek ${t.q},${t.r}`);
      const px = rect.left + offX + (cx - vb.minX) * scale;
      const py = rect.top + offY + (cy - vb.minY) * scale;
      assert.deepEqual(clientToHex(rect, vb, w, h, px, py), t, `piksel ${t.q},${t.r}`);
      // punkty tuż wewnątrz heksa (0.8 promienia wpisanego) w 6 kierunkach
      const apothem = HEX_SIZE * Math.sqrt(3) / 2 * 0.8;
      for (let k = 0; k < 6; k += 1) {
        const a = (Math.PI / 180) * (k * 60);
        assert.deepEqual(svgPointToHex(cx + apothem * Math.cos(a), cy + apothem * Math.sin(a), w, h), t);
      }
    }
  });
}

test('punkty poza mapą i poza SVG dają null', () => {
  const w = 8; const h = 5;
  const vb = parseViewBox(projectVisibleMap(makeMap(w, h)).viewBox);
  const rect = { left: 0, top: 0, width: 800, height: 500 };
  for (const [q, r] of [[-1, 0], [0, -1], [w, 0], [0, h], [w + 2, h + 2]]) {
    const [cx, cy] = center({ q, r });
    assert.equal(svgPointToHex(cx, cy, w, h), null, `${q},${r}`);
  }
  assert.equal(clientToHex(rect, vb, w, h, -5, 10), null);
  assert.equal(clientToHex(rect, vb, w, h, 10, 5000), null);
  assert.equal(clientToHex({ left: 0, top: 0, width: 0, height: 0 }, vb, w, h, 0, 0), null);
  // pas pusty (letterbox): szeroki kontener, kursor na lewym brzegu poza viewBox
  const wide = { left: 0, top: 0, width: 4000, height: 100 };
  assert.equal(clientToSvgPoint(wide, vb, 1, 50), null);
  assert.equal(parseViewBox('1 2 x 4'), null);
  assert.equal(parseViewBox(null), null);
  assert.equal(svgPointToHex(NaN, 0, w, h), null);
});

test('attachHexSelection: klik emituje hexSelected, rysuje obrys; klik poza mapą nic nie zmienia', () => {
  const dom = new JSDOM('<!doctype html><body></body>');
  const map = makeMap(8, 5);
  const projection = projectVisibleMap(map);
  const svg = renderVisibleMapSvg(dom.window.document, projection, { width: 8, height: 5, sessionGeneration: 1 });
  dom.window.document.body.append(svg);
  const vb = parseViewBox(projection.viewBox);
  const rect = { left: 0, top: 0, width: vb.width * 2, height: vb.height * 2, right: vb.width * 2, bottom: vb.height * 2, x: 0, y: 0 };
  svg.getBoundingClientRect = () => rect;
  const seen = [];
  const sel = attachHexSelection(svg, { width: 8, height: 5, onHexSelected: (h) => seen.push(h) });
  const events = [];
  svg.addEventListener(HEX_SELECTED_EVENT, (e) => events.push(e.detail));
  const click = (t) => {
    const [cx, cy] = center(t);
    svg.dispatchEvent(new dom.window.MouseEvent('click', { clientX: (cx - vb.minX) * 2, clientY: (cy - vb.minY) * 2, bubbles: true }));
  };
  const outline = () => svg.querySelector('path[data-selected-hex]');
  assert.equal(outline().getAttribute('visibility'), 'hidden');
  click({ q: 3, r: 2 });
  assert.deepEqual(events, [{ q: 3, r: 2 }]);
  assert.deepEqual(seen, [{ q: 3, r: 2 }]);
  assert.deepEqual(sel.selected(), { q: 3, r: 2 });
  assert.ok(outline().getAttribute('d').startsWith('M'));
  assert.equal(outline().hasAttribute('visibility'), false);
  assert.equal(outline().getAttribute('pointer-events'), 'none');
  click({ q: 20, r: 20 });
  assert.equal(events.length, 1, 'poza mapą bez zdarzenia');
  assert.deepEqual(sel.selected(), { q: 3, r: 2 });
  assert.equal(svg.querySelectorAll('path[data-terrain]').length, 3, 'nadal ścieżki per teren, nie per heks');
  sel.dispose();
  click({ q: 1, r: 1 });
  assert.equal(events.length, 1, 'po dispose brak reakcji');
});

test('attachHexSelection: right click (contextmenu) drops the selected hex and calls onHexCleared', () => {
  const dom = new JSDOM('<!doctype html><body></body>');
  const projection = projectVisibleMap(makeMap(8, 5));
  const svg = renderVisibleMapSvg(dom.window.document, projection, { width: 8, height: 5, sessionGeneration: 1 });
  dom.window.document.body.append(svg);
  const vb = parseViewBox(projection.viewBox);
  const rect = { left: 0, top: 0, width: vb.width * 2, height: vb.height * 2, right: vb.width * 2, bottom: vb.height * 2, x: 0, y: 0 };
  svg.getBoundingClientRect = () => rect;
  let cleared = 0;
  const sel = attachHexSelection(svg, { width: 8, height: 5, onHexCleared: () => { cleared += 1; } });
  const at = (t) => {
    const [cx, cy] = center(t);
    return { clientX: (cx - vb.minX) * 2, clientY: (cy - vb.minY) * 2, bubbles: true, cancelable: true, button: 0 };
  };
  const outline = () => svg.querySelector('path[data-selected-hex]');
  svg.dispatchEvent(new dom.window.MouseEvent('click', at({ q: 3, r: 2 })));
  assert.deepEqual(sel.selected(), { q: 3, r: 2 });
  assert.equal(outline().hasAttribute('visibility'), false);
  // Right click over the selected hex: the browser menu is cancelled, the selection and the outline go.
  const menu = new dom.window.MouseEvent('contextmenu', { ...at({ q: 3, r: 2 }), button: 2 });
  svg.dispatchEvent(menu);
  assert.equal(menu.defaultPrevented, true);
  assert.equal(sel.selected(), null);
  assert.equal(outline().getAttribute('visibility'), 'hidden');
  assert.equal(outline().hasAttribute('d'), false);
  assert.equal(cleared, 1);
  // Right click on an empty spot still drops the selection, as the web handler does.
  svg.dispatchEvent(new dom.window.MouseEvent('click', at({ q: 1, r: 1 })));
  svg.dispatchEvent(new dom.window.MouseEvent('contextmenu', { ...at({ q: 20, r: 20 }), button: 2 }));
  assert.equal(sel.selected(), null);
  assert.equal(cleared, 2);
  sel.dispose();
  svg.dispatchEvent(new dom.window.MouseEvent('click', at({ q: 1, r: 1 })));
  assert.equal(sel.selected(), null, 'after dispose the click is ignored');
  assert.equal(cleared, 2, 'after dispose the right click is ignored');
});

test('attachHexSelection: gate blocks the right click drop; right button release dismisses the unit selection', () => {
  const dom = new JSDOM('<!doctype html><body></body>');
  const projection = projectVisibleMap(makeMap(8, 5));
  const svg = renderVisibleMapSvg(dom.window.document, projection, { width: 8, height: 5, sessionGeneration: 1 });
  dom.window.document.body.append(svg);
  const vb = parseViewBox(projection.viewBox);
  const rect = { left: 0, top: 0, width: vb.width * 2, height: vb.height * 2, right: vb.width * 2, bottom: vb.height * 2, x: 0, y: 0 };
  svg.getBoundingClientRect = () => rect;
  let blocked = false;
  let dismissed = 0;
  let cleared = 0;
  const sel = attachHexSelection(svg, {
    width: 8,
    height: 5,
    isBlocked: () => blocked,
    onDismissSelection: () => { dismissed += 1; },
    onHexCleared: () => { cleared += 1; },
  });
  const at = (t, button) => {
    const [cx, cy] = center(t);
    return { clientX: (cx - vb.minX) * 2, clientY: (cy - vb.minY) * 2, bubbles: true, cancelable: true, button };
  };
  svg.dispatchEvent(new dom.window.MouseEvent('click', at({ q: 3, r: 2 }, 0)));
  // Blocked (web gate, `main.ts:32220-32221`): the browser menu is still cancelled, but nothing is dropped.
  blocked = true;
  const blockedMenu = new dom.window.MouseEvent('contextmenu', at({ q: 3, r: 2 }, 2));
  svg.dispatchEvent(blockedMenu);
  assert.equal(blockedMenu.defaultPrevented, true);
  assert.deepEqual(sel.selected(), { q: 3, r: 2 });
  assert.equal(dismissed, 0);
  assert.equal(cleared, 0);
  // Right button release dismisses the unit selection without the gate (web `mouseup`, `main.ts:32354-32356`).
  svg.dispatchEvent(new dom.window.MouseEvent('mouseup', at({ q: 3, r: 2 }, 2)));
  assert.equal(dismissed, 1);
  assert.deepEqual(sel.selected(), { q: 3, r: 2 }, 'mouseup does not close the hex panel');
  svg.dispatchEvent(new dom.window.MouseEvent('mouseup', at({ q: 3, r: 2 }, 0)));
  assert.equal(dismissed, 1, 'left button release dismisses nothing');
  // Not blocked: the right click drops the hex, dismisses the unit selection and closes the panel, in that order.
  blocked = false;
  const order = [];
  sel.dispose();
  const sel2 = attachHexSelection(svg, {
    width: 8,
    height: 5,
    isBlocked: () => blocked,
    onDismissSelection: () => { dismissed += 1; order.push('dismiss'); },
    onHexCleared: () => { cleared += 1; order.push('cleared'); },
  });
  svg.dispatchEvent(new dom.window.MouseEvent('click', at({ q: 3, r: 2 }, 0)));
  svg.dispatchEvent(new dom.window.MouseEvent('contextmenu', at({ q: 3, r: 2 }, 2)));
  assert.equal(sel2.selected(), null);
  assert.deepEqual(order, ['dismiss', 'cleared']);
  assert.equal(dismissed, 2);
  assert.equal(cleared, 1);
  sel2.dispose();
  svg.dispatchEvent(new dom.window.MouseEvent('mouseup', at({ q: 3, r: 2 }, 2)));
  assert.equal(dismissed, 2, 'after dispose the release is ignored');
});
