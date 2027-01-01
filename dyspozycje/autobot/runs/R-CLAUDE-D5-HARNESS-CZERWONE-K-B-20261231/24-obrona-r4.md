# 24-obrona-r4 — R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231

STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 — harnessy K-series czerwone na liście wyjątków dom-harness wpięte w CI po EXIT 0 z jawną tabelą odstępstw, mutacje czerwieni, wskazanie plik:linia. Obrona zarzutów Evaluatora z 23-evaluator-r4 (baza 9aa3fc16257d814fb0026fa2a32337c1b3562515).
ZMIANY/COMMIT: Commit nowy na gałęzi claude-wip/d5-hkb (ponad 9aa3fc1625; SHA w polu `commit` i w `git log -1`). Pliki (allowlista tools/**):
- `src-tauri/frontend-v2/tools/dom-harness/mutate-k06a-wiring.mjs` — dopisane 2 mutacje kluczy ftl ścieżki harnessu K06A-wiring: `ftl-porzadek` (`locales/pl/ui-city2.ftl`, klucz `k06a-fundament-porzadek`) i `ftl-porzadek-szczegoly` (klucz `k06a-fundament-porzadek-szczegoly-ponizej`). Plik ftl przywracany bajt w bajt (`finally`).
- `src-tauri/frontend-v2/tools/dom-harness/run-k06a-wiring.mjs` — W4 wymaga etykiety `Porządek:` (z klucza k06a-fundament-porzadek, ui-city2.ftl:217), W4b wymaga pełnego tekstu `Porządek — szczegóły poniżej` (ui-city2.ftl:216). Wcześniej W4b sprawdzał tylko fragment „szczegóły poniżej”, a etykieta „Porządek:” nie była sprawdzana wcale.
- `src-tauri/frontend-v2/tools/dom-harness/run-k07a-units.mjs` — `resolveEmpireSnap` (ok. linia 148-158): dodane wejścia dla gałęzi, których harness nie wykonywał: `zywnoscWplywMiast` (k07a-fundament.ts:474-476), `bogactwoWplywyBrutto`/`bogactwoRate` (ts:489-491) i `nauka: undefined` dla `v % 4 === 2` (ts:612-619, gałąź else). Oczekiwania harnessu bez zmian; baseline EXIT 0 przed i po zmianie.
- `src-tauri/frontend-v2/tools/dom-harness/mutate-k07a-keys.mjs` — NOWY: mutacja każdego klucza `t('k07a-…')` z k07a-fundament.ts (77 kluczy) w `locales/pl/*.ftl` (dopisek ` ⁂`), z uruchomieniem `run-k07a-units.mjs --pin-dir` i przywróceniem pliku.
- Brak zmian w `src/`, `locales/`, `gra/`, `.github/`. Katalog runu: ten plik (24-obrona-r4.md). Pliki `19-evaluator-r3.md`, `20-obrona-r3.md`, `23-evaluator-r4.md` pozostają nieśledzone (nie dodawane do commita).

## ODPOWIEDZI NA ZARZUTY (23-evaluator-r4)

1. DO DECYZJI CZŁOWIEKA — Zarzut dotyczy wyłącznie kontraktu narzędzia: `tools/dom-harness/k-odstepstwa.mjs` dopasowuje tylko literały. Dowód: `sprawdzTabele` (k-odstepstwa.mjs, pętla `if (r.webValue !== w.pin)`) wymaga równości `webValue === pin`, a `applyOdstepstwa` robi `out.includes(w.pin)`. W rejestrze `tools/i18n-web-divergence.json` wpisy dla k07b (`k07b-p1-grozi-bunt-revoltgraceremai-tu`, webValue z `{ $revoltGraceRemai }`), k08d-handel (`k08d-handel-floor-*`, `k08d-handel-trasy-handlowe-z-budynkiem`), k08d-wealth (`k08d-wealth-*` z `{ $cap }`) i k08e (`k08e-karty-a-osobrazem-osob`: `webValue "≈ { $osobRazem } osób"`, json:360-372) są szablonami, więc tabela literalna ich nie obejmie. Wybór wymaga decyzji właściciela: (a) rozszerzyć kontrakt tabeli o dopasowanie szablonów Fluent i wariantów liczebnika do wyrenderowanego tekstu pinu (zmienia to zakres tego, co tabela może maskować — stąd decyzja właściciela); albo (b) zostawić cztery harnessy (k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin) czerwone poza CI z opisem w `dom-harness-ci-exceptions.json`. Nie wprowadzono żadnej z opcji w tej rundzie. Poz. 145 pozostaje otwarta do tej decyzji.

2. PRZYJMUJĘ — Mutacja `k06a-fundament-porzadek` przeżyła, bo harness nie sprawdzał etykiety. Poprawka: `run-k06a-wiring.mjs` W4 (linia 94-95) wymaga `badge.includes('Porządek:')`; W4b (linia ~99) wymaga `Porządek — szczegóły poniżej`. Mutacje: `mutate-k06a-wiring.mjs` — wszystkie klucze tekstu ścieżki harnessu (2 klucze ftl) plus 8 mutacji TS — wynik: mutacji 10, ZABITE 10, PRZEŻYŁO 0, NIE_ZMIERZONO 0 (EXIT 0; plik `mutate-k06a-wiring.mjs` przywraca `k06aWiring.ts` i `ui-city2.ftl` bajt w bajt). Wynik `ftl-porzadek`: ZABITA; `ftl-porzadek-szczegoly`: ZABITA. Harness po poprawce: `{"checks":9,"ok":9,"fail":0}`, EXIT 0.

3. PRZYJMUJĘ — Mutacje K07A były niepełne. Wykonano pełne mutacje:
   - klucze tekstu: `mutate-k07a-keys.mjs --pin-dir gra-pin-9b019a7d8` — kluczy 77, ZABITE 77, PRZEŻYŁO 0, NIE_ZMIERZONO 0 (EXIT 0). Przed dopisaniem wejść do scenariusza 4 klucze przeżywały (`k07a-fundament-cywilizacja-small-nadwyzka-mia`, `…-cywilizacja-small-netto-po`, `…-nauka-imperium-ten-grod`, `…-pkt-pieniadza-ture`): gałęzie nie były wykonywane przez harness — domknięte zmianą scenariusza (`run-k07a-units.mjs` ok. 148-158), nie zmianą oczekiwań.
   - mutacje TS: `mutate-k07a-units.mjs --pin-dir` — mutantów 67, ZABITE 65, PRZEŻYŁO 2, NIE_ZMIERZONO 0. Przeżyte: `eq-null-return` — równoważna z założenia (zwrot tej samej wartości `null`, zapisana w samym mutancie); `ad-format-mp` — funkcja `formatManpower` (`k07a-fundament.ts:208-210`) nie ma żadnego wywołania w porcie (jedyne użycia to `formatManpowerCompact(`, ts:569/571) ani w harnessie; mutacja nie ma skutku obserwowalnego — martwy kod, nazwany z przyczyną.
   - Wynik EXIT harnessu K07A po zmianie scenariusza: `run-k07a-units.mjs --pin-dir` EXIT 0 (baseline bez zmian w oczekiwaniach).

4. ODRZUCAM (blokada poz. 145) / częściowo PRZYJMUJĘ (fakt) — Fakt: 21 mutantów `mutate-k08c-literals.mjs --batch owned` przeżywa (ZABITE 19, PRZEŻYŁO 21, NIE_ZMIERZONO 0; szczegóły per linia w `22-operator-r4.md`, sekcja „Mutacje owned”). Nie jest to blokada tej poprawki: kryterium r3 z dispatchu brzmi dosłownie „Niedomknięte mutacje k08c-literals: domknąć albo nazwać każdy przeżywający mutant z powodem”, a 18 z 21 ma przyczynę ustaloną (nieosiągnięte gałęzie, równoważność, luka pomiaru classList w `k08b-owned.ts:34`). Zastrzeżenie: przyczyny dla `k08b-purchase.ts`/`k08b-owned.ts` :67, :73, :79 (ikony wskaźników w `appendTabIndicators`) NIE są ustalone (operator: „przyczyna nieustalona”); tego nie weryfikowałem w tej rundzie. Harness `run-k08c-owned-purchase-pin` pozostaje poza CI z wpisem w `dom-harness-ci-exceptions.json`. Nie domykano scenariuszami (poza zakresem tej rundy).

5. ODRZUCAM — Nie ma defektu portu. Dowód: `tools/i18n-web-divergence.json:360-372` (klucz `k08e-karty-a-osobrazem-osob`, kind plural, selector `osobRazemNum`): `value` = `≈ { $osobRazem } { $osobRazemNum -> [one] osoba [few] osoby [many] osób *[other] osób }`, `webValue` = `≈ { $osobRazem } osób`, `reason`: „web pokazuje jedną formę niezależnie od liczby”. Port: `src/ui/cityPanel/k08e-karty-a.ts:168` przekazuje `osobRazemNum: pluralCountSelector(osobRazem, …)`, a `src/ui/pluralCountSelector.ts:17-18` zwraca liczbę, gdy `shown === String(n)`. Dla 24 kategoria pl to `few` (CLDR: 2–4 bez 12–14 w reszcie 10 i 100 → „osoby”), więc port daje „osoby” zgodnie z zarejestrowanym odstępstwem (odmiana liczebnika). Różnicę „osób” zapisaną w pinie wyjaśnia wpis rejestru; czerwień `run-k08e-pin` wynika z braku dopasowania szablonu w tabeli (pkt 1), nie z portu. Plik `k08e-magazyn.ts:124, 387` ma ten sam mechanizm.

## TESTY (wykonane w tej rundzie, worktree wt-hkb, pin 9b019a7d8 z `git archive gra/src gra/data` → scratchpad/hkb/pin-9b)
- `node --test tools/*.test.mjs`: tests 220, pass 215, fail 0, skipped 5 (EXIT 0).
- `npm run check`: EXIT 0 (wszystkie podkroki zielone; w logu m.in. verify-port-completeness: wyjątków=1, niezgodnych=0).
- `git diff --check`: EXIT 0.
- `run-k06a-wiring.mjs`: 9/9 OK, EXIT 0 (po zmianie W4/W4b).
- `run-k07a-units.mjs --pin-dir …`: EXIT 0 (przed i po zmianie scenariusza).
- `mutate-k06a-wiring.mjs`: 10/10 ZABITE, EXIT 0.
- `mutate-k07a-keys.mjs`: 77/77 ZABITE, EXIT 0.
- `mutate-k07a-units.mjs`: 65/67 ZABITE, 2 nazwane (eq-null-return, ad-format-mp), NIE_ZMIERZONO 0; EXIT 1 przez te 2 przeżyte (zgodnie z definicją skryptu).
- Nie uruchamiano: cargo, Tauri, `npm run build/dev` w `gra/`, actionlint (workflow nie zmieniany w tej rundzie). Brak `.target` do usunięcia (cargo nieużywany).
- Mutacje były przywracane bajt w bajt; `git status` po bramkach: tylko pliki tools/** tego commita.

## BLOKADY
- Poz. 145 NIEDOMKNIĘTA: 4 harnessy (k07b-units, k08d-handel-pin, k08d-wealth-pin, k08e-pin) nadal EXIT 1 poza CI. Blokuje decyzja właściciela z pkt 1 (kontrakt tabeli dla szablonów Fluent / liczebników).
- Owned (k08c-owned-purchase-pin): 21 przeżyłych mutantów; przyczyny ustalone dla 18, nieustalone dla 3 (:67, :73, :79). Harness poza CI.

## RUNDY
4/10 (ta odpowiedź = runda 4; pozostało 6). Limit nieosiągnięty.

## NASTĘPNY KROK
Decyzja właściciela z pkt 1 (opcja a: rozszerzyć `k-odstepstwa.mjs` o szablony Fluent i liczebniki; opcja b: zostawić 4 harnessy czerwone z opisem). Po decyzji: wpisy szablonowe z weryfikacją `webValue`, wpięcie w CI po EXIT 0 i usunięcie z `dom-harness-ci-exceptions.json`. Opcjonalnie: ustalić przyczynę dla k08b-purchase/owned :67, :73, :79. Orkiestrator integruje; READY_FOR_DEPLOY nie wystawiony.

DEPLOY/PUSH: NIE WYKONANO
