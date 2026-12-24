// Shared by the tests that open the city panel in the real main.ts (not a test itself: no `.test.` in the name).
// testdata/city-panel.json holds what the 3D window sends and what the real engine answers; `gpu3d/map_click.rs` plays
// the same file on the real window and engine and fails when one of them gives anything else.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));

/** `uiParams` of the catalog as Rust reads them (`civ_engine::data`, the same file). */
export const UI_PARAMS = read('../../../gra/data/ui-params.json');
export const [EMPTY_CITY, CITY_WITH_UNITS] = read('../../src/gpu3d/testdata/city-panel.json');
/** A march and the panel at once; keys pressed in the 3D window under the panel. Both played by `gpu3d/map_click.rs` too. */
export const MARCHES = read('../../src/gpu3d/testdata/city-panel-march.json');
export const KEYS = read('../../src/gpu3d/testdata/city-panel-keys.json');

const NO_DATA = ['brak danych', 'no data'];
/** Words of the programmer and names of positions. */
const NOT_FOR_THE_PLAYER = /silnik|engine|\bDTO\b|rozkaz|\bD\d+-\d+/i;

/**
 * Every value of the open panel with its source. Fails for a number (text, title or label) that names no field of the
 * engine, for a gap that shows anything but "no data", and for a text that is not written for the player.
 */
export function panelValues(document) {
  const frame = document.querySelector('.civ-ux-frame');
  assert.ok(frame, 'the panel is open');
  const values = [];
  const player = (text) => assert.doesNotMatch(text, NOT_FOR_THE_PLAYER);
  const walk = (node) => {
    if (node.nodeType === 3) {
      player(node.data);
      if (/\d/.test(node.data)) {
        const source = node.parentElement.closest('[data-source]')?.dataset.source ?? '';
        assert.match(source, /^engine:/, `the number "${node.data.trim()}" has no source`);
      }
      return;
    }
    if (node.nodeType !== 1 || node.tagName === 'STYLE' || node.tagName === 'svg') return;
    // The names of the tabs are fixed texts ("slider 0–6"), no values of the city.
    for (const name of node.matches('.civ-v-icon-btn') ? [] : ['title', 'aria-label', 'value']) {
      const text = node.getAttribute(name) ?? '';
      player(text);
      if (!/\d/.test(text)) continue;
      const known = [node, ...node.querySelectorAll('[data-source^="engine:"]')]
        .filter((n) => n.dataset?.source?.startsWith('engine:')).map((n) => n.textContent.match(/\d+/)?.[0]);
      for (const number of text.match(/\d+/g)) assert.ok(known.includes(number), `${name}="${text}" has no source`);
    }
    if (node.dataset.source) {
      const text = node.textContent.trim();
      if (node.dataset.source.startsWith('gap:')) assert.ok(NO_DATA.includes(text), `${node.dataset.source} shows "${text}"`);
      values.push([node.dataset.source, text]);
    }
    for (const child of node.childNodes) walk(child);
  };
  walk(frame);
  return values;
}
