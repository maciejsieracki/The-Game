import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  decodeTopBarResponse,
  hasTopBarGap,
  KNOWN_TOP_BAR_GAPS,
  GAP_ZLOTO_FOTEL_OBCY,
  GAP_EPOKA,
  OSIEDLA_MAX_WEB,
  TopBarDecodeError,
} from './topBar.ts';
import { getTopBar } from './bridgeTypes.ts';

const RUST_GAPS = [
  'epoka', 'nauka', 'skarbiecPrzyrost', 'zywnosc', 'praca', 'kultura', 'religia', 'rekruci', 'armia', 'moc',
  'tozsamoscCywilizacji', 'surowce', 'handel', 'dyplomacjaChipy', 'ludnoscPrzyrost', 'epokaBramka', 'uchwalaSol',
  'zlotoFotelObcy',
];

function humanBar(overrides = {}) {
  return {
    tura: 7,
    zloto: 42,
    ludnosc: 5,
    osiedla: 2,
    osiedlaMax: 99,
    gaps: RUST_GAPS.filter(g => g !== GAP_ZLOTO_FOTEL_OBCY),
    ...overrides,
  };
}

test('known gap table matches the Rust KNOWN_TOP_BAR_GAPS order and names', () => {
  // Copy of the list in rust-port/view-model/src/top_bar.rs (KNOWN_TOP_BAR_GAPS): a change on the Rust side needs one here.
  const rustSource = readFileSync(new URL('../../../../rust-port/view-model/src/top_bar.rs', import.meta.url), 'utf8');
  const constNames = [...rustSource.matchAll(/pub const KNOWN_TOP_BAR_GAPS: \[&str; \d+\] = \[([\s\S]*?)\];/g)][0][1]
    .split(',').map(s => s.trim()).filter(Boolean);
  const valueByConst = Object.fromEntries(
    [...rustSource.matchAll(/pub const (GAP_[A-Z_]+): &str = "([^"]+)";/g)].map(m => [m[1], m[2]]),
  );
  const rustNames = constNames.map(c => valueByConst[c]);
  assert.deepEqual([...KNOWN_TOP_BAR_GAPS], rustNames);
  assert.equal(OSIEDLA_MAX_WEB, 99);
});

test('getTopBar builds the bare command', () => {
  assert.deepEqual(getTopBar(), { kind: 'get_top_bar' });
});

test('human seat bar decodes with its treasury', () => {
  const bar = decodeTopBarResponse({ topBar: humanBar() });
  assert.equal(bar.tura, 7);
  assert.equal(bar.zloto, 42);
  assert.equal(bar.ludnosc, 5);
  assert.equal(bar.osiedla, 2);
  assert.equal(bar.osiedlaMax, 99);
  assert.equal(hasTopBarGap(bar, GAP_EPOKA), true, 'era is a named gap, not a value');
});

test('foreign seat bar has no zloto and names the gap', () => {
  const raw = humanBar();
  delete raw.zloto;
  raw.gaps = [...raw.gaps, GAP_ZLOTO_FOTEL_OBCY];
  const bar = decodeTopBarResponse({ topBar: raw });
  assert.equal('zloto' in bar, false, 'absent, never zero');
  assert.equal(hasTopBarGap(bar, GAP_ZLOTO_FOTEL_OBCY), true);
});

test('missing response field is a named error', () => {
  assert.throws(() => decodeTopBarResponse({ state: {} }), TopBarDecodeError);
});

test('unknown field, unknown gap and duplicate gap are rejected', () => {
  assert.throws(() => decodeTopBarResponse({ topBar: humanBar({ wojny: 1 }) }), /unknown field "wojny"/);
  assert.throws(() => decodeTopBarResponse({ topBar: humanBar({ gaps: ['nieznana'] }) }), /unknown gap/);
  assert.throws(
    () => decodeTopBarResponse({ topBar: humanBar({ gaps: ['epoka', 'epoka'] }) }),
    /listed twice|out of report table order/,
  );
});

test('gap order must follow the report table', () => {
  assert.throws(
    () => decodeTopBarResponse({ topBar: humanBar({ gaps: ['nauka', 'epoka'] }) }),
    /out of report table order/,
  );
});

test('zloto and its gap must agree', () => {
  const noZlotoNoGap = humanBar();
  delete noZlotoNoGap.zloto;
  assert.throws(() => decodeTopBarResponse({ topBar: noZlotoNoGap }), /both present or both absent/);

  const zlotoWithGap = humanBar({ gaps: [...RUST_GAPS] });
  assert.throws(() => decodeTopBarResponse({ topBar: zlotoWithGap }), /both present or both absent/);
});

test('city counts and osiedlaMax are checked', () => {
  assert.throws(() => decodeTopBarResponse({ topBar: humanBar({ osiedlaMax: 98 }) }), /osiedlaMax/);
  assert.throws(() => decodeTopBarResponse({ topBar: humanBar({ osiedla: 100 }) }), /above osiedlaMax/);
  assert.throws(() => decodeTopBarResponse({ topBar: humanBar({ osiedla: 0 }) }), /population without cities/);
});

test('non-integer or negative numbers are rejected', () => {
  assert.throws(() => decodeTopBarResponse({ topBar: humanBar({ tura: 1.5 }) }), /tura/);
  assert.throws(() => decodeTopBarResponse({ topBar: humanBar({ ludnosc: -1 }) }), /ludnosc/);
  assert.throws(() => decodeTopBarResponse({ topBar: humanBar({ zloto: Number.NaN }) }), /zloto/);
});
