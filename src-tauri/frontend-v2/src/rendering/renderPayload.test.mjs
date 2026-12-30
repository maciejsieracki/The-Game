import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeRenderSession, isCompactRenderSession } from './renderPayload.ts';

// Fikstury generuje test Rust `render_payload::tests::frontend_fixtures_match_encoder`
// (RENDER_PAYLOAD_WRITE_FIXTURES=1 cargo test -p civ-desktop render_payload); ten sam test pilnuje ich aktualności.
const load = (name) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const full = load('render-session-full.json');
const compact = load('render-session-compact.json');
const clone = (value) => structuredClone(value);

test('the compact response decodes deep-equal to the full DTO produced by Rust for the same session', () => {
  assert.equal(isCompactRenderSession(compact), true);
  assert.deepStrictEqual(decodeRenderSession(compact), full);
});

test('the full DTO (no format or format 1) passes through unchanged', () => {
  assert.equal(isCompactRenderSession(full), false);
  assert.equal(decodeRenderSession(full), full);
  const explicitOne = { ...full, format: 1 };
  assert.equal(decodeRenderSession(explicitOne), explicitOne);
});

test('an unknown format is an error, not a silent pass-through', () => {
  for (const format of [2, 3, 5, '4', null]) {
    assert.throws(() => decodeRenderSession({ ...clone(compact), format }), /unsupported format .*, expected 4/);
  }
});

test('river courses and territory are restored from hex indices, off-map hexes from their coordinates', () => {
  assert.deepStrictEqual(compact.map.rivers[1].hexes, [23, { q: 6, r: 3 }, { q: -1, r: 0 }]);
  const { map, frame } = decodeRenderSession(compact);
  assert.deepStrictEqual(frame.territory.byOwner[0], { ownerId: 0, hexes: [{ q: 2, r: 1 }, { q: 1, r: 2 }, { q: 6, r: 0 }] });
  assert.deepStrictEqual(map.rivers[1], { hexes: [{ q: 5, r: 3 }, { q: 6, r: 3 }, { q: -1, r: 0 }], kind: 'main' });
  assert.deepStrictEqual(map.hexes[23].rzekaKrawedzie, [0, 3, 5]);
  assert.deepStrictEqual(map.riverRenderPaths, [[{ q: 1, r: 1 }, { q: 2, r: 1 }], [{ q: 0, r: 4 }]]);
});

test('worked fields are restored from owner runs in the order of the full DTO', () => {
  assert.deepStrictEqual(compact.frame.overlays.workerFields, [
    { ownerId: 0, hexes: [8, 7] }, { ownerId: 3, hexes: [23, { q: 6, r: 0 }] }, { ownerId: -1, hexes: [0] }, { ownerId: 0, hexes: [13] },
  ]);
  assert.deepStrictEqual(decodeRenderSession(compact).frame.overlays.workerFields, [
    { hex: { q: 2, r: 1 }, ownerId: 0 }, { hex: { q: 1, r: 1 }, ownerId: 0 }, { hex: { q: 5, r: 3 }, ownerId: 3 },
    { hex: { q: 6, r: 0 }, ownerId: 3 }, { hex: { q: 0, r: 0 }, ownerId: -1 }, { hex: { q: 1, r: 2 }, ownerId: 0 },
  ]);
  const empty = clone(compact);
  empty.frame.overlays.workerFields = [];
  assert.deepStrictEqual(decodeRenderSession(empty).frame.overlays, { ...full.frame.overlays, workerFields: [] });
});

test('decoded map has coord derived from the index and sparse fields restored', () => {
  const { map, frame } = decodeRenderSession(compact);
  assert.equal(map.hexes.length, 24);
  assert.deepStrictEqual(map.hexes[13].coord, { q: 1, r: 2 });
  assert.deepStrictEqual(map.hexes[7].rzekaKrawedzie, [0, 3, 5]);
  assert.deepStrictEqual(map.hexes[8].rzekaKrawedzie, []);
  assert.equal(frame.hexState.length, 24);
  assert.equal(frame.hexState[0].nakladka, 'brak');
  assert.equal(frame.hexState[0].ulepszenia, null);
  assert.equal(frame.hexState[9].villagePresent, true);
  assert.deepStrictEqual(frame.hexState[9].ulepszenia, []);
  assert.equal(frame.hexState[11].zlozeUkryte, 'Ruda żelaza — ukryte (widoczne od epoki Żelazo)');
  assert.equal(frame.hexState[11].zloze, null);
  assert.equal(frame.hexState[0].zlozeUkryte, null);
  assert.equal(frame.hexState[14].forestClearing, true);
  assert.equal(frame.hexState[14].nakladka, 'las');
  assert.equal(frame.hexState[3].forestClearing, false);
  assert.equal(frame.hexState[0].forestClearing, false);
  assert.equal(frame.fog.state.length, 24);
  assert.equal(frame.reveal.revealAllLand, false);
});

test('decoded hexes do not share state (mutating one default hex leaves the others intact)', () => {
  const { frame } = decodeRenderSession(compact);
  frame.hexState[0].roadMask = 9;
  assert.equal(frame.hexState[1].roadMask, 0);
  // Hexes 10 and 12 use the same dictionary entry.
  assert.deepStrictEqual(frame.hexState[10], frame.hexState[12]);
  const { map } = decodeRenderSession(compact);
  map.hexes[7].rzekaKrawedzie.push(1);
  assert.deepStrictEqual(map.hexes[23].rzekaKrawedzie, [0, 3, 5]);
  frame.hexState[10].ulepszenia.push('x');
  frame.hexState[10].roadMask = 9;
  assert.deepStrictEqual(frame.hexState[12].ulepszenia, ['farma', 'droga']);
  assert.equal(frame.hexState[12].roadMask, 0);
});

test('malformed compact payloads are rejected like in the Rust decoder', () => {
  const bad = (mutate, pattern) => {
    const payload = clone(compact);
    mutate(payload);
    assert.throws(() => decodeRenderSession(payload), pattern);
  };
  bad((p) => { p.map.terrain.runs.length -= 2; }, /cover \d+ hexes, expected 24/);
  bad((p) => { p.map.terrain.runs.push(1); }, /odd length/);
  bad((p) => { p.map.terrain.runs[0] = 99; }, /dict index 99/);
  bad((p) => { p.map.terrain.runs[1] += 1; }, /cover more hexes|cover \d+ hexes/);
  bad((p) => { p.map.riverEdges.hexes[4] = 5; }, /riverEdges index 24 out of range/);
  bad((p) => { p.map.riverEdges.hexes[1] = 2; }, /riverEdges dict index 2 out of range/);
  bad((p) => { p.map.riverEdges.hexes.pop(); }, /riverEdges.hexes length/);
  bad((p) => { p.map.riverEdges = [[7, [0, 3, 5]]]; }, /riverEdges is malformed/);
  bad((p) => { p.frame.fog[0] = 7; }, /unknown fog code 7/);
  bad((p) => { p.frame.fog.length -= 2; }, /fog runs cover/);
  bad((p) => { p.frame.hexState.hexes[21] = 9; }, /hexState index 24 out of range/);
  bad((p) => { p.frame.hexState.hexes[1] = 7; }, /hexState dict index 7 out of range/);
  bad((p) => { p.frame.hexState.hexes[2] = 256; }, /hexState road mask 256 out of range/);
  bad((p) => { p.frame.hexState.hexes.pop(); }, /hexState.hexes length is not a multiple of 3/);
  bad((p) => { p.frame.hexState = [{ i: 3, nakladka: 'las' }]; }, /hexState is malformed/);
  bad((p) => { p.frame.territory.byOwner[0].hexes[0] = 24; }, /territory index 24 out of range/);
  bad((p) => { delete p.frame.territory; }, /territory is malformed/);
  bad((p) => { p.frame.overlays.workerFields[3].hexes[0] = 24; }, /workerFields index 24 out of range/);
  bad((p) => { p.frame.overlays.workerFields = [{ hex: { q: 2, r: 1 }, ownerId: 0 }]; }, /workerFields hexes are not an array/);
  bad((p) => { delete p.frame.overlays.workerFields[0].ownerId; }, /workerFields ownerId is not an integer/);
  bad((p) => { delete p.frame.overlays; }, /workerFields is malformed/);
  bad((p) => { p.map.rivers[0].hexes[1] = 24; }, /rivers index 24 out of range/);
  bad((p) => { p.map.riverRenderPaths[0][0] = 24; }, /riverRenderPaths index 24 out of range/);
  bad((p) => { p.map.rivers[0].hexes[0] = -1; }, /non-negative integer/);
  bad((p) => { p.map.rivers[1].hexes[1] = { q: 6 }; }, /coordinate is malformed/);
});
