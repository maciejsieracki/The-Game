STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1
GOAL: obrona Operatora rundy 3/5 po Evaluatorze 9c84574bd (kandydat e0280f7bf, baza 8937f994e). Odpowiedź na zarzuty 1–4 Evaluatora. Kod gry NIE zmieniany w tej rundzie: zarzuty dotyczą zakresu pomiarów i ryzyka regresji, a nie błędu w kodzie kandydata.
ZMIANY/COMMIT: tylko ten plik (30-obrona-claude.md). Brak zmian w gra/src, gra/data, gra/tools. Kandydat e0280f7bf przyjęty bez modyfikacji kodu gry (diff względem 8937f994e w gra/src: clusters.ts, gen-helpers.ts, +30/-5).
TESTY: w tej rundzie nie uruchamiano nowych pomiarów E2E ani bramek (brak zmian kodu gry). Wyniki podane niżej pochodzą z raportów 10-operator-claude.md i 20-evaluator-claude.md oraz z przeglądu diffu:
  - gen-helpers.ts: sortByKeyWithRandomTiebreak (jeden rand() na element, z góry, w kolejności tablicy) użyte w tryPlaceMainRiverFromCoast (~10066) i bootstrapMainRiversFromCoast (~11465); dawne sortowania z rand() w komparatorze usunięte.
  - clusters.ts: pickCenterInMassSpread — klucz remisu losowany z góry do Map (tylko gdy rand podany, jak wcześniej); pickCapitalHexInRegion — usunięty jitter rand()*0.01 wołany per wywołanie komparatora.
  - 10-operator-claude.md linia 76: runner seed-world-probe.cjs w r2 i r3a–r3j podawał worldDensityLabels, które doStartGame ignoruje (czyta params.worldDensity); pomiary "maksimum" z r2 szły więc przy rivers=medium.

ODPOWIEDZI NA ZARZUTY:
1. (nota: zmiana liczby/kolejności poborów rand zmienia świat dla każdego ziarna; map-gen-regression-test i testy z golden-wartościami seedów nie uruchomione, >30 min) — PRZYJMUJĘ. Dowód: diff clusters.ts i gen-helpers.ts usuwa rand() z komparatorów i jitter, więc strumień losowy po tych miejscach przesuwa się dla każdego ziarna. Nie naprawiam tego w kodzie: czy nowy deterministyczny świat jest akceptowalny dla istniejących kalibracji i golden-testów, należy do orkiestratora/właściciela (SKUTEK DLA GRY w 10-operator-claude.md). Ryzyko regresji kalibracji pozostaje NIE_ZMIERZONO. Wymagany przed integracją: map-gen-regression-test po sekcjach (MAPREG-SPLIT) albo świadoma akceptacja zmiany świata.

2. (nota: czerwony dowód E2E na MAKSIMUM gęstości nie istnieje; baza na maksimum 10/10 jednakowy świat; dowodem mechanizmu jest mikro-test Chromium) — PRZYJMUJĘ. Dowód: 10-operator-claude.md linia 76 — baza na maksimum (build /tmp/seed1nd-base) dała 10/10 świat 8e5c81b7; rozjazd A/B z bazy zmierzono tylko przy medium (B około 30%). Korekta etykiety: wynik r2 "maksimum" (A×10, B×2) był w rzeczywistości przy rivers=medium, bo runner nie przekazywał gęstości. Czerwony dowód E2E istnieje więc na medium (baza: 4/12 B u Evaluatora, 2/12 w r2), zielony na medium (14/14 i 11/11 świat 9a5aa528) i na maksimum (8/8 świat 7c56542e, zgodne z Evaluatorem). Brak czerwonego dowodu na maksimum: NIE_ZMIERZONO.

3. (nota: zakres E2E tylko seed 1, kontynenty standard, rzymianie; pangea, wyspy, inne ziarna i rozmiary nie mierzone) — PRZYJMUJĘ. Zakres ograniczony kosztem (ok. 80–90 s na przebieg E2E; ok. 9,5 min na przebieg bazy przy pełnym runnerze). Naprawa jest generyczna (usuwa niespójny komparator), ale dla innych ziaren i rozmiarów map pozostaje NIE_ZMIERZONO.

4. (nota proceduralna: katalogi /tmp Evaluatora usunięte z zewnątrz ok. 04:58 UTC) — PRZYJMUJĘ. Ta runda niczego nie buduje w /tmp ani w repo; wyniki pochodzą z wcześniejszych rund (raporty, evidence-r3). Dla orkiestratora: sprzątanie /tmp nie powinno kasować katalogów innych sesji; zalecane sprzątanie tylko własnych katalogów tematu.

Zarzutów blokujących brak. Wszystkie 4 zarzuty przyjęte jako noty; żadna nie wymagała zmiany kodu w tej rundzie.

BLOKADY: brak blokad obrony. Otwarte (NIE_ZMIERZONO, do decyzji orkiestratora przy integracji): (a) regresja kalibracji po zmianie świata dla każdego ziarna (zarzut 1); (b) brak czerwonego dowodu na maksimum (zarzut 2); (c) inne ziarna i rozmiary map (zarzut 3).
RUNDY: 3/5 (obrona po Evaluatorze rundy 3; poprzednie: r1 BLOCK, r2 BLOCK).
NASTĘPNY KROK: Final Control (Sonnet) na kandydacie e0280f7bf i tym raporcie. Przed integracją decyzja orkiestratora: czy akceptujemy nowy świat dla wszystkich ziaren (wymaga map-gen-regression-test po sekcjach, MAPREG-SPLIT).
DEPLOY/PUSH: NIE WYKONANO
