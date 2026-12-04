STATUS: PASS-WITH-NOTES (źródło ZNALEZIONE i POTWIERDZONE pomiarem; naprawa błędu gry w gra/src; E2E i bramki niżej; część punktów NIE_ZMIERZONO opisana w BLOKADY)
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1
GOAL: ustalić źródło rozjazdu świata przy ziarnie 1 tuż po założeniu stolicy (klasy A/B), rozstrzygnąć błąd gry / artefakt, przy błędzie naprawić minimalnie z testem żywym czerwony→zielony.
RUNDY: 3/5 (Operator SONNET; baza/kandydat 8937f994ee0a15f58eefa29210ae706a1247da6a)
ZMIANY/COMMIT: patrz sekcja „COMMITY”. Kod gry: tylko gra/src/map/gen-helpers.ts i gra/src/map/clusters.ts (4 miejsca, zob. FIX). Narzędzia: gra/tools/seed-world-*.cjs. Dane: runs/…/evidence-r3/.

== 1. WERDYKT (w jednym akapicie) ==
BŁĄD GRY, nie artefakt harnessu i nie przydział cywilizacji. Przyczyną rozjazdu „ten sam seed → inny świat” jest sortowanie tablic KOMPARATOREM, KTÓRY WOŁA rand() (`arr.sort((a, b) => a.d - b.d || rand() * 2 - 1)` i dwa pokrewne miejsca). Taki komparator jest niespójny, więc wynik sortowania ORAZ liczba pobranych z rand() liczb zależą od implementacji silnika JS. W Chromium 153 (HeadlessChrome/153.0.0.0) zależą też od TIERU JIT: ta sama tablica wejściowa + ten sam strumień rand dają raz 16, raz 17 wywołań komparatora i inną kolejność wyniku (zmierzone mikro-testem w stronie i w Workerze: 23 497 i 29 627 niezgodności na 300 000 powtórzeń; w node 22 — 0 na 300 000). Przesunięty strumień rand zmienia dalej trasy rzek, złoża, pozycje i typy cywilizacji AI. Dotyka gracza: ten sam seed w Chrome daje inną mapę zależnie od momentu rozgrzania JIT (powtarzalność seedu, mapy, zapisy bez mapSnapshot). Naprawione (zob. FIX), E2E: 0 światów B (zob. tabela).

== 2. PRZEGLĄD STATYCZNY (pkt 1 zadania): ścieżka przydziału cywilizacji AI ==
Przejrzane: gra/src/game/cluster-start.ts (buildClusterStartPlan), gra/src/map/cluster-spawn.ts (buildClusterSpawnPlan), gra/src/map/clusters.ts (computeClusters, assignTypesToClusterCenters, shuffleInPlace, reorderRosterByPreference), gra/src/game/civ-roster.ts (assignAiCivTypes, pickActiveCivPool, makeRng), gra/src/main.ts (applyClusterStartPlan ~11816, fillAiOwnerCivMap ~10454, spawnPendingSameTypeRivals ~12020, rywale ~12092–12107).
Wynik: ŻADNEGO źródła niedeterminizmu w samym przydziale cywilizacji. `Math.random`/`Date.now`/`performance.now`: 0 trafień w cluster-start.ts, cluster-spawn.ts, civ-roster.ts, clusters.ts (jedyne `Date.now` w mapie: generator.ts:869 tylko dla seed=0; main.ts:2176 i 51497 `Math.random` tylko gdy brak seedu). Cały RNG = mulberry32(seed ^ stała) (clusters.ts:2023, 3501; cluster-spawn.ts:284, 305, 505) albo makeRng(seed) (civ-roster.ts). Kolejność Map/Set = kolejność wstawiania; sortowania mają stabilne klucze. Przydział civ jest funkcją deterministyczną (mapa, seed, strumień rand) — węzłem nie jest przydział, tylko WEJŚCIE (mapa i strumień rand).
Dowód w node: tools/seed-world-node.cjs (generujSwiat + buildClusterStartPlan, Standardowy/kontynenty, 168x120, seed 1): 3 mapy z rzędu → ten sam mapMd5 dfdcce3a…, plan na tej samej mapie 12× → ten sam planMd5 309cde2a… (node v22.23.5). Czyli w node rozjazdu nie ma; występuje tylko w Chromium (zob. mikro-test).

== 3. POMIAR W PRZEGLĄDARCE (żywa gra, Chromium 153, ?civTest=1, rzymianie, ziarno 1, T0 po założeniu stolicy) ==
Narzędzie: gra/tools/seed-world-probe.cjs (warm = jedna przeglądarka, nowy kontekst na przebieg; hak __seedDiag w main.ts dodany tylko na czas diagnozy — COMMITY 1–5, usunięty w commicie FIX).
Wejścia generacji identyczne w A i B (zdarzenie beforeMapGen: seed 1, standardowy, kontynenty, difficulty hard, civTypesCount 14, cityStatesCount 2, rivers medium, riverGen main+medium; brak komunikatu o fallbacku workera).
RÓŻNICA PIERWSZA (mapa, nie cywilizacje): hash heksów mapy PO generacji różni się: klasa A mapHash 3086696244, 224 ścieżki rzek; klasa B mapHash 1422854319, 226 ścieżek; 975 heksów różni się terenem/złożem, 5287 heksów polem rzeki. Dopiero z innej mapy i innego strumienia rand wynikają inne cywilizacje/pozycje AI (to jest „klasa B” z rund 1–2). Pozycje klastrów wyliczone z mapy: te same centra, inne typy.
Klasy świata (md5 miast/jednostek po założeniu stolicy): A = 2b1ba1c8, B = 2cf4e4f9. Tabela przebiegów w evidence-r3/class-table.json (wszystkie buildy diagnostyczne, ten sam kod generatora; poziom: rivers medium, bo runner nie podawał worldDensity — zob. BLOKADY).
| konfiguracja (worker, warm) | n | A | B | inne |
|---|---|---|---|---|
| r3a–r3c (diag mapy) | 20 | 14 | 6 | 0 |
| r3e/f/g (hak faz/rzek) | 9 | 6 | 3 | 0 |
| r3h/r3i (hak mouths, 3 pod obciążeniem CPU load 9) | 13 | 13 | 0 | 0 |
| FORCE_MAIN (Worker zablokowany, generacja na wątku głównym) | 6 | 0 | 6 | 0 |
| `--js-flags=--no-opt` (bez TurboFan) | 2 | 0 | 0 | 2 (klasa C = 96d255f8) |
| `--js-flags=--always-turbofan` | 1 | 1 | 0 | 0 |
Wnioski z tabeli: (a) hipoteza „tylko pierwszy przebieg po zimnym starcie” — odrzucona w r1/r2/r3; (b) obciążenie CPU nie wywołuje B (0/3 pod load 9); (c) trzy różne wyniki dla tego samego seeda zależnie od trybu JIT (zwykły/B, zwykły-A, no-opt-C) = zależność od tieru JIT, nie od czasu ani losowości; (d) wątek główny (rozgrzany JIT) daje konsekwentnie B.

== 4. LOKALIZACJA: PLIK:LINIA (pkt 2 zadania — log kolejności A vs B) ==
Hak gra/src/map/generator.ts (granice faz) + gen-helpers.ts (generateRivers: po każdej masie lądu; generatePhase1MainRivers: po każdej komórce siatki) w Workerze, logujący hash pola rzek/ścieżek i licznik pobrań rand(). Pierwszy różniący się krok (A vs B, ten sam build, r3g run2 vs run1; plik evidence-r3/phase-r3g-run*-*.json.gz):
- fazy terrain, landSea, relief, coast, wejście w riversMain: IDENTYCZNE (hashe terenu/nakładek/rzek równe).
- generateRivers, etap 1, masa 0 (n=2046): komórki 0–19 z 104 IDENTYCZNE (ścieżki i licznik rand), komórka 20/104: liczba ścieżek ta sama (10), ale hash ścieżek różny i licznik rand 4620 (B) vs 4590 (A) — +30 pobrań. Czyli różnica powstaje w obrębie jednego wywołania tryPlaceMainRiverFromCoast.
- Zawężenie (r3h, hak wokół sortowania ujść): TA SAMA 8-elementowa tablica ujść (równy hash przed sortem, równy licznik rand 4415) po `mouths.sort(…)` daje: przebieg A +9 pobrań, przebieg `--no-opt` +6 pobrań, kolejny przebieg A +9; hash po sorcie inny. Sortowanie tego samego wejścia z tym samym strumieniem daje różne wyniki → komparator niespójny + silnik zależny od tieru.
PLIK:LINIA (baza 8937f994e):
  1. gra/src/map/gen-helpers.ts:10066 `mouths.sort((a, b) => a.d - b.d || ctx.rand() * 2 - 1);` (tryPlaceMainRiverFromCoast — wywoływane dla każdej komórki siatki rzek, każdej masy lądu) — GŁÓWNE ŹRÓDŁO zmierzone.
  2. gra/src/map/gen-helpers.ts:11465 `mouths.sort((a, b) => a.d - b.d || gridCtx.rand() * 2 - 1);` (bootstrapMainRiversFromCoast — Pangea).
  3. gra/src/map/clusters.ts:1018 `return (rand ? rand() * 2 - 1 : 0) || a.h.q - b.h.q;` w comparatorze candidates.sort (wybór środka klastra/stolicy) — ten sam wzorzec, wpływa na centra klastrów.
  4. gra/src/map/clusters.ts:2351 `const jitter = rand() * 0.01; return (da + jitter) - (db + jitter) || …` — jitter jednakowy dla obu stron (nie zmienia kolejności), ale zużywa rand() PER WYWOŁANIE komparatora, a liczba wywołań zależy od silnika → przesuwa strumień rand.
Skan wszystkich `.sort(`/`.toSorted(` w gra/src z wywołaniem rand/rng/random wprost w ciele komparatora (skrypt pomocniczy w katalogu roboczym, nie commitowany): tylko te 4 miejsca (po naprawie 1–3 skan pokazywał jeszcze miejsce 4, po jego naprawie 0). Komparatory wołające rand POŚREDNIO (przez funkcję) nie były skanowane — NIE_ZMIERZONO.

== 5. DOWÓD MIKRO-TESTEM W CHROMIUM (czerwony → zielony) ==
gra/tools/seed-world-sort-browser.cjs (Chromium 153; strona i dedykowany Worker; 300 000 powtórzeń; 8 obiektów {q,r,d}; ten sam seed rand):
- STARY wzorzec (komparator woła rand): strona 23 497 niezgodności, Worker 29 627 (pierwsze wywołanie: 16 wywołań komparatora i kolejność 16,10,14,12,13,11,15,17; część późniejszych: 17 wywołań i kolejność 10,16,14,12,13,11,15,17). CZERWONE.
- POPRAWIONY wzorzec (jeden klucz losowy na element z góry + spójny komparator z indeksem jako ostatnim kluczem): 0 niezgodności w stronie i w Workerze. ZIELONE.
- node 22 (gra/tools/seed-world-sort-test.cjs): stary wzorzec 0/300 000 oraz 0/100 000 z --no-opt (czyli w node błędu nie widać — dlatego testy node nie wykrywały rozjazdu).
Dane: evidence-r3/sort-microtest-chromium153.json.

== 6. FIX (minimalny) ==
gra/src/map/gen-helpers.ts: nowa eksportowana `sortByKeyWithRandomTiebreak(arr, primary, rand)` — jeden rand() na element pobierany z góry w kolejności tablicy (stała liczba pobrań), komparator spójny i całkowity (`a.p - b.p || a.t - b.t || a.i - b.i`); użyta w 2 miejscach (10066, 11465).
gra/src/map/clusters.ts: (3) klucz remisu pobierany z góry do Map zamiast rand() w komparatorze; (4) usunięty jitter (nie wpływał na kolejność, tylko zużywał strumień).
Diff względem bazy: 2 pliki, +30/−5 linii. Brak zmian w gra/data.
SKUTEK DLA GRY (do świadomej decyzji orkiestratora/właściciela): mapa dla danego ziarna ZMIENIA SIĘ względem dotychczasowych buildów (nowy świat „D” zamiast A/B) — liczba pobrań rand w tych miejscach jest teraz stała, więc dalszy strumień (rzeki, złoża, klastry) jest inny. Zapisy z mapSnapshot nie są dotknięte (mapa z zapisu); zapisy bez mapSnapshot regenerują mapę z seeda — już dziś (przed naprawą) dawały A albo B zależnie od JIT, po naprawie dają stabilnie D. Nie wymaga zmian w gra/data.

== 7. WERYFIKACJA PO NAPRAWIE ==
E2E (build gra/src po naprawie, worker, warm, rzymianie ziarno 1 T0, jedna przeglądarka, nowy kontekst na przebieg):
| konfiguracja (build PO naprawie) | n | klasy świata (md5) | światy B/inne |
|---|---|---|---|
| medium (domyślna gęstość), JIT domyślny | 14 | 9a5aa528 ×14 | 0 |
| medium, `--js-flags=--no-opt` | 3 | 9a5aa528 ×3 (identyczny jak JIT domyślny) | 0 |
| MAKSIMUM gęstości (rivers/resources/desert/forest/relief = high, DENSITY=max), JIT domyślny | 6 | 7c56542e ×6 | 0 |
| MAKSIMUM gęstości, `--no-opt` | 2 | 7c56542e ×2 | 0 |
Przed naprawą (to samo medium, build bazy/diagnostyczny): klasy A (2b1ba1c8) / B (2cf4e4f9) / C=no-opt (96d255f8) — trzy różne wyniki dla seeda 1 zależnie od JIT; po naprawie WYNIK NIE ZALEŻY od JIT (`--no-opt` = domyślny). Kryterium „≥12 przebiegów: 0 światów B” SPEŁNIONE na medium (14/14). Dane: evidence-r3/class-table.json (sekcje r3fix-*, r3base-*).
Bramki (z katalogu gra/, po naprawie): tsc --noEmit 0 błędów; logic-test 213/213; tech-tree-test 20/20; research-test 33/33; unit-replace-test 21/21; combat-test 6/6; unit-power-test 6/0.
Mutacja: wzorzec STARY w mikro-teście Chromium daje niezgodności (zob. pkt 5); build bazy 8937f994e w r2: warm A×10 B×2, cold A×3 B×1 (evidence-r2) — baza czerwona, naprawa zielona.

== 8. ODRZUCONE HIPOTEZY (zmierzone) ==
- Math.random (r1: mutacja; r3: brak w workerze — zdekodowany bundle workera 0 trafień), Date.now/performance (tylko profil), budżet czasowy sceny (r2: 100000 bez wpływu), obciążenie CPU (r3: 0/3 pod load 9), przeplot asynchronicznej budowy sceny z logiką świata (zmiana jest w samej generacji mapy, przed sceną), przydział cywilizacji AI (deterministyczny; różnica wynika z innej mapy/strumienia).
- „tylko pierwszy przebieg po zimnym starcie”: odrzucone; B pojawia się też w kolejnych przebiegach jednego procesu.

== 9. NARZĘDZIA I DANE ==
gra/tools/seed-world-probe.cjs (probe: DENSITY=max, FORCE_MAIN=1, JS_FLAGS=…, zbiera diag), seed-world-node.cjs, seed-world-sort-test.cjs, seed-world-sort-browser.cjs. evidence-r3/: class-table.json, phase-r3*-*.json.gz, sort-microtest-chromium153.json. Hooki diagnostyczne w gra/src są w commitach diagnostycznych (nie w finalnym stanie gra/src).

BLOKADY:
- Poziom maksymalny (zasada testowania): runner seed-world-probe.cjs w r2 i r3a–r3j podawał worldDensityLabels, które doStartGame IGNORUJE (czyta params.worldDensity) — pomiary diagnostyczne szły przy rivers=medium (DEFAULT_WORLD_DENSITY). Dodano DENSITY=max do runnera (gęstość surowców/rzek/pustyni/lasów/reliefu = high; poziom trudności Trudny, koszty Wysoki, civTypesCount 14, kultura/dyplomacja/barbarzyńcy trudne — jak dotąd). Zmierzono na maksimum: po naprawie 8/8 identyczny świat 7c56542e (6 domyślny JIT + 2 no-opt). Baza (build bez diagnostyki, /tmp/seed1nd-base) na maksimum: 10/10 identyczny świat 8e5c81b7 (8 domyślny JIT + 2 no-opt) — rozjazd A/B bazy NIE został odtworzony na poziomie świata przy gęstości maksymalnej w 10 przebiegach (przy medium B ≈ 30 %); czerwony dowód na maksimum NIE_ZMIERZONO na poziomie świata, na poziomie mechanizmu (mikro-test Chromium) jest niezależny od gęstości. Różnicy map przy maksimum nie badano hashem mapy (hak diagnostyczny tylko w buildach diagnostycznych na medium).
- map-gen-regression-test.cjs (>30 min) NIE URUCHAMIANY (NIE_ZMIERZONO): zmiana zmienia strumień rand generatora, więc testy z wartościami dla konkretnych seedów mogą wymagać ponownej kalibracji — do uruchomienia po sekcjach (MAPREG-SPLIT, task #281).
- Nie testowano: pangea/wyspy/ziemia, inne rozmiary map, inne ziarna (tylko seed 1 kontynenty standardowy) — naprawa dotyczy wszystkich, ale dowód E2E tylko dla seed 1.

UWAGI-DLA-ORKIESTRATORA:
1. Naprawa zmienia mapę każdego ziarna (nowy deterministyczny świat). Jeśli golden-testy/kalibracje opierają się na konkretnych mapach z node (np. rzeki, pozycje klastrów dla seed 42/777), zmierz je po integracji; node wcześniej dawał własny, stabilny wynik (inny niż A i B z Chrome).
2. Wzorzec „rand() w komparatorze” może istnieć poza gra/src/map (skan objął całe gra/src: tylko 4 miejsca, wszystkie w gra/src/map).
3. Wzorzec jest niebezpieczny ogólniej: każdy test/pomiar determinizmu robiony wyłącznie w node tego błędu nie widzi — mikro-test Chromium (seed-world-sort-browser.cjs) warto rozważyć jako bramkę.
4. Kandydat do rejestru: #231 K1 („control ≠ control2” w macierzy zapisu) — wyjaśnione: pierwszy przebieg po starcie przeglądarki częściej w klasie B/A zależnie od rozgrzania JIT (nie „zimny start” sam w sobie).
5. Ustalenie z r2 „budżet 100000 bez wpływu” zgodne: przyczyna leży w generatorze, nie w budowie sceny.
NASTĘPNY KROK: Evaluator (przejrzeć 4 miejsca i mikro-test; powtórzyć E2E w innej konfiguracji) → obrona → Final Control; po FC decyzja orkiestratora o integracji (FALA) i pomiar map-gen-regression-test po sekcjach.
DEPLOY/PUSH: NIE WYKONANO

COMMITY (gałąź worktree; SHA końcowy w polu sha zwrotu):
1. seed-world-node.cjs (node: mapa + plan deterministyczne)
2-5. diagnostyka w gra/src (__seedDiag, hak faz generatora, hak rzek i licznika rand, hak sortowania ujść) + probe (FORCE_MAIN, JS_FLAGS, DENSITY)
6. mikro-testy sortu (node + Chromium)
7. FIX: gen-helpers.ts + clusters.ts (hooki diagnostyczne usunięte z gra/src: git diff 8937f994e -- gra/src = 2 pliki)
8. evidence-r3, raport.
Uwaga o nazwach plików: raport r1 przeniesiony do 10-operator-claude-r1.md (treść bez zmian); ten plik = raport rundy 3.
