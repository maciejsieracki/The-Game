// R-CLAUDE-R3D-D2-BITWA-DZWIEKI-M-20261231: the battle audio is wired into the page of `main`. The real main.ts is
// bundled and run in jsdom; the wizard, the Rust side and the AudioContext are fake. No click or key is made here: the
// player of a battle acts in the map window, so the gesture arrives as an event of Rust.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-battle-audio-'));
test.after(() => rmSync(out, { recursive: true, force: true }));

const stub = join(out, 'newGameFlowStub.ts');
writeFileSync(stub, [
  'export function showNewGameFlow(): void {}',
  'export function hideNewGameFlow(): void {}',
  '',
].join('\n'));

const W = new JSDOM('<!doctype html><html><body><div id="app"></div></body></html>', { url: 'http://localhost/' }).window;
for (const key of ['window', 'document', 'navigator', 'localStorage', 'Node', 'Element', 'Event', 'CustomEvent', 'MouseEvent',
  'KeyboardEvent', 'HTMLElement']) {
  Object.defineProperty(globalThis, key, { value: key === 'window' ? W : W[key], configurable: true, writable: true });
}
W.HTMLCanvasElement.prototype.getContext = () => null;

/** The contexts made by the page; `nodes` = what was made on each, `closed` = closed by the page. */
const contexts = [];
const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
globalThis.AudioContext = class {
  currentTime = 0;
  sampleRate = 1000;
  state = 'running';
  destination = {};
  nodes = [];
  closed = false;
  constructor() {
    contexts.push(this);
  }
  make(type, extra) {
    this.nodes.push(type);
    return { connect: (to) => to, disconnect() {}, start() {}, stop() {}, ...extra };
  }
  createGain() { return this.make('gain', { gain: param() }); }
  createOscillator() { return this.make('oscillator', { frequency: param(), detune: param() }); }
  createBiquadFilter() { return this.make('filter', { frequency: param(), Q: param() }); }
  createBufferSource() { return this.make('source', {}); }
  createDelay() { return this.make('delay', { delayTime: param() }); }
  createBuffer(channels, length) { return { getChannelData: () => new Float32Array(length) }; }
  resume() {}
  close() { this.closed = true; }
};

const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

/** Every handler of each event of Rust, as Tauri calls them. */
const handlers = new Map();
const emit = (name, payload) => (handlers.get(name) ?? []).forEach((handler) => handler({ payload }));
W.__TAURI__ = {
  event: {
    async listen(name, handler) {
      handlers.set(name, [...(handlers.get(name) ?? []), handler]);
      return () => {};
    },
  },
  core: {
    async invoke(command, args) {
      if (command === 'get_language_setting') return 'pl';
      if (command === 'get_map_view') return { available: true, stored: '3d', view: '3d' };
      if (command !== 'engine_command') return null;
      const { requestId, contractVersion } = args.request;
      return { contractVersion, requestId, sessionGeneration: 0, result: { kind: 'state', state: null }, newGameCatalog: catalog };
    },
  },
};

// Two entries keep the output name `main.js`.
await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

test('the page plays the battle it hears of, from a gesture of the map window on', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  for (let i = 0; i < 400 && !handlers.has('map3d://battle-audio'); i += 1) await new Promise((done) => setTimeout(done, 5));
  const sound = (name) => emit('map3d://battle-audio', { kind: 'sound', sound: name, speedMul: 1 });
  emit('map3d://battle', true);
  sound('victory');
  assert.equal(contexts.length, 0, 'no context before a gesture');
  emit('map3d://battle-audio', { kind: 'gesture' });
  assert.equal(contexts.length, 1);
  const [context] = contexts;
  const made = () => context.nodes.filter((type) => type === 'oscillator').length;
  const bed = made();
  assert.ok(bed > 0, 'the bed plays');
  sound('victory');
  assert.ok(made() > bed, 'the sound of the battle makes its nodes');
  emit('map3d://battle', false);
  assert.equal(context.closed, true, 'the end of the battle closes the context');
});
