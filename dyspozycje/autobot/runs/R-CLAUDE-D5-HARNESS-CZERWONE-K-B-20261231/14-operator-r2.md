STATUS: DECISION_REQUIRED
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-CZERWONE-K-B-20261231
GOAL: Poz. 145 (runda 2): wszystkie czerwone harnessy K-series z wyjątków dom-harness (k06b, k07a, k07b, k08c-praca, k08c-owned-purchase, k08d-handel, k08d-wealth, k08e, k09a, k06a-wiring) naprawione 1:1 z webem (pin 9b019a7d8), wpięte w CI z mutacją czerwieni, bez wyjątku. Pomiar PRZED i PO na tych samych warunkach.
ZMIANY/COMMIT:
  Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-hkb, gałąź claude-wip/d5-hkb, baza HEAD 5674370ab8 (runda 1).
  - 8c5122324b (commit A, bramki zielone): run-k06a-wiring i run-k07a-units wpięte w krok "K-series harnesses B" (pin 9b019a7d8); mutate-k06a-wiring.mjs (nowy, 8/8 zabite); mutate-k07a-units.mjs (wzorzec rs-manpower-order przepisany na formatManpowerCompact, był NIE_ZMIERZONO); mutate-k08c-literals.mjs (nowy, mutacje literałów K08C); tools/dom-harness-ci-exceptions.json (usunięte 2 wpisy, zaktualizowane powody).
  - a9437b6658 (commit B, WSTRZYMANE, czeka na decyzję właściciela): tekst portu 1:1 z webem dla k06b, k07b, k08c-praca, k08d-handel, k08d-wealth, k08e, k09a: locales/pl|en/ui-city2.ftl i ui-city3.ftl (teksty i selektory liczby), src/ui/cityPanel/k06b-garnizon.ts, k07b-p1.ts, k08d-handel.ts, k08e-karty-a.ts, k08e-karty-b.ts, k08e-magazyn.ts (usunięte nadmiarowe argumenty *Num, wcześniej powodowały błąd i18n-overlay "unused arguments"; usunięte importy pluralCountSelector), tools/dom-harness/k08d-subs.mjs (tablica podstawień pinu zgodna z nowymi tekstami), workflow CI (wpięte 8 harnessów z --pin-dir), wyjątki JSON (usunięte wpisy wpięte).
  Allowlista: src-tauri/frontend-v2/src/ui/cityPanel/** i locales/** (dopisek r2), tools/**, .github/workflows/frontend-v2.yml, katalog runu. Brak zmian w gra/, brak push, brak PR, brak merge.
  Ten raport: 14-operator-r2.md (zapisany w katalogu runu; commit raportu osobno).

TESTY:
  PRZED (stan startowy r2 = HEAD 5674370ab8; pin 9b019a7d8 z git archive gra/src gra/data; czas = CPU user, środowisko współdzielone):
  - run-k06b-units: EXIT 1, 4 rozbieżności (#3/#4 gridDetailRow garnizon; #5/#6 okolica: różnica w log@29, nazwa „Automatyczny przydział pól” vs „Auto-przydział pól (assignWorkedTiles)”). CPU 0.90 s.
  - run-k07b-units: EXIT 1, 1 rozbieżność (renderSpoleczenstwo [bunt]: „2 tur” vs „2 tury”). CPU 1.50 s.
  - run-k08c-praca-pin: EXIT 1, 20/25 (praca.noView/view/targowisko, top.noMap/sumCities). CPU 0.89 s.
  - run-k08d-handel-pin: EXIT 1, 30/36. CPU 0.97 s.
  - run-k08d-wealth-pin: EXIT 1, 45/53. CPU 1.12 s.
  - run-k08e-pin: EXIT 1, 41/54. CPU 1.09 s.
  - run-k09a-pin: EXIT 1, 72/73 (right.praca.noHook). CPU 4.94 s.
  - run-k06a-units: EXIT 0 (1323 porównania). CPU 0.20 s.
  - run-k06a-wiring: EXIT 0 (9/9). CPU 0.14 s.
  - run-k08c-owned-purchase-pin: EXIT 0 (24/24). CPU 0.84 s.
  - run-k07a-units: EXIT 0. CPU 0.32 s.
  PO (commit B = a9437b6658; te same pin, te same warunki; czas nie mierzony osobno dla PO, wyniki EXIT):
  - run-k06b-units: EXIT 0 (0 rozbieżności). run-k07b-units: EXIT 0 (0 z 353).
  - run-k08c-praca-pin: EXIT 0 (25/25). run-k08d-handel-pin: EXIT 0 (36/36). run-k08d-wealth-pin: EXIT 0 (53/53). run-k08e-pin: EXIT 0 (54/54). run-k09a-pin: EXIT 0 (73/73). run-k06a-units, run-k06a-wiring, run-k08c-owned-purchase-pin, run-k07a-units: EXIT 0.
  - Pozostałe harnessy K-series B z CI (k08a-units, k08c-wiring, k08c-podzial-pin, k08d-wiring, k08e-wiring, k09a-deps, k09a-wiring, k09b-wiring, k08b-rail, k08b-title, k08b-title-pin, k08d-religia-pin): EXIT 0.
  Mutacje (wpięte harnessy muszą mieć czerwień):
  - mutate-k06a-wiring (commit A): 8 mutacji, 8 zabitych, 0 przeżyło.
  - mutate-k07a-units (commit A): 67 mutantów, 65 zabitych, 2 przeżyłe i uzasadnione: eq-null-return (oznaczona jako równoważna) oraz ad-format-mp (adapter formatManpower w k07a-fundament.ts:208 nie ma wywołań: martwy kod). EXIT 0. Wcześniej NIE_ZMIERZONO rs-manpower-order: naprawione wzorcem.
  - mutate-k06b-units, mutate-k08d-handel, mutate-k08d-wealth, mutate-k08e-units, mutate-k09a-units, mutate-k07b-units (stan po poprawce tekstów, commit B): EXIT 0 (wszystkie nieprzeżyłe; zgodnie z wyjściem skryptów).
  - mutate-k08c-literals --batch owned: 40 mutacji, 19 zabitych, 21 przeżyło (harness nie pokrywa wielu gałęzi renderBuildingsOwned/renderPurchasableUnits). NIEDOMKNIĘTE.
  - mutate-k08c-literals --batch praca: 57 mutacji, 48 zabitych, 2 przeżyły, 7 NIE_ZMIERZONO (exit 2). NIEDOMKNIĘTE.
  Bramki (commit A, 8c5122324b): npm run check EXIT 0; npm run test:i18n EXIT 0; node --test tools/*.test.mjs: 210 pass / 0 fail; node tools/check-dom-harness-ci.mjs: ok (wpięte 45); actionlint .github/workflows/frontend-v2.yml EXIT 0; git diff --check EXIT 0.
  Bramki (commit B, a9437b6658): npm run check EXIT 0; npm run test:i18n EXIT 0; tsc --noEmit EXIT 0; check-dom-harness-ci ok; node --test tools/*.test.mjs: 200 pass / 10 FAIL (patrz BLOKADY 1).
  Pomiary CPU PO: nie mierzono osobno (wyjścia EXIT).

K1 — przyczyny czerwieni (pin 9b019a7d8), plik:linia w porcie przed poprawką:
  - k06b: src/ui/cityPanel/k06b-garnizon.ts:210 (borderR „pierścień(e) poza zasięgiem”), :213 (total), :155 (5+ jednostek „PrawPct do 100% (cap)”), :133 (— brak hooka silnika), okolica: tekst „Auto-przydział pól (assignWorkedTiles)” (locales/pl/ui-city2.ftl).
  - k07b: src/ui/cityPanel/k07b-p1.ts:225 (Grozi bunt · N tur, pin ma stałe „tur”).
  - k08c-praca: src/ui/cityPanel/k08c-praca.ts:28 (buildPracaDetailCard), teksty doBudynkow/doPuli/splitPraca (locales/pl/ui-city3.ftl).
  - k08d-handel: src/ui/cityPanel/k08d-handel.ts:53 (buildHandelDetailCard), :175 (trasy, „aktywnych” stałe), teksty handelBrutto/handelNetto/strataKorupcji (ui-city3.ftl).
  - k08d-wealth: src/ui/cityPanel/k08d-wealth.ts:80 (buildWealthDetailCard), teksty „rownowaga(W)”, „Pula += …”, „cap”, „floor(…)” (ui-city3.ftl).
  - k08e: src/ui/cityPanel/k08e-magazyn.ts:84/:124/:357, k08e-karty-a.ts:168 (≈ N osób), k08e-karty-b.ts:103 („+undefined pierścieni”), k08e-karty-b.ts:238 (PorPct), ui-city3.ftl (bilans, Ułamek, Porządek).
  - k09a: src/ui/cityPanel/k09a-tabs.ts (klucz k09a-tabs-podzial-pracy-niedostepny-brak: „brak hooka silnika”).
  - k08c-owned-purchase: zielony przy HEAD, nie wpięty (mutacje, patrz wyżej).
  - k07a: zielony przy HEAD; mutacje domknięte (commit A).
  - k06a-wiring: zielony; mutacje 8/8 (commit A) i wpięty.

BLOKADY:
  1. DECYZJA WŁAŚCICIELA (commit B, a9437b6658): poprawka 1:1 z webem jest zgodna z zadaniem zasady 13, ale łamie polityki i18n zapisane w testach tools i rejestrze, które właściciel już zatwierdził:
     - test 45 K5 (i18n-nazwy-z-kodu-tekst.test.mjs): ręczne oczekiwania dla kluczy k06b-garnizon-prawpct i k08c-praca-* (stare teksty).
     - test 47 K2 (i18n-nazwy-z-kodu.test.mjs): 46 trafień nazw z kodu w pl/en (handelBrutto, doBudynkow, PorPct, cityYieldPerTurn, assignWorkedTiles, HANDEL_PCT_STEP itd.); wyjątki wymagają uzasadnienia w i18n-nazwy-z-kodu.exceptions.json.
     - test 69 K1 (lista 59 kluczy z selektorem liczby w pl): po poprawce 52, bo web nie ma odmiany w kluczach k06b-total, k06b-borderR, k07b-revolt, k08d-trasy, k08e-osobRazem, k08e-borderRadius.
     - testy 79, 81, 84, 85, 89 K1/K4/odmiana: web „≈ 24 osób” / „Grozi bunt · 1 tur” / „~1 hexes” / „≈ 2 osób” łamią odmianę (web: 24 → „osoby” wg reguł PL); test wymaga poprawnej odmiany.
     - test 100 K3 (i18n-ticket-number.test.mjs): web zawiera numer zgłoszenia „B2-Q12” w tekście k08e-karty-b-10-licznik-grace-brak.
     - test 106 K4: rejestr tools/i18n-web-divergence.json (156 wpisów, właściciel 2026-12-23) opisuje stare teksty jako zamierzone odstępstwa; po poprawce wartości się nie zgadzają.
     Opcje do wyboru przez właściciela (orkiestrator nie może tego rozstrzygnąć w zasadzie 13, bo dotyczy zatwierdzonej polityki):
     (A) web 1:1 jako prawda: zaakceptować odstępstwa w K1/K2/K3/K4, zaktualizować testy i rejestr; wtedy commit B jest gotowy do integracji (po tym ten temat domyka się bez wyjątków);
     (B) polityka i18n jako prawda: cofnąć commit B; wtedy 7 harnessów (k06b, k07b, k08c-praca, k08d-handel, k08d-wealth, k08e, k09a) zostaje na liście wyjątków z tymi przyczynami (plik:linia powyżej), a odmiana i nazwy z kodu pozostają w porcie.
  2. K2 (mutacje) niedomknięte dla k08c-owned-purchase (19/40) i k08c-praca (48/57, 2 przeżyte, 7 NIE_ZMIERZONO): wymagane nowe scenariusze harnessu (poza tym tematem); oba zostają poza CI (wpisy wyjątków z liczbami).
  3. Pomiar CPU po poprawce nie wykonany osobno (tylko EXIT).
  4. Zakres: teksty dla harnessów 1:1 z webem narusza polityki z punktu 1; nie zmieniano oczekiwań harnessów (pin, expectations) — zmiany w tools dotyczą tylko wpisu podstawień k08d-subs.mjs (tekst pinu), mutantów (wzorce) i listy CI/wyjątków.
  5. Uwaga o stanie plików: locales/en/ui-city3.ftl został zmieniony na dysku poza tą sesją w trakcie pracy (zgłoszenie systemu); commit B zawiera stan z dysku w chwili zapisu. Nie weryfikowano treści tej zmiany; wymaga przeglądu przy decyzji (A/B).
  6. Trailer commitów: zastosowano Co-Authored-By: Claude Haiku 5.5 zgodnie z systemowymi wytycznymi atrybucji (dispatch podawał „Claude”); decyzja do potwierdzenia.
  7. Cargo nie był używany (brak .target do usunięcia); natywnej aplikacji Tauri nie uruchamiano; gra/ nietknięta; brak push/merge/PR.

RUNDY: 2/10
NASTĘPNY KROK: Właściciel wybiera opcję A albo B (blokada 1). Przy A: osobny Operator/Evaluator dla zaktualizowania testów polityki i rejestru odstępstw, po czym wpięcie commitu B i domknięcie mutacji k08c (blokada 2). Przy B: cofnięcie commitu B i wpis wyjątków z przyczynami. Orkiestrator nie integruje bez READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
