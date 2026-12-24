import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  decodeTurnEventsResponse,
  hasTurnEventsGap,
  KNOWN_TURN_EVENTS_GAPS,
  GAP_BUNT_MIASTA,
  GAP_DZIENNIK_RACJI,
  GAP_LIMIT_WSPOLNY,
  GAP_POLA_WPISU,
  GAP_ZMIANA_EPOKI,
  TurnEventsDecodeError,
  TURN_EVENT_KINDS,
} from './turnEvents.ts';
import { getTurnEvents } from './bridgeTypes.ts';

/**
 * Odpowiedź mostu w kształcie `BridgeResponse.turnEvents` (camelCase), taka jak daje Rust dla dwóch wpisów webowego
 * `warEventLog` (`capture-*`, `elim-cs-*`) w bieżącej turze 5. Wszystkie 21 luk: dzienniki, karty blokujące i pola,
 * których silnik nie niesie. Kolejność luk = kolejność tabeli raportu (`KNOWN_TURN_EVENTS_GAPS`).
 * To ręczna kopia listy z rust-port/view-model/src/turn_events.rs (`KNOWN_TURN_EVENTS_GAPS`); żaden test jej nie
 * porównuje z wyjściem Rust, więc przy zmianie listy po stronie Rust trzeba ją zaktualizować tutaj ręcznie.
 */
const RUST_ALL_GAPS = [
  'dziennikRacjiAuto',
  'dziennikWiosek',
  'dziennikSzlakowHandlowych',
  'dziennikPrzemarszow',
  'zmianaEpoki',
  'epokaLudowMorza',
  'wypowiedzenieWojny',
  'administratorMiasta',
  'doswiadczeniWojownicy',
  'zatrzymanieMarszu',
  'zbadanaTechnologia',
  'odlozoneEot',
  'ostrzezenieBuntu',
  'buntMiasta',
  'pustaProdukcja',
  'skrzynkaDyplomacji',
  'stolNegocjacyjny',
  'ukryteWpisy',
  'podpowiedziFarmy',
  'polaWpisu',
  'limitWspolnyDziennika',
];

const EVENT_CAPTURE = {
  id: 'capture-5-7-1-2',
  icon: '\u{1F3F0}',
  title: 'Miasto zdobyte: Rzym',
  subtitle: 'Zdobyte przez gracza',
  kind: 'city',
  turnCreated: 5,
};
const EVENT_ELIM = {
  id: 'elim-cs-5-2',
  icon: '\u{1F3F4}',
  title: 'ELIMINACJA: Galowie',
  subtitle: 'Podbita — kliknij po szczegóły',
  kind: 'diplo',
  negative: true,
  turnCreated: 5,
};

function response(turnEvents) {
  return { contractVersion: 1, requestId: 'te', result: { kind: 'state', state: {} }, turnEvents };
}

test('the Rust wire answer decodes to the same events and gaps, in order', () => {
  const decoded = decodeTurnEventsResponse(response({ events: [EVENT_CAPTURE, EVENT_ELIM], gaps: RUST_ALL_GAPS }));
  assert.deepEqual(decoded.events, [EVENT_CAPTURE, EVENT_ELIM]);
  assert.deepEqual(decoded.gaps, RUST_ALL_GAPS);
});

test('the known gap list is the report table order and has 21 names', () => {
  assert.equal(KNOWN_TURN_EVENTS_GAPS.length, 21);
  assert.deepEqual([...KNOWN_TURN_EVENTS_GAPS], RUST_ALL_GAPS);
  assert.equal(new Set(KNOWN_TURN_EVENTS_GAPS).size, KNOWN_TURN_EVENTS_GAPS.length);
});

test('an empty event list with every gap decodes, and the gaps still say the list is not complete', () => {
  const decoded = decodeTurnEventsResponse(response({ events: [], gaps: RUST_ALL_GAPS }));
  assert.deepEqual(decoded.events, []);
  assert.equal(hasTurnEventsGap(decoded, GAP_DZIENNIK_RACJI), true, 'empty list is not proof of no events');
  assert.equal(hasTurnEventsGap(decoded, GAP_BUNT_MIASTA), true);
});

test('omitted subtitle and negative stay omitted, never null or false', () => {
  const plain = { id: 'capture-5-1-0-1', icon: 'x', title: 'Zdobycie', kind: 'city', turnCreated: 5 };
  const decoded = decodeTurnEventsResponse(response({ events: [plain], gaps: [] }));
  const [event] = decoded.events;
  assert.equal(Object.prototype.hasOwnProperty.call(event, 'subtitle'), false);
  assert.equal(Object.prototype.hasOwnProperty.call(event, 'negative'), false);
  assert.deepEqual(event, plain);
});

test('an empty title is a valid card without its own title (web behaviour)', () => {
  const card = { id: 'war-5-1-2', icon: 'x', title: '', kind: 'enemy', turnCreated: 5 };
  assert.equal(decodeTurnEventsResponse(response({ events: [card], gaps: [] })).events[0].title, '');
});

test('every kind of the web SidePanelEventKind decodes', () => {
  assert.deepEqual([...TURN_EVENT_KINDS], ['science', 'culture', 'city', 'unit', 'enemy', 'info', 'diplo']);
  for (const kind of TURN_EVENT_KINDS) {
    const card = { id: `k-${kind}`, icon: 'x', title: 't', kind, turnCreated: 1 };
    assert.equal(decodeTurnEventsResponse(response({ events: [card], gaps: [] })).events[0].kind, kind);
  }
});

test('a missing turnEvents key is an explicit error (old engine), not an empty list', () => {
  assert.throws(() => decodeTurnEventsResponse({ contractVersion: 1, requestId: 'x', result: { kind: 'state', state: {} } }), TurnEventsDecodeError);
});

test('extra or missing top-level keys are rejected', () => {
  assert.throws(() => decodeTurnEventsResponse(response({ events: [], gaps: [], extra: 1 })), TurnEventsDecodeError);
  assert.throws(() => decodeTurnEventsResponse(response({ events: [] })), TurnEventsDecodeError);
});

test('an event field outside the contract (hex, cityId, origin) is rejected, not silently kept', () => {
  for (const extra of [{ hex: { q: 1, r: 2 } }, { cityId: '3' }, { origin: 'other-civs' }, { blocking: true }]) {
    const card = { ...EVENT_CAPTURE, ...extra };
    assert.throws(() => decodeTurnEventsResponse(response({ events: [card], gaps: [] })), TurnEventsDecodeError);
  }
});

test('negative: false is rejected, since the engine writes true or omits the field', () => {
  const card = { ...EVENT_CAPTURE, negative: false };
  assert.throws(() => decodeTurnEventsResponse(response({ events: [card], gaps: [] })), /negative/);
});

test('an empty subtitle is rejected, since the engine omits it instead', () => {
  const card = { ...EVENT_CAPTURE, subtitle: '' };
  assert.throws(() => decodeTurnEventsResponse(response({ events: [card], gaps: [] })), /subtitle/);
});

test('bad event shapes are rejected: unknown kind, empty id, negative or fractional turn, non-object', () => {
  const bad = [
    { ...EVENT_CAPTURE, kind: 'farm' },
    { ...EVENT_CAPTURE, id: '' },
    { ...EVENT_CAPTURE, turnCreated: -1 },
    { ...EVENT_CAPTURE, turnCreated: 2.5 },
    { ...EVENT_CAPTURE, turnCreated: null },
    'capture-5-1-0-1',
  ];
  for (const card of bad) {
    assert.throws(() => decodeTurnEventsResponse(response({ events: [card], gaps: [] })), TurnEventsDecodeError, JSON.stringify(card));
  }
});

test('an unknown gap name, a duplicate gap, or a gap out of table order is rejected', () => {
  assert.throws(() => decodeTurnEventsResponse(response({ events: [], gaps: ['nieznana'] })), /nieznana/);
  assert.throws(() => decodeTurnEventsResponse(response({ events: [], gaps: [GAP_ZMIANA_EPOKI, GAP_ZMIANA_EPOKI] })), /dwa razy/);
  assert.throws(() => decodeTurnEventsResponse(response({ events: [], gaps: [GAP_POLA_WPISU, GAP_DZIENNIK_RACJI] })), /kolejności/);
});

test('a subset of gaps in table order decodes, and hasTurnEventsGap reads it', () => {
  const decoded = decodeTurnEventsResponse(response({ events: [EVENT_ELIM], gaps: [GAP_ZMIANA_EPOKI, GAP_POLA_WPISU] }));
  assert.equal(hasTurnEventsGap(decoded, GAP_ZMIANA_EPOKI), true);
  assert.equal(hasTurnEventsGap(decoded, GAP_DZIENNIK_RACJI), false, 'a source without a gap is provided by Rust');
});

test('getTurnEvents builds the bare command the Rust wire expects', () => {
  assert.deepEqual(getTurnEvents(), { kind: 'get_turn_events' });
  assert.equal(JSON.stringify(getTurnEvents()), '{"kind":"get_turn_events"}');
});

/**
 * Zgodność z Rustem (D3-27, uwaga Final Control): lista luk czytana z rust-port/view-model/src/turn_events.rs
 * (`KNOWN_TURN_EVENTS_GAPS`, te same nazwy i kolejność). Rozjazd kopii wykrywa ten test, nie ręczne przeglądanie.
 */
test('lista luk jest zgodna z KNOWN_TURN_EVENTS_GAPS w rust-port/view-model/src/turn_events.rs (nazwy i kolejność)', () => {
  const src = readFileSync(new URL('../../../../rust-port/view-model/src/turn_events.rs', import.meta.url), 'utf8');
  const values = new Map();
  for (const m of src.matchAll(/pub const (GAP_\w+): &str = "([^"]+)";/g)) values.set(m[1], m[2]);
  const block = /pub const KNOWN_TURN_EVENTS_GAPS: \[&str; \d+\] = \[([\s\S]*?)\];/.exec(src);
  assert.ok(block, 'KNOWN_TURN_EVENTS_GAPS jest w turn_events.rs');
  const rust = [...block[1].matchAll(/GAP_\w+/g)].map(m => {
    assert.ok(values.has(m[0]), `${m[0]} ma wartość`);
    return values.get(m[0]);
  });
  assert.deepEqual([...KNOWN_TURN_EVENTS_GAPS], rust);
  assert.equal(rust.length, 21);
});
