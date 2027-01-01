// R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101: the F / M switches send the bridge commands and read the flags
// of the `fogToggle` answer (web `toggleDevFogFull` / `toggleDevRevealAllLand`, main.ts:13577 / :13592, pin 07d2fbd72).
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import { bundle } from '../../tools/dom-harness/build.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const out = mkdtempSync(join(tmpdir(), 'fog-toggle-'));
test.after(() => rmSync(out, { recursive: true, force: true }));
await bundle([join(root, 'src/controller/fogToggle.ts')], out);
// The single entry is written as `<outdir>/<name>.js` (name from the common base of the entries).
const bundled = readdirSync(out).find((name) => name.endsWith('.js'));
const { fogToggleCommand, sendFogToggle } = await import(pathToFileURL(join(out, bundled)).href);

test('F and M map to the two bridge kinds and nothing else', () => {
  assert.equal(JSON.stringify(fogToggleCommand('fog')), '{"kind":"toggle_dev_fog_full"}');
  assert.equal(JSON.stringify(fogToggleCommand('land')), '{"kind":"toggle_dev_reveal_all_land"}');
});

test('sendFogToggle sends one command and returns the flags of the answer', async () => {
  const sent = [];
  const answers = [
    { fogOn: false, revealAllLand: false },
    { fogOn: true, revealAllLand: true },
  ];
  const deps = {
    send: async (command) => {
      sent.push(command);
      return { fogToggle: answers[sent.length - 1], result: { state: {} } };
    },
  };
  assert.deepEqual(await sendFogToggle(deps, 'fog'), { fogOn: false, revealAllLand: false });
  assert.deepEqual(await sendFogToggle(deps, 'land'), { fogOn: true, revealAllLand: true });
  assert.deepEqual(sent, [{ kind: 'toggle_dev_fog_full' }, { kind: 'toggle_dev_reveal_all_land' }]);
});

test('an answer without fogToggle is a contract error, not a guessed state', async () => {
  const deps = { send: async () => ({ result: { state: {} } }) };
  await assert.rejects(() => sendFogToggle(deps, 'fog'), /missing fogToggle/);
});
