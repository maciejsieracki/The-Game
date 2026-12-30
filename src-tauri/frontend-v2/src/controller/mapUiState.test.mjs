// R-CLAUDE-R3D-D2-MAPA-UI-STAN-OKNO-20261224: the build mode in the state of the map. `build` of testdata/map-ui.json is
// what `mapUiState.ts` sends for each `do`; `the_messages_of_main_reach_the_picture` in `gpu3d/build_ghost.rs` draws it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createMapUi } from './mapUiState.ts';

const { build } = JSON.parse(readFileSync(new URL('../../../src/gpu3d/testdata/map-ui.json', import.meta.url), 'utf8'));

test('the build mode goes to the 3D window and ends when the city panel opens', () => {
  const sent = [];
  const mapUi = createMapUi({ invoke: async (command, { input }) => { sent.push([command, input]); } });
  mapUi.newSession(7);
  for (const [i, step] of build.entries()) {
    if (step.do === 'open') mapUi.showCity(1);
    else if (step.do === 'close') mapUi.showCity(null);
    else mapUi.setBuildMode(step.do);
    assert.deepEqual(sent.splice(0), [['gpu3d_input', { ...step.sent, sessionGeneration: 7 }]], `step ${i}`);
  }
});

test('a new game starts without a build mode', () => {
  const sent = [];
  const mapUi = createMapUi({ invoke: async (_command, { input }) => { sent.push(input); } });
  mapUi.setBuildMode({ kind: 'city' });
  mapUi.newSession(8);
  mapUi.toggleBorders();
  assert.deepEqual(sent.map((s) => s.buildMode.kind), ['city', 'off']);
});
