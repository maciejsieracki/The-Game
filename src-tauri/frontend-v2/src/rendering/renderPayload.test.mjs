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

test('format 2 decodes deep-equal to the full DTO produced by Rust for the same session', () => {
  assert.equal(isCompactRenderSession(compact), true);
  assert.deepStrictEqual(decodeRenderSession(compact), full);
});

test('a response without format 2 (legacy full DTO) passes through unchanged', () => {
  assert.equal(isCompactRenderSession(full), false);
  assert.equal(decodeRenderSession(full), full);
  const explicitOne = { ...full, format: 1 };
  assert.equal(decodeRenderSession(explicitOne), explicitOne);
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
  assert.equal(frame.fog.state.length, 24);
  assert.equal(frame.reveal.revealAllLand, false);
});

test('overlay-only deposits come from hexOverlays', () => {
  const { frame } = decodeRenderSession(compact);
  assert.deepStrictEqual(compact.frame.hexOverlays, [['zloze_gliny', [12, 15]], ['zloze_konia', [14]]]);
  assert.equal(frame.hexState[12].nakladka, 'zloze_gliny');
  assert.equal(frame.hexState[14].nakladka, 'zloze_konia');
  assert.equal(frame.hexState[5].nakladka, 'zloze_konia');
  assert.equal(frame.hexState[5].roadMask, 42);
  assert.equal(frame.hexOverlays, undefined);
});

test('decoded hexes do not share state (mutating one default hex leaves the others intact)', () => {
  const { frame } = decodeRenderSession(compact);
  frame.hexState[0].roadMask = 9;
  assert.equal(frame.hexState[1].roadMask, 0);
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
  bad((p) => { p.map.riverEdges.push([24, [1]]); }, /riverEdges index 24/);
  bad((p) => { p.frame.fog[0] = 7; }, /unknown fog code 7/);
  bad((p) => { p.frame.fog.length -= 2; }, /fog runs cover/);
  bad((p) => { p.frame.hexState[1].i = p.frame.hexState[0].i; }, /strictly ascending/);
  bad((p) => { p.frame.hexState[0].i = 24; }, /out of range|strictly ascending/);
  bad((p) => { p.frame.hexOverlays[0][0] = 'las'; }, /not a deposit/);
  bad((p) => { p.frame.hexOverlays[0][1] = [15, 12]; }, /strictly ascending/);
  bad((p) => { p.frame.hexOverlays[0][1] = [24]; }, /out of range/);
  bad((p) => { p.frame.hexOverlays[0][1] = [3]; }, /already set/);
  bad((p) => { p.frame.hexOverlays[1][1] = [12]; }, /already set/);
});
