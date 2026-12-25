// K5 (R-CLAUDE-D5-I18N-NAZWY-Z-KODU-20261224): full texts typed by hand for keys from different families (pl and en),
// checked through the real @fluent/bundle on the files in locales/pl and locales/en. The expected strings are not generated
// from locales; the test catches every difference between the typed text and what the game actually displays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { FluentBundle, FluentResource } from '@fluent/bundle';

const LOCALES = new URL('../../../locales/', import.meta.url);

function bundleFor(lang) {
  const bundle = new FluentBundle(lang, { useIsolating: false });
  const dir = new URL(`${lang}/`, LOCALES);
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.ftl')).sort()) {
    bundle.addResource(new FluentResource(readFileSync(new URL(file, dir), 'utf8')));
  }
  return bundle;
}
const BUNDLES = { pl: bundleFor('pl'), en: bundleFor('en') };

/** Text of message `key` in `lang` for the arguments `args`; Fluent errors end the test. */
function render(lang, key, args = {}) {
  const bundle = BUNDLES[lang];
  const msg = bundle.getMessage(key);
  assert.ok(msg && msg.value, `missing key ${lang}:${key}`);
  const errors = [];
  const text = bundle.formatPattern(msg.value, args, errors);
  assert.deepEqual(errors.map(String), [], `${lang}:${key}`);
  return text;
}

// Families: session and new game, city (trade, labour, order, garrison, resources), engine hooks, errors, interface.
const CASES = [
  { key: 'start-sending', pl: 'Tworzenie nowej gry…', en: 'Creating the new game…' },
  { key: 'start-title', pl: 'Civ The Game — nowa gra', en: 'Civ The Game — new game' },
  { key: 'error-no-session-id', pl: 'Silnik zwrócił odpowiedź bez identyfikatora sesji; wynik zmiany jest niejednoznaczny. Nie ponawiamy tworzenia gry.',
    en: 'The engine returned a response without a session ID; the outcome of the change is ambiguous. Creating the game is not repeated.' },
  { key: 'session-render-info', args: { width: '168', height: '120', turn: '1', generation: '3' },
    pl: 'Odebrano mapę 168 × 120 i pierwszą ramkę tury 1 (sesja 3).',
    en: 'Received the 168 × 120 map and the first frame of turn 1 (session 3).' },
  { key: 'session-map-summary', args: { width: '168', height: '120', count: '1', countNum: 1 },
    pl: 'Silnik zwrócił mapę 168 × 120 (1 kafel).', en: 'The engine returned a 168 × 120 map (1 hex).' }, // i18n-allow: fixture pl field must stay Polish; only the en part is new
  { key: 'kcs-handelbrutto-daninalblgen-pol', args: { daninaLblGen: 'podatku' },
    pl: 'Handel brutto = Σ podatku pól', en: 'Gross trade = Σ podatku of hexes' }, // i18n-allow: fixture pl field must stay Polish; only the en part is new
  { key: 'kcs-nauka-floor-handelnetto-nauka',
    pl: 'Nauka = ⌊handel netto × %Nauka⌋ + budynki ← już zawiera mnożnik Waluty+Mennicy powyżej',
    en: 'Science = ⌊net trade × %Science⌋ + buildings ← already includes the Currency+Mint multiplier above' },
  { key: 'k04c-porzadek-porpct-waga-sz-szpct', pl: 'Porządek % ≈ waga szczęścia × Szczęście % + waga prawa × Prawo %',
    en: 'Order % ≈ happiness weight × Happiness % + law weight × Law %' },
  { key: 'k04c-porzadek-porpct-spada-kary-na', pl: 'Porządek % spada → kary na pracę, pieniądz, naukę, wzrost; przy skrajnym spadku bunt.',
    en: 'Order % falls → penalties to labour, money, science, growth; in an extreme fall, a revolt.' },
  { key: 'k06b-garnizon-prawpct-do-100-cap', pl: 'Prawo % do 100% (limit)', en: 'Law % up to 100% (limit)' },
  { key: 'k08c-praca-dobudynkow-idzie-do-kolejki',
    pl: 'Część na budynki idzie do kolejki produkcji (budynki, jednostki) co turę.',
    en: 'The share for buildings goes into the production queue (buildings, units) every turn.' },
  { key: 'k08c-praca-kolejka-pusta-cala-praca',
    pl: 'Kolejka pusta: cała Praca miasta (część na budynki + część do puli) idzie do puli imperium.',
    en: "Empty queue: all of the city's Labour (share for buildings + share to the pool) goes to the imperial pool." },
  { key: 'urc-needs-engine', pl: 'Wymaga obsługi przez silnik (w przygotowaniu)', en: 'Requires engine support (in preparation)' },
  { key: 'k04b-surowce-podglad-czeka-hak-getresourcea', pl: 'PODGLĄD — czeka na obsługę przez silnik', en: 'PREVIEW — waiting for engine support' },
  { key: 'err-field-power-fields', args: { where: '2' },
    pl: 'Siła pola: jednostka nr 2 musi mieć dokładnie pola: atak, obrona, suma.',
    en: 'Field power: unit no. 2 must have exactly three parts: attack, defence and total.' },
  { key: 'boot-rust-unavailable-text',
    pl: 'Uruchom aplikację desktopową. Tryb testowy nie zastępuje zwykłego startu.',
    en: 'Run the desktop application. Test mode does not replace a normal start.' },
  { key: 'mlo-unknown-error', pl: 'nieznany błąd (brak wartości błędu)', en: 'unknown error (no error value)' },
  { key: 'k09a-tabs-podzial-pracy-niedostepny-brak',
    pl: 'Podział pracy niedostępny (silnik jeszcze tego nie obsługuje).',
    en: 'Labour split unavailable (the engine does not support this yet).' },
  { key: 'err-field-power-finite', args: { where: '1', value: 'abc' },
    pl: 'Siła pola: wartość siły jednostki nr 1 musi być skończoną liczbą, dostałem abc.',
    en: 'Field power: a power value of unit no. 1 must be a finite number, got abc.' },
  { key: 'err-found-city-generation',
    pl: 'Odpowiedź na zakładanie pierwszego miasta należy do innej generacji sesji; nie ponawiamy polecenia.',
    en: 'The response to founding the first city belongs to another session generation; the command is not sent again.' },
  { key: 'err-load-no-state', pl: 'Silnik zwrócił odpowiedź wczytania gry bez stanu; nie ponawiamy polecenia.',
    en: 'The engine returned a game-loading response without state; the command is not sent again.' },
  { key: 'ucss-procmaxhp-maxhp-na-ture', args: { procMaxHp: '5' }, pl: '−5% maks. HP na turę', en: '−5% max HP per turn' },
  { key: 'sld-idb-warning',
    pl: '⚠ Główna pamięć zapisów w przeglądarce jest niedostępna w tej karcie — lista może pokazywać PRZESTARZAŁE zapisy (awaryjny odczyt ze starszej pamięci).',
    en: '⚠ The main browser save storage is not available in this tab — the list may show OUTDATED saves (fallback read from older storage).' },
  { key: 'edpl-grupy-wg-building-group', pl: '<div class="civ-emp-foot">Grupy budynków w kolejności: ',
    en: '<div class="civ-emp-foot">Building groups, in order: ' },
  { key: 'new-game-failed-title', pl: 'Nie udało się utworzyć gry', en: 'The game could not be created' },
  { key: 'new-game-failed-text',
    pl: 'Nowa gra nie została uruchomiona, ale Twoje ustawienia są zachowane. Wróć do kreatora i spróbuj ponownie.',
    en: 'The new game did not start, but your settings are kept. Return to the wizard and try again.' },
  { key: 'new-game-failed-busy',
    pl: 'Poprzednia próba utworzenia gry jeszcze trwa. Odczekaj chwilę, wróć do kreatora i spróbuj ponownie: Twoje ustawienia są zachowane.',
    en: 'The previous attempt to create a game is still running. Wait a moment, return to the wizard and try again: your settings are kept.' },
  { key: 'new-game-failed-return', pl: 'Wróć do kreatora', en: 'Return to the wizard' },
  { key: 'new-game-failed-details', pl: 'Szczegóły dla zgłoszenia błędu', en: 'Details for a bug report' },
  { key: 'error-stale-render', pl: 'Otrzymano mapę lub ramkę z innej sesji.', en: 'A map or frame from another session was received.' },
  { key: 'session-title', pl: 'Gra utworzona', en: 'Game created' },
  { key: 'ng-create-session', pl: 'Utwórz grę', en: 'Create the game' },
  { key: 'k08d-wealth-rownowaga-w', pl: 'Procent równowagi', en: 'Equilibrium rate' },
  { key: 'k08d-wealth-utrzymanie-rownowaga-w-pieniad', pl: 'Utrzymanie = procent równowagi × pieniądz miasta', en: 'Upkeep = equilibrium rate × city money' },
  { key: 'k08d-handel-stratakorupcji-handelbrutto-ha', args: { HANDEL_KORUPCJA_: '5' },
    pl: 'Strata z korupcji = handel brutto × 5% (dziś: stały %)', en: 'Corruption loss = gross trade × 5% (today: fixed %)' },
  { key: 'pbe-zapis-nieudany-brak-localstora', pl: 'Zapis nieudany (brak pamięci przeglądarki?)', en: 'Save failed (no browser storage?)' },
];

test('K5: full hand-typed texts (15+ keys from different families, pl and en) through @fluent/bundle', () => {
  assert.ok(CASES.length >= 15);
  for (const c of CASES) {
    assert.equal(render('pl', c.key, c.args), c.pl, `pl:${c.key}`);
    assert.equal(render('en', c.key, c.args), c.en, `en:${c.key}`);
  }
});

test('K5: the tile count and the word forms agree with the number (1 tile, 5 tiles) — the form-selection threshold', () => {
  assert.equal(render('pl', 'session-map-summary', { width: '3', height: '2', count: '5', countNum: 5 }), 'Silnik zwrócił mapę 3 × 2 (5 kafli).');
  assert.equal(render('en', 'session-map-summary', { width: '3', height: '2', count: '5', countNum: 5 }), 'The engine returned a 3 × 2 map (5 hexes).');
});
