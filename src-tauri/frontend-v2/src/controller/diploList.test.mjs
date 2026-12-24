import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  compareDiploListEntries,
  decodeDiploListResponse,
  DiploListDecodeError,
  DIPLO_TREATY_KINDS,
  formatDiploCivListLines,
  formatRelationRow,
  GAP_KONTAKTY,
  KNOWN_DIPLO_LIST_GAPS,
  lineInputFromEntry,
  tierLabel,
  treatyDisplayLabel,
  treatyLabelsOf,
} from './diploList.ts';
import { getDiploList } from './bridgeTypes.ts';

/**
 * Odpowiedź mostu w kształcie `BridgeResponse.diploList` (camelCase), taka jak daje Rust dla dwóch cywilizacji
 * i miasta-państwa. Wszystkie 12 luk w kolejności `KNOWN_DIPLO_LIST_GAPS`.
 */
const RUST_GAPS = [
  'kontaktyDyplomatyczne',
  'respektKierunkowy',
  'etykietaKultury',
  'etykietaEpoki',
  'rekruciRozmowcy',
  'kolorZapasowy',
  'barbarzyncy',
  'eliminacjaWlascicieli',
  'podsumowanieGracza',
  'brakEtykietyWlasciciela',
  'kolejnoscPartnerow',
  'flagaMiastaPanstwaStartowa',
];

const ENTRY_GRECY = {
  ownerId: 2,
  name: 'Grecy',
  tier: 2,
  zaufanie: 45,
  population: 12,
  armyCount: 4,
  warPartnerIds: [1],
  alliancePartnerIds: [],
  tradePartnerIds: [],
};
const ENTRY_CITY_STATE = {
  ownerId: 3,
  name: 'Grecy · miasto-państwo',
  tier: 4,
  isCityState: true,
  zaufanie: 100,
  population: 0,
  armyCount: 0,
  treatyKinds: ['sojusz_pelny', 'umowa_szlakow'],
  warPartnerIds: [],
  alliancePartnerIds: [1],
  tradePartnerIds: [1],
};

function response(diploList) {
  return { contractVersion: 1, requestId: 'dl-1', result: { kind: 'state', state: {} }, diploList };
}

function validList(overrides = {}) {
  return { viewerOwnerId: 1, entries: [ENTRY_GRECY, ENTRY_CITY_STATE], gaps: RUST_GAPS, ...overrides };
}

/** Odczyt źródła Rust: nazwy i wartości stałych `GAP_*` oraz kolejność w `KNOWN_*`. */
function rustKnownGaps(relPath, knownConst) {
  const src = readFileSync(new URL(relPath, import.meta.url), 'utf8');
  const values = new Map();
  for (const m of src.matchAll(/pub const (GAP_\w+): &str = "([^"]+)";/g)) values.set(m[1], m[2]);
  const block = new RegExp(`pub const ${knownConst}: \\[&str; \\d+\\] = \\[([\\s\\S]*?)\\];`).exec(src);
  assert.ok(block, `${knownConst} is in ${relPath}`);
  return [...block[1].matchAll(/GAP_\w+/g)].map(m => {
    const value = values.get(m[0]);
    assert.ok(value, `${m[0]} has a value`);
    return value;
  });
}

test('lista luk jest zgodna z KNOWN_DIPLO_LIST_GAPS w rust-port/view-model/src/diplo_list.rs (ta sama nazwa i kolejność)', () => {
  const rust = rustKnownGaps('../../../../rust-port/view-model/src/diplo_list.rs', 'KNOWN_DIPLO_LIST_GAPS');
  assert.deepEqual([...KNOWN_DIPLO_LIST_GAPS], rust);
  assert.equal(KNOWN_DIPLO_LIST_GAPS.length, 12);
});

test('lista rodzajów traktatów jest zgodna z DIPLO_LIST_TREATY_KINDS w rust-port/view-model/src/diplo_list.rs (ta sama nazwa i kolejność)', () => {
  const src = readFileSync(new URL('../../../../rust-port/view-model/src/diplo_list.rs', import.meta.url), 'utf8');
  const block = /pub const DIPLO_LIST_TREATY_KINDS: \[&str; \d+\] = \[([\s\S]*?)\];/.exec(src);
  assert.ok(block, 'DIPLO_LIST_TREATY_KINDS is in diplo_list.rs');
  const rust = [...block[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
  assert.equal(rust.length, 9);
  assert.deepEqual([...DIPLO_TREATY_KINDS], rust);
  for (const kind of rust) assert.equal(typeof treatyDisplayLabel(kind), 'string', `etykieta dla ${kind}`);
});

test('decodeDiploListResponse przyjmuje poprawną odpowiedź i zwraca wpisy bez zmian', () => {
  const decoded = decodeDiploListResponse(response(validList()));
  assert.equal(decoded.viewerOwnerId, 1);
  assert.equal(decoded.entries.length, 2);
  assert.equal(decoded.entries[1].isCityState, true);
  assert.deepEqual(decoded.gaps, KNOWN_DIPLO_LIST_GAPS);
});

test('decodeDiploListResponse przyjmuje pustą listę z pełnym zestawem luk (brak kontaktów)', () => {
  const decoded = decodeDiploListResponse(response(validList({ entries: [] })));
  assert.deepEqual(decoded.entries, []);
  assert.ok(decoded.gaps.includes(GAP_KONTAKTY), 'pusta lista nie jest dowodem braku kontaktów');
});

test('decodeDiploListResponse odrzuca odpowiedź bez pola diploList', () => {
  assert.throws(() => decodeDiploListResponse({ contractVersion: 1, requestId: 'x' }), DiploListDecodeError);
});

test('decodeDiploListResponse odrzuca tier powyżej 4 i ujemny', () => {
  for (const tier of [5, -1, 2.5]) {
    assert.throws(
      () => decodeDiploListResponse(response(validList({ entries: [{ ...ENTRY_GRECY, tier }] }))),
      DiploListDecodeError,
      `tier ${tier}`,
    );
  }
});

test('decodeDiploListResponse odrzuca zaufanie poza 0–100', () => {
  assert.throws(() => decodeDiploListResponse(response(validList({ entries: [{ ...ENTRY_GRECY, zaufanie: 101 }] }))), DiploListDecodeError);
});

test('decodeDiploListResponse przyjmuje kolorHex #rrggbb i odrzuca inną postać', () => {
  const decoded = decodeDiploListResponse(response(validList({ entries: [{ ...ENTRY_GRECY, kolorHex: '#aabbcc' }] })));
  assert.equal(decoded.entries[0].kolorHex, '#aabbcc');
  assert.equal(decodeDiploListResponse(response(validList())).entries[0].kolorHex, undefined);
  for (const kolor of ['aabbcc', '#abc', '#zzzzzz', 7]) {
    assert.throws(() => decodeDiploListResponse(response(validList({ entries: [{ ...ENTRY_GRECY, kolorHex: kolor }] }))), /kolorHex/);
  }
});

test('decodeDiploListResponse odrzuca isCityState: false (Rust pomija pole zamiast pisać false)', () => {
  const entry = { ...ENTRY_GRECY, isCityState: false };
  assert.throws(() => decodeDiploListResponse(response(validList({ entries: [entry] }))), /isCityState/);
});

test('decodeDiploListResponse odrzuca pusty treatyKinds i nieznany rodzaj traktatu', () => {
  assert.throws(() => decodeDiploListResponse(response(validList({ entries: [{ ...ENTRY_GRECY, treatyKinds: [] }] }))), /treatyKinds/);
  assert.throws(
    () => decodeDiploListResponse(response(validList({ entries: [{ ...ENTRY_GRECY, treatyKinds: ['sojusz_tajny'] }] }))),
    /sojusz_tajny/,
  );
});

test('decodeDiploListResponse odrzuca nieznane pole wpisu (silnik go nie niesie)', () => {
  assert.throws(
    () => decodeDiploListResponse(response(validList({ entries: [{ ...ENTRY_GRECY, respekt: 50 }] }))),
    /"respekt"/,
  );
});

test('decodeDiploListResponse odrzuca brakujące wymagane pole i powtórzenia', () => {
  const { population: _drop, ...noPopulation } = ENTRY_GRECY;
  assert.throws(() => decodeDiploListResponse(response(validList({ entries: [noPopulation] }))), /population/);
  assert.throws(
    () => decodeDiploListResponse(response(validList({ entries: [ENTRY_GRECY, { ...ENTRY_CITY_STATE, ownerId: 2 }] }))),
    /dwa razy/,
  );
  assert.throws(
    () => decodeDiploListResponse(response(validList({ entries: [{ ...ENTRY_GRECY, warPartnerIds: [4, 4] }] }))),
    /powtórzenie/,
  );
});

test('decodeDiploListResponse odrzuca luki: brakującą, zmienioną kolejność i obcą nazwę', () => {
  assert.throws(() => decodeDiploListResponse(response(validList({ gaps: RUST_GAPS.slice(1) }))), /gaps/);
  const swapped = [...RUST_GAPS];
  [swapped[0], swapped[1]] = [swapped[1], swapped[0]];
  assert.throws(() => decodeDiploListResponse(response(validList({ gaps: swapped }))), /gaps/);
  assert.throws(() => decodeDiploListResponse(response(validList({ gaps: [...RUST_GAPS.slice(0, 10), 'inna'] }))), /gaps/);
});

test('formatDiploCivListLines daje wartości jak web (formatDiploCivListLines, diplomacy-display.ts:701) @ 07d2fbd72', () => {
  // Wektory z `diplo_list_gen_web_vectors.mjs` (pin 07d2fbd72): wyjście `formatDiploCivListLines` z kodu weba.
  assert.deepEqual(
    formatDiploCivListLines({
      cultureLabel: 'Kultura A',
      epochLabel: 'Epoka B',
      theirPopulation: 12.9,
      theirArmyCount: 4,
      theirRespektTowardPlayer: 37.5,
      ourRespektTowardThem: 61.2,
      zaufanie: 44.6,
      relationTierLabel: 'Neutralny',
    }),
    {
      metaLine: 'Kultura A · Epoka B',
      detailLine: 'Obywatele: 12 · Armia: 4 · Ich respekt: 38',
      perspectiveLine: 'Nasz respekt: 61 · Zaufanie: 45 · Relacja: Neutralny',
    },
  );
  assert.deepEqual(
    formatDiploCivListLines({ theirPopulation: 0, theirArmyCount: 0, zaufanie: 0, relationTierLabel: 'Wrogi' }),
    { metaLine: '', detailLine: 'Obywatele: 0 · Armia: 0', perspectiveLine: 'Zaufanie: 0 · Relacja: Wrogi' },
  );
  assert.deepEqual(formatDiploCivListLines({}), { metaLine: '', detailLine: '', perspectiveLine: '' });
});

test('linia z DTO pomija respekt (luka respektKierunkowy), nie wstawia zera', () => {
  const lines = formatDiploCivListLines(lineInputFromEntry(ENTRY_GRECY));
  assert.equal(lines.detailLine, 'Obywatele: 12 · Armia: 4');
  assert.equal(lines.perspectiveLine, 'Zaufanie: 45 · Relacja: Neutralny');
  assert.ok(!lines.detailLine.includes('respekt') && !lines.perspectiveLine.includes('respekt'));
  assert.ok(!lines.metaLine, 'brak kultury i epoki daje pustą linię meta');
});

test('etykiety traktatów są jak web (treatyDisplayLabel, diplomacy-display.ts:358) @ 07d2fbd72', () => {
  const webLabels = {
    pakt_nieagresji: 'Pakt nieagresji',
    sojusz_defensywny: 'Sojusz obronny',
    sojusz_pelny: 'Sojusz wojskowy',
    umowa_wymiany: 'Umowa wymiany',
    umowa_szlakow: 'Traktat handlowy',
    wasalizacja: 'Wasalizacja',
    prawo_wojskowe_przemarszu: 'Traktat przemarszu (wojskowy)',
    otwarte_granice: 'Traktat przemarszu (cywilny)',
    wspolna_walka_barbarzyncy: 'Wspólna walka z barbarzyńcami (3 tury)',
  };
  assert.deepEqual([...DIPLO_TREATY_KINDS], Object.keys(webLabels));
  for (const kind of DIPLO_TREATY_KINDS) assert.equal(treatyDisplayLabel(kind), webLabels[kind], kind);
  assert.deepEqual(treatyLabelsOf(ENTRY_CITY_STATE), ['Sojusz wojskowy', 'Traktat handlowy']);
  assert.deepEqual(treatyLabelsOf(ENTRY_GRECY), []);
});

test('etykiety poziomu relacji i przycinanie (tierLabel, diplomacyPanel.ts:110-137)', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(tierLabel), ['Wojna', 'Wrogi', 'Neutralny', 'Przyjazny', 'Sojusz']);
  assert.equal(tierLabel(9), 'Sojusz');
  assert.equal(tierLabel(-3), 'Wojna');
});

test('porządek listy: cywilizacje przed miastami-państwami, potem nazwa (compareDiploListEntries)', () => {
  const items = [
    { name: 'Zulusi · miasto-państwo', isCityState: true },
    { name: 'Żmudzini' },
    { name: 'Grecy' },
    { name: 'Chińczycy · miasto-państwo', isCityState: true },
  ];
  const sorted = items.slice().sort(compareDiploListEntries).map(e => e.name);
  assert.deepEqual(sorted, ['Grecy', 'Żmudzini', 'Chińczycy · miasto-państwo', 'Zulusi · miasto-państwo']);
});

test('porządek listy jak w webie: wektor z compareDiploListEntries (ui/diploListHud.ts:60) @ 07d2fbd72', () => {
  // Wektor z `diplo_list_gen_web_vectors.mjs` (pin 07d2fbd72): sort webowym komparatorem.
  const input = [
    { name: 'Zulusi · miasto-państwo', isCityState: true },
    { name: 'Żmudzini' },
    { name: 'Grecy' },
    { name: 'Chińczycy · miasto-państwo', isCityState: true },
    { name: 'Łacinicy' },
    { name: 'Ateńczycy' },
    { name: 'Rzymianie · miasto-państwo', isCityState: true },
  ];
  const sorted = input.slice().sort(compareDiploListEntries).map(e => e.name);
  assert.deepEqual(sorted, [
    'Ateńczycy',
    'Grecy',
    'Łacinicy',
    'Żmudzini',
    'Chińczycy · miasto-państwo',
    'Rzymianie · miasto-państwo',
    'Zulusi · miasto-państwo',
  ]);
});

test('wiersz relacji: pusta lista = brak, „Ty” dla fotela, najwyżej trzy nazwy i „+N”', () => {
  const name = id => `P${id}`;
  assert.equal(formatRelationRow('Wojny', [], name, 1), 'Wojny: brak');
  assert.equal(formatRelationRow('Wojny', [1, 3], name, 1), 'Wojny: Ty, P3');
  assert.equal(formatRelationRow('Sojusze', [4, 5, 6, 7, 8], name, 1), 'Sojusze: P4, P5, P6 +2');
});

test('getDiploList buduje komendę bez parametrów (wire kind get_diplo_list)', () => {
  assert.deepEqual(getDiploList(), { kind: 'get_diplo_list' });
});
