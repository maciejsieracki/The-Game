// plural-variants.test.mjs — testy wspólnego kroku odmiany liczebnika (R-CLAUDE-D5-I18N-ODMIANA-RESZTA-20261223, runda 3).
// Oczekiwane teksty z testów przykładowych są wpisane ręcznie. Testy na wszystkich 50 wpisach porównują wynik modułu
// z renderem prawdziwego @fluent/bundle (port: locales/pl, web: webValue) — bez użycia funkcji testowanej.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { FluentBundle, FluentResource } from '@fluent/bundle';
import { expandPluralVariants, loadPluralEntries, preparePluralEntries } from './plural-variants.mjs';

const LOCALES_PL = new URL('../../../../locales/pl/', import.meta.url);
const entries = loadPluralEntries();
const prepared = preparePluralEntries(entries);
const byKey = new Map(prepared.map((p) => [p.key, p]));

/** Bundle z prawdziwymi plikami locales/pl (bez znaków izolacji, jak w tekście portu). */
function portBundle() {
  const b = new FluentBundle('pl', { useIsolating: false });
  for (const f of readdirSync(LOCALES_PL).filter((n) => n.endsWith('.ftl')).sort()) {
    const errors = b.addResource(new FluentResource(readFileSync(new URL(f, LOCALES_PL), 'utf8')));
    assert.deepEqual(errors, [], `błędy składni w ${f}`);
  }
  return b;
}
const PORT = portBundle();

/** Render wzorca Fluent (klucz `k` z `source`) ze zmiennymi; liczby podaje się jako napisy, selektory jako liczby. */
function render(source, args) {
  const b = new FluentBundle('pl', { useIsolating: false });
  b.addResource(new FluentResource(source));
  const msg = b.getMessage('k');
  const errors = [];
  const out = b.formatPattern(msg.value, args, errors);
  assert.deepEqual(errors, [], 'błąd formatowania');
  return out;
}

const NUMBERS = [0, 1, 2, 5, 12, 21, 22, 25, 1.5];

// Zmienne sceny: wyświetlane liczby = String(n) (jak w porcie), pozostałe zmienne — stały tekst.
function argsFor(entry, n) {
  const args = {};
  const names = new Set([...entry.value.matchAll(/\{ \$(\w+) \}/g)].map((m) => m[1]));
  for (const name of names) args[name] = `V_${name}`;
  for (const sel of entry.selectors) {
    const shown = sel.replace(/Num$/, '');
    args[sel] = n;
    if (names.has(shown)) args[shown] = String(n);
  }
  return args;
}

test('all 56 entries: module output = webValue render, for every number (Fluent render independent of the module)', () => {
  assert.equal(entries.length, 56, 'number of plural entries (+ hex-liczba and cac-garrison-units-count, R-CLAUDE-D5-I18N-RESZTKI-PO-46-20261225) (50 from the list: 52 minus two gainslots restored to base, W2, plus 2 bonus keys, objection 1 of defence r5, plus the building counter and the trade label)');
  for (const entry of entries) {
    const webSource = `k = ${entry.webValue}`;
    for (const n of NUMBERS) {
      const args = argsFor(entry, n);
      const port = PORT.formatPattern(PORT.getMessage(entry.key).value, args);
      const want = render(webSource, args);
      const got = expandPluralVariants(port, [byKey.get(entry.key)]);
      assert.equal(got.out, want, `${entry.key} n=${n}: port „${port}”`);
      assert.equal(got.stale, 0, `${entry.key} n=${n}: błędna forma w zrenderowanym porcie`);
      assert.equal(got.n, 1, `${entry.key} n=${n}: liczba zamian`);
    }
  }
});

test('przykład ręczny: manpower 3 → „pełne jednostki” w porcie, „pełnych jednostek” w webie', () => {
  const port = 'Manpower: 5 · Możesz zwerbować 3 pełne jednostki · Kliknij po szczegóły.';
  const got = expandPluralVariants(port, [byKey.get('hd-manpower-rekrfull-mozesz-zwerb')]);
  assert.equal(got.out, 'Manpower: 5 · Możesz zwerbować 3 pełnych jednostek · Kliknij po szczegóły.');
  assert.equal(got.n, 1);
  assert.equal(got.stale, 0);
});

test('przykład ręczny: miasta — 1 miasto → 1 miast, 2 miasta → 2 miast, 5 miast → 5 miast', () => {
  const p = [byKey.get('ng-city-limit-opt')];
  assert.equal(expandPluralVariants('1 miasto', p).out, '1 miast');
  assert.equal(expandPluralVariants('2 miasta', p).out, '2 miast');
  assert.equal(expandPluralVariants('5 miast', p).out, '5 miast');
});

test('mutacja: zła forma dla liczby w porcie („3 pełnych jednostek”) nie jest zamieniana i jest liczona jako błędna forma', () => {
  const port = 'Manpower: 5 · Możesz zwerbować 3 pełnych jednostek · Kliknij po szczegóły.';
  const got = expandPluralVariants(port, [byKey.get('hd-manpower-rekrfull-mozesz-zwerb')]);
  assert.equal(got.out, port);
  assert.equal(got.n, 0);
  assert.equal(got.stale, 1);
});

test('mutacja: zła forma dla innej liczby (13 → „pełne jednostki”, 13 wymaga „pełnych”) jest błędną formą', () => {
  const port = 'Manpower: 5 · Możesz zwerbować 13 pełne jednostki · Kliknij po szczegóły.';
  const got = expandPluralVariants(port, [byKey.get('hd-manpower-rekrfull-mozesz-zwerb')]);
  assert.equal(got.stale, 1);
  assert.equal(got.n, 0);
});

test('mutacja: zmiana innego słowa zdania („zwerbowac”) → brak dopasowania, tekst portu zostaje (różnica wobec webu)', () => {
  const port = 'Manpower: 5 · Możesz zwerbowac 3 pełne jednostki · Kliknij po szczegóły.';
  const got = expandPluralVariants(port, [byKey.get('hd-manpower-rekrfull-mozesz-zwerb')]);
  assert.equal(got.out, port);
  assert.equal(got.n, 0);
  assert.equal(got.stale, 0);
});

test('napis liczby (skrót, nie liczba) nie jest zamieniany i nie jest błędem', () => {
  const port = 'Podsumowanie: OK surowców magazynowanych';
  const got = expandPluralVariants(port, [byKey.get('hd-podsumowanie-summary-surowcow')]);
  assert.equal(got.out, port);
  assert.equal(got.n, 0);
  assert.equal(got.stale, 0);
});

test('dwa selekty (edpl-zamienic-amount-pracy-na): wariant musi pasować do obu liczb', () => {
  const p = [byKey.get('edpl-zamienic-amount-pracy-na')];
  const ok = expandPluralVariants('Zamienić 2 Pracy na 2 Podatku?', p);
  assert.equal(ok.out, 'Zamienić 2 Pracy na 2 Podatku?');
  assert.equal(ok.n, 1);
  const wrong = expandPluralVariants('Zamienić 2 Pracy na 1 Podatku?', p);
  assert.equal(wrong.stale, 1, 'przy 1 forma „Podatku” jest błędna (wymagany „Podatek”)');
  assert.equal(wrong.n, 0);
  assert.equal(wrong.out, 'Zamienić 2 Pracy na 1 Podatku?');
});

test('wspólny moduł nie zmienia tekstu bez dopasowania (pusty wpis, zwykły tekst)', () => {
  const got = expandPluralVariants('Zwykły tekst bez liczebnika.', prepared);
  assert.equal(got.out, 'Zwykły tekst bez liczebnika.');
  assert.equal(got.n, 0);
  assert.equal(got.stale, 0);
});

test('strażnik kontekstu: ta sama fraza w webie poprawna (HUD „tury”) nie jest zamieniana', () => {
  const p = [byKey.get('edpl-glod-wojska-za-zywnosckarencja')];
  const port = '· Głód wojska za 2 tury — magazyn ujemny!';
  const webHud = '· Głód wojska za 2 tury — magazyn ujemny!';
  const got = expandPluralVariants(port, p, webHud);
  assert.equal(got.out, port);
  assert.equal(got.n, 0);
  assert.equal(got.kept, 1);
  assert.equal(got.stale, 0);
});

test('strażnik kontekstu: web panelu imperium („za 2 tur”) — zamiana na webValue', () => {
  const p = [byKey.get('edpl-glod-wojska-za-zywnosckarencja')];
  const got = expandPluralVariants('<b>Głód wojska za 2 tury</b>', p, '<b>Głód wojska za 2 tur</b>');
  assert.equal(got.out, '<b>Głód wojska za 2 tur</b>');
  assert.equal(got.n, 1);
  assert.equal(got.kept, 0);
});

test('zagnieżdżony wpis: zmienna z innego wpisu plural (koszt jednostki „1 rekrut”) rozwija się przed webValue', () => {
  const p = [byKey.get('hd-manpower-rekrfull-mozesz-zwerb'), byKey.get('hd-koszt-jednej-jednostki-kosztje')];
  const port = 'Manpower: 1 200 · Możesz zwerbować 3 pełne jednostki · Koszt jednej jednostki: 1 rekrut · Kliknij po szczegóły.';
  const web = 'Manpower: 1 200 · Możesz zwerbować 3 pełnych jednostek · Koszt jednej jednostki: 1 rekrutów · Kliknij po szczegóły.';
  const got = expandPluralVariants(port, p, web);
  assert.equal(got.out, web);
  assert.equal(got.stale, 0);
  assert.equal(got.kept, 0);
});
