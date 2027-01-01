/**
 * k-odstepstwa.mjs — JAWNA TABELA ODSTĘPSTW harnessów K-series (R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231, runda 4).
 *
 * The harness compares the pin output (`gra/src/ui/cityPanel.ts`) with the port; the reference pin depends on the harness
 * (e.g. run-k03-units: web 9b019a7d8; see the entry comment in ODSTEPSTWA and the CI step "K-series harnesses").
 * Player-facing text differences that are a REGISTERED deviation (`tools/i18n-web-divergence.json`, owner decision 2026-12-23, REJESTR-RUST.md:4233 item 4 = D5-41 → D5-44),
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
  // R-CLAUDE-D5-HARNESS-K01A-K03-20270101: run-k03-units compares against web pin 9b019a7d8 (K03 = repin UI-3-E).
  // Template entries (no pin/port): the text comes only from the registry; every key must occur in the pin output.
  'run-k03-units': [
    { key: 'kcs-ulamek-ponizej-1-zostaje', loc: 'src/ui/cityPanel/k03-cards.ts (buildGrowthProgressTooltipCard, dc-note)' },
    { key: 'kcs-zdrowie-dodaje-do-wzrost', loc: 'src/ui/cityPanel/k03-cards.ts (buildZdrowieDetailCard, krok 1)' },
    { key: 'kcs-potencjal-szare-zloze-widoczne', loc: 'src/ui/cityPanel/k03-cards.ts (buildSurowceDetailCard, dc-note)' },
    { key: 'kcs-koszt-surowcowy-budynku-koszt', loc: 'src/ui/cityPanel/k03-cards.ts (buildSurowceDetailCard, krok 2)' },
    { key: 'kcs-handelbrutto-daninalblgen-pol', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, gross formula)' },
    { key: 'kcs-stratakorupcji-handelbrutto-ha', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, corruption formula)' },
    { key: 'kcs-handelnetto-handelbrutto-strat', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, net formula)' },
    { key: 'kcs-nauka-floor-handelnetto-nauka', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, science formula)' },
    { key: 'kcs-skarb-z-handlu-floor', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, treasury formula)' },
    { key: 'kcs-floor-handelnetto-handel-zamoz', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, wealth formula)' },
    { key: 'kcs-algorytm-podzialu-daninalblgen', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, algorithm header)' },
    { key: 'kcs-trasy-handlowe-z-budynkiem', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, krok 3)' },
    { key: 'kcs-bez-aktywnych-tras-handlowych', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, krok 3 bez tras)' },
    { key: 'kcs-odejmij-korupcje-dzis-staly', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, krok 4)' },
    { key: 'kcs-podziel-handelnetto-suwakami-s', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, krok 6)' },
    { key: 'kcs-suwak-ui-adjusthandelsplit', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, slider header)' },
    { key: 'kcs-kroki-co-10-handel', loc: 'src/ui/cityPanel/k03-cards.ts (buildHandelDetailCard, krok suwaka)' },
  ],
  'run-k06b-units': [
    { key: 'k06b-garnizon-auto-przydzial-pol-assignworke', pin: 'Auto-przydział pól (assignWorkedTiles)', port: 'Automatyczny przydział pól', loc: 'src/ui/cityPanel/k06b-garnizon.ts (buildOkolicaDetailCard, log@29)' },
    { key: 'k06b-garnizon-prawpct-do-100-cap', pin: 'PrawPct do 100% (cap)', port: 'Prawo % do 100% (limit)', loc: 'src/ui/cityPanel/k06b-garnizon.ts (buildGarnizonDetailCard, log@13)' },
    { key: 'k06b-garnizon-brak-hooka-silnika', pin: '(brak hooka silnika)', port: '(brak danych)', loc: 'src/ui/cityPanel/k06b-garnizon.ts (buildGarnizonDetailCard, log@6)' },
    // OKOLICA (R-CLAUDE-D5-HARNESS-K06B-OKOLICA-20261231): Fluent template with a numeral inflection; pin `+1 pierścień(e) poza zasięgiem`, port `+1 pierścień poza zasięgiem`.
    { key: 'k06b-garnizon-borderr-pierscien-e-poza', loc: 'tools/i18n-web-divergence.json (key); text in the pin output of run-k06b-units (src/ui/cityPanel/k06b-garnizon.ts:210, buildOkolicaDetailCard)' },
  ],
  // K08C praca (R4): wszystkie wpisy = literały bez zmiennych (klucz rejestru webValue === pin, value === port).
  'run-k08c-praca-pin': [
    { key: 'k08c-praca-dopuli-trafia-do-zapasu', pin: 'doPuli trafia do zapasu Pracy imperium (nie oznacza automatycznie wydatku na ulepszenia pól).', port: 'Część do puli trafia do zapasu Pracy imperium (nie oznacza automatycznie wydatku na ulepszenia pól).', loc: 'locales/pl/ui-city3.ftl:87 (krok algorytmu 3)' },
    { key: 'k08c-praca-kolejka-zajeta-postep-dobudynk', pin: 'Kolejka zajęta: postęp += doBudynkow; gdy postęp ≥ koszt → budynek gotowy; reszta → doPuli.', port: 'Kolejka zajęta: postęp rośnie o część na budynki; gdy postęp ≥ koszt → budynek gotowy; reszta → część do puli.', loc: 'locales/pl/ui-city3.ftl:89 (krok algorytmu 5)' },
    { key: 'k08c-praca-kolejka-pusta-cala-praca', pin: 'Kolejka pusta: cała Praca miasta (doBudynkow + doPuli) idzie do puli imperium.', port: 'Kolejka pusta: cała Praca miasta (część na budynki + część do puli) idzie do puli imperium.', loc: 'locales/pl/ui-city3.ftl:88 (krok algorytmu 4)' },
    { key: 'k08c-praca-dobudynkow-idzie-do-kolejki', pin: 'doBudynkow idzie do kolejki produkcji (budynki, jednostki) co turę.', port: 'Część na budynki idzie do kolejki produkcji (budynki, jednostki) co turę.', loc: 'locales/pl/ui-city3.ftl:86 (krok algorytmu 2)' },
    { key: 'k08c-praca-dopuli-praca-dobudynkow-nigdy', pin: 'doPuli = praca − doBudynkow  (nigdy nie gubi reszty)', port: 'Część do puli = praca − część na budynki (nigdy nie gubi reszty)', loc: 'locales/pl/ui-city3.ftl:75 (src/ui/cityPanel/k08c-praca.ts:69)' },
    { key: 'k08c-praca-algorytm-splitpraca-production', pin: 'Algorytm (splitPraca + productionProgress)', port: 'Algorytm podziału Pracy i postępu produkcji', loc: 'locales/pl/ui-city3.ftl:84 (src/ui/cityPanel/k08c-praca.ts, buildPracaDetailCard)' },
    { key: 'k08c-praca-dobudynkow-round-praca-budynki', pin: 'doBudynkow = round(praca × %Budynki)', port: 'Część na budynki = praca × %Budynki (zaokrąglone)', loc: 'locales/pl/ui-city3.ftl:74 (k08c-praca-dobudynkow-round-praca-budynki; src/ui/cityPanel/k08c-praca.ts:68)' },
  ],
  'run-k09a-pin': [
    { key: 'k09a-tabs-podzial-pracy-niedostepny-brak', pin: 'Podział pracy niedostępny (brak hooka silnika).', port: 'Podział pracy niedostępny (silnik jeszcze tego nie obsługuje).', loc: 'src/ui/cityPanel/k09a-tabs.ts (exec.right.praca.noHook; k09a-paint.ts:141 showCityPanel)' },
  ],
  // R-CLAUDE-D5-HARNESS-K04-RESZTA-20261231 (runda 1): pozycja 4 rejestru (REJESTR-RUST.md:4233, D5-41 → D5-44) dla K04B.
  // Entries cover texts without names in the code (preview awaiting the getResourceAccess hook; onPurchaseBuilding wiring required).
  'run-k04b-units': [
    { key: 'k04b-surowce-podglad-czeka-hak-getresourcea', pin: 'PODGLĄD — czeka hak getResourceAccess', port: 'PODGLĄD — czeka na obsługę przez silnik', loc: 'src/ui/cityPanel/k04b-surowce.ts (renderSurowce, podgląd; compact=false i compact=true)' }, // i18n-allow: registry text (REJESTR-RUST.md:4233), compared verbatim
    { key: 'k04b-queue-wymaga-wpiecia-onpurchasebuild', pin: 'Wymaga wpiecia onPurchaseBuilding przez silnik', port: 'Zakup wymaga obsługi przez silnik (w przygotowaniu)', loc: 'src/ui/cityPanel/k04b-queue.ts (appendBuildActionButtons, przycisk Kup)' }, // i18n-allow: registry text (REJESTR-RUST.md:4233), compared verbatim
  ],
  // R-CLAUDE-D5-TEKSTY-K04CD-20261231 (runda 2): pozycja 4 rejestru (REJESTR-RUST.md:4233, D5-41 → D5-44) i odmiana liczebników.
  // Wpisy szablonowe: pin = webValue rejestru, port = renderowanie value (w tym selektor liczebnika).
  'run-k04c-units': [
    { key: 'k04c-kultura-borderradius-pierscieni', loc: 'locales/pl/ui-city.ftl (k04c-kultura-borderradius-pierscieni; odmiana liczebnika); k04c-kultura.ts' },
    { key: 'k04c-kultura-brak-danych-silnika-hak', loc: 'locales/pl/ui-city.ftl (k04c-kultura-brak-danych-silnika-hak); k04c-kultura.ts' },
    { key: 'k04c-zamoznosc-rownowaga-w-utrzymaniebaza-w', loc: 'locales/pl/ui-city.ftl (k04c-zamoznosc-rownowaga-w-utrzymaniebaza-w); k04c-zamoznosc.ts' },
    { key: 'k04c-zamoznosc-w-0-karazero-dalej', loc: 'locales/pl/ui-city.ftl (k04c-zamoznosc-w-0-karazero-dalej); k04c-zamoznosc.ts' },
  ],
  'run-k04d-units': [
    { key: 'k04d-kultura-borderradius-pierscieni-wokol', loc: 'locales/pl/ui-city.ftl (k04d-kultura-borderradius-pierscieni-wokol); k04d-kultura.ts' },
  ],
  // R5: odstępstwa z szablonami Fluent (pin = webValue rejestru z polami { $x } wolnymi i równymi po obu stronach; port = value).
  'run-k07b-units': [
    { key: 'k07b-p1-grozi-bunt-revoltgraceremai-tu', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k07b-units' },
  ],
  'run-k08d-handel-pin': [
    { key: 'k08d-handel-trasy-handlowe-z-budynkiem', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-odejmij-korupcje-dzis-staly', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-nauka-floor-handelnetto-nauka', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-floor-handelnetto-handel-zamoz', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-skarb-z-handlu-floor', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-premiatrashandlo-handlu-aktywn', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-podziel-handelnetto-suwakami-s', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-bez-aktywnych-tras-handlowych', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-stratakorupcji-handelbrutto-ha', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-algorytm-podzialu-daninalblgen', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-kroki-co-10-handel', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-handelnetto-handelbrutto-strat', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-handelbrutto-daninalblgen-pol', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
    { key: 'k08d-handel-suwak-ui-adjusthandelsplit', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-handel-pin' },
  ],
  'run-k08d-wealth-pin': [
    { key: 'k08d-wealth-w-0-karazero-dalej', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-wealth-pin' },
    { key: 'k08d-wealth-wejscie-strumien-z-daninalblge', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-wealth-pin' },
    { key: 'k08d-wealth-rownowaga-w-utrzymaniebaza-w', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-wealth-pin' },
    { key: 'k08d-wealth-podzial-daninalblgen-handel-za', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-wealth-pin' },
    { key: 'k08d-wealth-koszt-utrzymania-rownowaga-w', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-wealth-pin' },
    { key: 'k08d-wealth-utrzymanie-rownowaga-w-pieniad', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08d-wealth-pin' },
    // R6 (REJESTR-RUST.md:4233, pozycja 4 sekcji 2026-12-23, D5-41 → D5-44: nazwy z kodu → zwykłe słowa): etykieta karty, „Pula +=” i krok algorytmu „cap/−=/×=”.
    { key: 'k08d-wealth-rownowaga-w', loc: 'src/ui/cityPanel/k08d-wealth.ts:176 (etykieta „Procent równowagi”; pin cityPanel.ts:5013 „Równowaga W”)' },
    { key: 'k08d-wealth-pula-wplyw-z-daninalblgen', loc: 'src/ui/cityPanel/k08d-wealth.ts:182 (krok „Kolejność ticku”; pin cityPanel.ts:5019 „Pula +=”)' },
    { key: 'k08d-wealth-cap-w-1-pula', loc: 'src/ui/cityPanel/k08d-wealth.ts:183 (krok „Kolejność ticku”; pin cityPanel.ts:5020 „W < cap … −= … ×=”)' },
  ],
  'run-k08e-pin': [
    { key: 'k08e-magazyn-ulamek-ponizej-1-zostaje', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-b-10-licznik-grace-brak', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-b-porpct-spada-kary-na', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-b-efekty-zdejmuja-sie-od', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-b-liczy-porpct-od-tego', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-b-przelicza-na-szpct-i', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-magazyn-bilans-produkcja-brutto-ludnos', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-b-porpct-waga-sz-szpct', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-b-borderradius-pierscieni-wokol', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-a-bilans-produkcja-brutto-koszt', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-b-progi-porpct-efekty-gameplay', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k04c-wyzywienie-ludnoscabsolutna-osob', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-a-osobrazem-osob', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin' },
    { key: 'k08e-karty-b-porpct', loc: 'tools/i18n-web-divergence.json (klucz); tekst w wyjściu pinu run-k08e-pin (PorPct → Porządek %, src/ui/cityPanel/k08e-karty-b.ts)' },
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
      // pin/port są opcjonalne (wpisy szablonowe biorą tekst wyłącznie z rejestru); gdy podane — muszą się zgadzać.
      if (w.pin !== undefined && r.webValue !== w.pin) errors.push(`${harness}: ${w.key}: pin ≠ webValue rejestru`);
      if (w.port !== undefined && r.value !== w.port) errors.push(`${harness}: ${w.key}: port ≠ value rejestru`);
      const zmienne = nazwyZmiennych(r.value);
      const dozwolone = new Set([...nazwyZmiennych(r.webValue)].flatMap((n) => [n, `${n}Num`]));
      for (const n of zmienne) if (!dozwolone.has(n)) errors.push(`${harness}: ${w.key}: zmienna { $${n} } portu nie występuje w webValue`);
    }
  }
  return errors;
}

// ─── Dopasowanie szablonów Fluent (R5: kontrakt testu, nie decyzja produktowa) ──────────────────────────────────────
// webValue (pin) jest wzorcem: każde { $x } jest polem wolnym (dopasowuje wartość w wyjściu pinu); powtórzenie tej
// samej zmiennej wymaga tej samej wartości (backreference). Port = renderowanie value tymi samymi zmiennymi,
// a selektor liczebnika { $xNum -> … } wybierany regułą pl (CLDR) z wartości x. Nic spoza rejestru nie jest dopasowywane.

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

/** Nazwy zmiennych `{ $x }` (i selektorów `$x ->`) w tekście rejestru. */
export function nazwyZmiennych(tekst) {
  return new Set([...tekst.matchAll(/\$([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1]));
}

/** Wzorzec regex dla webValue; grupy nazwane po zmiennych (powtórzenie → \k<nazwa>). */
export function wzorzecWebValue(webValue) {
  if (/\}$/.test(webValue)) throw new Error(`webValue kończy się zmienną (dopasowanie nieokreślone): ${webValue}`);
  const seen = new Set();
  let src = '';
  let last = 0;
  for (const m of webValue.matchAll(/\{ \$([A-Za-z_][A-Za-z0-9_]*) \}/g)) {
    src += escapeRe(webValue.slice(last, m.index));
    const n = m[1];
    src += seen.has(n) ? `\\k<${n}>` : `(?<${n}>[^\\n<>"]+?)`;
    seen.add(n);
    last = m.index + m[0].length;
  }
  src += escapeRe(webValue.slice(last));
  // Granice słów: dopasowanie nie może trafić w środek wyrazu (np. „pierścieni” w już podstawionym „pierścienia”).
  if (/^[\p{L}\p{N}]/u.test(webValue)) src = `(?<![\\p{L}\\p{N}])${src}`;
  if (/[\p{L}\p{N}]$/u.test(webValue)) src = `${src}(?![\\p{L}\\p{N}])`;
  return { src, names: [...seen] };
}

/** Kategoria liczebnika pl (CLDR): 1 → one; 2–4 (bez 12–14) → few; reszta liczb całkowitych → many; ułamki/brak → other. */
export function kategoriaPl(n) {
  if (!Number.isInteger(n)) return 'other';
  if (n === 1) return 'one';
  const m10 = n % 10;
  const m100 = n % 100;
  if (m10 >= 2 && m10 <= 4 && !(m100 >= 12 && m100 <= 14)) return 'few';
  return 'many';
}

/** Indeks nawiasu zamykającego `{` z pozycji `start`. */
function zamykajacy(tekst, start) {
  let depth = 0;
  for (let i = start; i < tekst.length; i++) {
    if (tekst[i] === '{') depth++;
    else if (tekst[i] === '}' && --depth === 0) return i;
  }
  throw new Error(`niedomknięty nawias w szablonie: ${tekst}`);
}

/** Renderuje podzbiór Fluent: { $x } oraz { $x -> [klucz] … *[klucz] … } (zagnieżdżone { $y } w gałęziach). */
export function renderFluent(tpl, vars) {
  let out = '';
  let i = 0;
  while (i < tpl.length) {
    if (tpl[i] !== '{') { out += tpl[i++]; continue; }
    const end = zamykajacy(tpl, i);
    const inner = tpl.slice(i + 1, end);
    const sel = /^\s*\$([A-Za-z_][A-Za-z0-9_]*)\s*->/.exec(inner);
    if (sel) {
      out += renderSelect(sel[1], inner.slice(sel[0].length), vars);
    } else {
      const v = /^\s*\$([A-Za-z_][A-Za-z0-9_]*)\s*$/.exec(inner);
      if (!v || !(v[1] in vars)) throw new Error(`brak wartości zmiennej w szablonie: ${inner}`);
      out += String(vars[v[1]]);
    }
    i = end + 1;
  }
  return out;
}

function renderSelect(nazwa, body, vars) {
  const base = nazwa.endsWith('Num') ? nazwa.slice(0, -3) : nazwa;
  const n = nazwa in vars ? Number(vars[nazwa]) : Number(vars[base]);
  const kat = Number.isFinite(n) ? kategoriaPl(n) : 'other';
  // Znaczniki wariantów na głębokości 0: `[klucz]` lub `*[klucz]`; tekst wariantu = do następnego znacznika.
  const znaczniki = [];
  let depth = 0;
  for (let i = 0; i < body.length; i++) {
    if (body[i] === '{') depth++;
    else if (body[i] === '}') depth--;
    else if (depth === 0 && body[i] === '[') {
      const m = /^\[([^\]]+)\]/.exec(body.slice(i));
      znaczniki.push({ at: i, len: m[0].length, key: m[1], star: i > 0 && body[i - 1] === '*' });
    }
  }
  const warianty = znaczniki.map((z, k) => {
    const from = z.at + z.len;
    const to = k + 1 < znaczniki.length ? (znaczniki[k + 1].star ? znaczniki[k + 1].at - 1 : znaczniki[k + 1].at) : body.length;
    return { key: z.key, star: z.star, text: body.slice(from, to).trim() };
  });
  const wybrany = warianty.find((w) => w.key === kat) ?? warianty.find((w) => w.star);
  if (!wybrany) throw new Error(`brak wariantu domyślnego w selektorze ${nazwa}`);
  return renderFluent(wybrany.text, vars);
}

/**
 * Podstawia w tekście wyjścia pinu (`text`, np. JSON) teksty portu dla wpisów tabeli danego harnessu.
 * Rzuca błąd tylko, gdy tabela jest rozjechana z rejestrem. Zwraca { text, uzyte } — `uzyte` = klucze wpisów,
 * które podstawiono w TYM tekście. Harness dodaje je do zbioru i na końcu wywołuje `martweWpisy`.
 */
export function applyOdstepstwa(harness, text, tabela = ODSTEPSTWA, rejestr = loadRejestr()) {
  const wpisy = tabela[harness] ?? [];
  const bledy = sprawdzTabele(tabela, rejestr).filter((b) => b.startsWith(`${harness}:`));
  if (bledy.length) throw new Error(`Tabela odstępstw rozjechana: ${bledy.join('; ')}`);
  let out = text;
  const uzyte = [];
  for (const w of wpisy) {
    const r = rejestr.get(w.key);
    const { src } = wzorzecWebValue(r.webValue);
    const re = new RegExp(src, 'gu');
    let trafienia = 0;
    out = out.replace(re, (...args) => {
      trafienia++;
      const grupy = args[args.length - 1];
      const vars = {};
      if (grupy && typeof grupy === 'object') for (const [k, v] of Object.entries(grupy)) vars[k] = v;
      return renderFluent(r.value, vars);
    });
    if (trafienia > 0) uzyte.push(w.key);
  }
  return { text: out, uzyte };
}

/** Wpisy tabeli harnessu, których nie użyto w żadnym porównaniu (martwe = FAIL bramki). */
export function martweWpisy(harness, zbiorUzyte, tabela = ODSTEPSTWA) {
  return (tabela[harness] ?? []).filter((w) => !zbiorUzyte.has(w.key)).map((w) => w.key);
}
