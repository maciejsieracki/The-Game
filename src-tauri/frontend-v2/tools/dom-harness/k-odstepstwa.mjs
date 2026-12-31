/**
 * k-odstepstwa.mjs — JAWNA TABELA ODSTĘPSTW harnessów K-series (R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231, runda 4).
 *
 * Harness porównuje wyjście pinu (`gra/src/ui/cityPanel.ts`, pin 9b019a7d8) z portem. Różnice tekstu dla gracza,
 * które są ZAREJESTROWANYM odstępstwem (`tools/i18n-web-divergence.json`, decyzja właściciela 2026-12-23, poz. 44),
 * są tu jawnie zapisane jako para pin → port. Przed porównaniem `applyOdstepstwa` podstawia w wyjściu PINU tekst portu.
 *
 * Każdy wpis MUSI:
 *   - wskazywać klucz rejestru (`key`), którego `webValue` jest dokładnie równy `pin`, a `value` dokładnie równy `port`
 *     (inaczej `applyOdstepstwa` rzuca błąd: tabela rozjechana z rejestrem albo rejestr zmieniony);
 *   - występować w wyjściu pinu co najmniej raz (inaczej wpis jest martwy i `applyOdstepstwa` rzuca błąd).
 * Różnica spoza tabeli zostaje czerwona. Zmiana tekstu portu objętego wpisem także czerwieni harness.
 *
 * Plik:linia każdego odstępstwa: patrz `loc` (plik portu, gdzie tekst jest wypisany).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
export const REJESTR_PATH = join(HERE, '..', 'i18n-web-divergence.json');

/** Tabela: harness → wpisy. `pin` = tekst w wyjściu pinu (web), `port` = tekst w porcie. */
export const ODSTEPSTWA = {
  'run-k06b-units': [
    { key: 'k06b-garnizon-prawpct-do-100-cap', pin: 'PrawPct do 100% (cap)', port: 'Prawo % do 100% (limit)', loc: 'src/ui/cityPanel/k06b-garnizon.ts (buildGarnizonDetailCard, log@13)' },
    { key: 'k06b-garnizon-brak-hooka-silnika', pin: '(brak hooka silnika)', port: '(brak danych)', loc: 'src/ui/cityPanel/k06b-garnizon.ts (buildGarnizonDetailCard, log@6)' },
    { key: 'k06b-garnizon-auto-przydzial-pol-assignworke', pin: 'Auto-przydział pól (assignWorkedTiles)', port: 'Automatyczny przydział pól', loc: 'src/ui/cityPanel/k06b-garnizon.ts (buildOkolicaDetailCard, log@29)' },
  ],
  // K08C praca (R4): wszystkie wpisy = literały bez zmiennych (klucz rejestru webValue === pin, value === port).
  'run-k08c-praca-pin': [
    { key: 'k08c-praca-dobudynkow-round-praca-budynki', pin: 'doBudynkow = round(praca × %Budynki)', port: 'Część na budynki = praca × %Budynki (zaokrąglone)', loc: 'locales/pl/ui-city3.ftl:74 (k08c-praca-dobudynkow-round-praca-budynki; src/ui/cityPanel/k08c-praca.ts:68)' },
    { key: 'k08c-praca-dopuli-praca-dobudynkow-nigdy', pin: 'doPuli = praca − doBudynkow  (nigdy nie gubi reszty)', port: 'Część do puli = praca − część na budynki (nigdy nie gubi reszty)', loc: 'locales/pl/ui-city3.ftl:75 (src/ui/cityPanel/k08c-praca.ts:69)' },
    { key: 'k08c-praca-algorytm-splitpraca-production', pin: 'Algorytm (splitPraca + productionProgress)', port: 'Algorytm podziału Pracy i postępu produkcji', loc: 'locales/pl/ui-city3.ftl:84 (src/ui/cityPanel/k08c-praca.ts, buildPracaDetailCard)' },
    { key: 'k08c-praca-dobudynkow-idzie-do-kolejki', pin: 'doBudynkow idzie do kolejki produkcji (budynki, jednostki) co turę.', port: 'Część na budynki idzie do kolejki produkcji (budynki, jednostki) co turę.', loc: 'locales/pl/ui-city3.ftl:86 (krok algorytmu 2)' },
    { key: 'k08c-praca-dopuli-trafia-do-zapasu', pin: 'doPuli trafia do zapasu Pracy imperium (nie oznacza automatycznie wydatku na ulepszenia pól).', port: 'Część do puli trafia do zapasu Pracy imperium (nie oznacza automatycznie wydatku na ulepszenia pól).', loc: 'locales/pl/ui-city3.ftl:87 (krok algorytmu 3)' },
    { key: 'k08c-praca-kolejka-pusta-cala-praca', pin: 'Kolejka pusta: cała Praca miasta (doBudynkow + doPuli) idzie do puli imperium.', port: 'Kolejka pusta: cała Praca miasta (część na budynki + część do puli) idzie do puli imperium.', loc: 'locales/pl/ui-city3.ftl:88 (krok algorytmu 4)' },
    { key: 'k08c-praca-kolejka-zajeta-postep-dobudynk', pin: 'Kolejka zajęta: postęp += doBudynkow; gdy postęp ≥ koszt → budynek gotowy; reszta → doPuli.', port: 'Kolejka zajęta: postęp rośnie o część na budynki; gdy postęp ≥ koszt → budynek gotowy; reszta → część do puli.', loc: 'locales/pl/ui-city3.ftl:89 (krok algorytmu 5)' },
  ],
  'run-k09a-pin': [
    { key: 'k09a-tabs-podzial-pracy-niedostepny-brak', pin: 'Podział pracy niedostępny (brak hooka silnika).', port: 'Podział pracy niedostępny (silnik jeszcze tego nie obsługuje).', loc: 'src/ui/cityPanel/k09a-tabs.ts (exec.right.praca.noHook; k09a-paint.ts:141 showCityPanel)' },
  ],
};

let cachedRegistry = null;

/** Wczytuje rejestr odstępstw i indeksuje wpisy pl po kluczu. */
export function loadRejestr(path = REJESTR_PATH) {
  if (cachedRegistry && path === REJESTR_PATH) return cachedRegistry;
  const json = JSON.parse(readFileSync(path, 'utf8'));
  const byKey = new Map();
  for (const e of json.entries ?? []) {
    if (e.lang === 'pl') byKey.set(e.key, e);
  }
  if (path === REJESTR_PATH) cachedRegistry = byKey;
  return byKey;
}

/** Sprawdza wszystkie wpisy tabeli względem rejestru. Zwraca listę błędów (pusta = zgodne). */
export function sprawdzTabele(tabela = ODSTEPSTWA, rejestr = loadRejestr()) {
  const errors = [];
  for (const [harness, wpisy] of Object.entries(tabela)) {
    for (const w of wpisy) {
      const r = rejestr.get(w.key);
      if (!r) { errors.push(`${harness}: klucz rejestru „${w.key}” nie istnieje`); continue; }
      if (r.webValue !== w.pin) errors.push(`${harness}: ${w.key}: pin ≠ webValue rejestru`);
      if (r.value !== w.port) errors.push(`${harness}: ${w.key}: port ≠ value rejestru`);
    }
  }
  return errors;
}

/**
 * Podstawia w tekście wyjścia pinu (`text`, np. JSON) teksty portu dla wpisów tabeli danego harnessu.
 * Rzuca błąd tylko, gdy tabela jest rozjechana z rejestrem. Zwraca { text, uzyte } — `uzyte` = klucze wpisów,
 * które podstawiono w TYM tekście. Harness dodaje je do zbioru i na końcu wywołuje `martweWpisy`.
 */
export function applyOdstepstwa(harness, text, tabela = ODSTEPSTWA) {
  const wpisy = tabela[harness] ?? [];
  const bledy = sprawdzTabele(tabela).filter((b) => b.startsWith(`${harness}:`));
  if (bledy.length) throw new Error(`Tabela odstępstw rozjechana: ${bledy.join('; ')}`);
  let out = text;
  const uzyte = [];
  for (const w of wpisy) {
    if (!out.includes(w.pin)) continue;
    out = out.split(w.pin).join(w.port);
    uzyte.push(w.key);
  }
  return { text: out, uzyte };
}

/** Wpisy tabeli harnessu, których nie użyto w żadnym porównaniu (martwe = FAIL bramki). */
export function martweWpisy(harness, zbiorUzyte, tabela = ODSTEPSTWA) {
  return (tabela[harness] ?? []).filter((w) => !zbiorUzyte.has(w.key)).map((w) => w.key);
}
