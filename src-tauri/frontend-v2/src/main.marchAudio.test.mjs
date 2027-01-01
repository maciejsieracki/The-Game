// R-CLAUDE-R3D-D2-DZWIEK-MARSZU-20270101: the march sounds are wired into the page of `main`. The real main.ts is
// bundled and run in jsdom; the wizard, the Rust side and the AudioContext are fake.
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { JSDOM } from 'jsdom';
import { bundle } from '../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'main-march-audio-'));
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

const contexts = [];
const param = () => ({
  value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {},
});
globalThis.AudioContext = class {
  currentTime = 0;
  sampleRate = 1000;
  state = 'running';
  destination = {};
  steps = 0;
  constructor() {
    contexts.push(this);
  }
  make(extra) { return { connect: (to) => to, disconnect() {}, start() {}, ...extra }; }
  createGain() { return this.make({ gain: param() }); }
  createStereoPanner() { return this.make({ pan: param() }); }
  createBufferSource() { this.steps += 1; return this.make({ playbackRate: param() }); }
  createBuffer() { return { copyToChannel() {} }; }
  resume() {}
};

const catalog = {
  civs: { cywilizacje: [] }, cityNamesPools: {}, eStartParams: {}, uiParams: {},
  constants: {
    newGameDefaultPlayerCivId: 'grecja', newGameDefaultStartEpochId: 'kamien', newGameDefaultRenderQuality: 'medium',
    maxTypyCywilizacjiMenu: 8, landFractionPercentOpts: [30, 50],
  },
};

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

await bundle([join(root, 'src/main.ts'), join(root, 'src/i18n/index.ts')], out, {
  language: null,
  alias: [{ from: join(root, 'src/ui/newGameFlow'), to: stub }],
});

test('the page plays the march it hears of from the map window', async () => {
  await import(pathToFileURL(join(out, 'main.js')).href);
  for (let i = 0; i < 400 && !handlers.has('map3d://march-audio'); i += 1) await new Promise((done) => setTimeout(done, 5));
  assert.equal(contexts.length, 0);
  emit('map3d://march-audio', { kind: 'start', voices: 1 });
  assert.equal(contexts.length, 1, 'the march makes its own context');
  const [context] = contexts;
  assert.ok(context.steps > 0, 'steps are scheduled');
  emit('map3d://march-audio', { kind: 'stop' });
  const steps = context.steps;
  context.currentTime = 10;
  emit('map3d://march-audio', { kind: 'accent', voices: 1 });
  assert.ok(context.steps > steps, 'an accent plays');
  // The mute of the battle reaches the channel through the battle event.
  emit('map3d://battle', true);
  const muted = context.steps;
  context.currentTime = 20;
  emit('map3d://march-audio', { kind: 'accent', voices: 1 });
  assert.equal(context.steps, muted);
  emit('map3d://battle', false);
});
