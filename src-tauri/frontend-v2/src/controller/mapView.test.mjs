// R-CLAUDE-R3D-FRONT-PRZELACZNIK-A-20261221: map view switch 2D <-> 3D (logic + button).
import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import {
  createMapViewClient,
  effectiveMapView,
  MAP_VIEW_FALLBACK,
  parseMapViewStatus,
  TAURI_GET_MAP_VIEW,
  TAURI_SET_MAP_VIEW,
} from './mapView.ts';
import { createMapViewToggle } from '../ui/mapViewToggle.ts';

/** Fake Tauri backend with the Rust rules (settings.rs `MapView::effective`). */
function fakeBackend(available, stored = null) {
  const calls = [];
  const settings = { stored };
  const status = () => ({ available, stored: settings.stored, view: effectiveMapView(settings.stored, available) });
  return {
    calls,
    settings,
    async invoke(command, args) {
      calls.push([command, args]);
      if (command === TAURI_GET_MAP_VIEW) return status();
      if (command === TAURI_SET_MAP_VIEW) {
        if (args.view !== '2d' && args.view !== '3d') throw { code: 'unsupported_map_view' };
        settings.stored = args.view;
        return status();
      }
      return status();
    },
  };
}

const texts = { switchTo: (v) => `to-${v}`, unavailable: () => 'no-3d' };
const flush = () => new Promise((r) => setTimeout(r, 0));

test('effective view: 3D by default when available, 2D fallback otherwise', () => {
  assert.equal(effectiveMapView(null, true), '3d');
  assert.equal(effectiveMapView('2d', true), '2d');
  assert.equal(effectiveMapView('3d', false), '2d');
  assert.equal(effectiveMapView(null, false), '2d');
});

test('malformed or unavailable answers never claim 3D', () => {
  assert.deepEqual(parseMapViewStatus(null), MAP_VIEW_FALLBACK);
  assert.deepEqual(parseMapViewStatus({ available: false, stored: '3d', view: '3d' }), {
    available: false,
    stored: '3d',
    view: '2d',
  });
  assert.deepEqual(parseMapViewStatus({ available: true, stored: 'x', view: 'y' }), {
    available: true,
    stored: null,
    view: '3d',
  });
});

test('load falls back to 2D when the command fails', async () => {
  const client = createMapViewClient({ invoke: async () => { throw new Error('no tauri'); } });
  assert.deepEqual(await client.load(), MAP_VIEW_FALLBACK);
});

test('button switches 3D -> 2D -> 3D and stores each choice', async () => {
  const backend = fakeBackend(true);
  const client = createMapViewClient(backend);
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const seen = [];
  const toggle = createMapViewToggle(document, client, await client.load(), texts, (s) => seen.push(s.view));
  const b = toggle.element;
  assert.equal(b.dataset.view, '3d');
  assert.equal(b.textContent, 'to-2d');
  assert.equal(b.disabled, false);

  b.click();
  assert.equal(b.disabled, true, 'busy while the command runs');
  await flush();
  assert.deepEqual(backend.calls.at(-1), [TAURI_SET_MAP_VIEW, { view: '2d' }]);
  assert.equal(backend.settings.stored, '2d');
  assert.equal(b.dataset.view, '2d');
  assert.equal(b.textContent, 'to-3d');
  assert.equal(b.disabled, false);

  b.click();
  await flush();
  assert.equal(backend.settings.stored, '3d');
  assert.equal(toggle.status().view, '3d');
  assert.deepEqual(seen, ['2d', '3d']);
});

test('stored 2D is restored on load', async () => {
  const client = createMapViewClient(fakeBackend(true, '2d'));
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const toggle = createMapViewToggle(document, client, await client.load(), texts);
  assert.equal(toggle.element.dataset.view, '2d');
});

test('without gpu3d the button is disabled, explains why and sends nothing', async () => {
  const backend = fakeBackend(false, '3d');
  const client = createMapViewClient(backend);
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const toggle = createMapViewToggle(document, client, await client.load(), texts);
  const b = toggle.element;
  assert.equal(b.dataset.view, '2d');
  assert.equal(b.disabled, true);
  assert.equal(b.title, 'no-3d');
  b.click();
  await flush();
  assert.equal(backend.calls.filter(([c]) => c === TAURI_SET_MAP_VIEW).length, 0);
});

test('external change (player closed the 3D window) updates the button', async () => {
  const client = createMapViewClient(fakeBackend(true));
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const toggle = createMapViewToggle(document, client, await client.load(), texts);
  toggle.update({ available: true, stored: '2d', view: '2d' });
  assert.equal(toggle.element.textContent, 'to-3d');
});

test('a failed set keeps the previous view', async () => {
  const client = createMapViewClient({
    invoke: async (c) => {
      if (c === TAURI_SET_MAP_VIEW) throw { code: 'io' };
      return { available: true, stored: null, view: '3d' };
    },
  });
  const { document } = new JSDOM('<!doctype html><body></body>').window;
  const toggle = createMapViewToggle(document, client, await client.load(), texts);
  toggle.element.click();
  await flush();
  assert.equal(toggle.status().view, '3d');
  assert.equal(toggle.element.disabled, false);
});
