# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (generator rzek, wersja webowa)
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (tag RIVBEST)
GOAL: zlikwidować zasadę „wszystko albo nic” w generatorze rzek. Parametry (długości 15/25/35, maks. 45/75/90, proporcja 1:4:16, dopływy 12/3, minima 6/2, …) BEZ ZMIAN jako cele. Gdy cel nie do osiągnięcia — zostaje najlepszy możliwy wynik dla danej rzeki, i rzeka powstaje.
BAZA: origin/main `032cc1cc5084c91d902ad5e943fb74f57e6dbb18` (FALA 969). Kod operatora: commit podany w polu `sha` wywołania (czubek gałęzi detached, bez push).

## ZMIANY-COMMIT

Zmienione pliki (allowlista zachowana; `newGameMapDefaults.ts`, `data/*.json`, `WERSJE.md`, `gra-robocza/`, `rust-port/` nietknięte):

- `gra/src/map/gen-helpers.ts`
  - `generateRiverTree` (per masa lądu): dwa przebiegi. Przebieg 0 = dotychczasowy (cel `riverParams.minLen`, pełne drzewo 1:4:16). Przebieg 1 (skrócony) uruchamiany, gdy budżet `want` nie jest wypełniony: główna akceptowana od `RIVER_MIN_MAIN_LEN` (=3, `gen-helpers.ts:5749`), trasa traktowana tym progiem (`traceRiverFromCoast` `minLen: mainMin`), oraz zamiast cofania całej głównej zostaje najlepsze częściowe drzewo (`partialBest`: najwięcej średnich, potem małych). Skrócona główna musi przejść `riverPathRespectsSeaBuffer` (bufor 2 hex od morza + ogon wodny, reguły niezmienne).
  - `riverTreePruneToRatio` (koniec `generateRiverTree`): nie usuwa już niepełnych drzew; usuwa tylko sieroty (średnia/mała bez rodzica).
  - `enforceRiverTreeParentRatio` (filtr po generatorze): zachowuje każdą główną spełniającą `riverPathRespectsSeaBuffer`, także dosiew bez rodzica; średnia zostaje, gdy startuje na zachowanej głównej; mała — gdy startuje na zachowanej średniej; sieroty odpadają. Krótkie cieki 8–56 bez zmian.
- `gra/tools/river-tree-proportion-test.cjs`: dwie asercje „każde main ma >=4 medium” i „każde medium ma >=4 tributary” zamienione na raport informacyjny (to była dokładnie zasada „wszystko albo nic”). Asercje struktury (`badRoot`, `nonAdj`, `other`, short, ujścia, mutacja) bez zmian.
- `gra/tools/river-best-effort-no-all-or-nothing-test.cjs` (NOWY): 6 asercji na filtrze (główna bez średnich zostaje; częściowe drzewo zostaje; dosiew zostaje; sierota usuwana; mała na zachowanej średniej zostaje; granica short 7 bez zmian).

Minima „dolne” (decyzja inżynierska właściciela 2026-12-07) — zweryfikowane w kodzie, istnieją:
- główna ≥ 3 pola: `RIVER_MIN_MAIN_LEN = 3` (`gra/src/map/gen-helpers.ts:5749`);
- średni dopływ ≥ 6: `RIVER_TREE_MEDIUM_NET = [12, 6]` (`gen-helpers.ts:12073`, [cel, minimum]);
- mały dopływ ≥ 2: `RIVER_TREE_SMALL_NET = [3, 2]` (`gen-helpers.ts:12074`).
Cele (15/25/35, 12/3) i wartości parametrów nie zmienione (`newGameMapDefaults.ts` nietknięty, `riverMinPathLengthForTier` bez zmian).

SHA: patrz pole `sha` w wyniku StructuredOutput (commit na gałęzi detached od 032cc1cc5, tylko pliki powyżej i ten raport).

## Punkty zadania (1)–(7)

1. Główna krótsza od minLen — ZMIENIONE (przebieg skrócony, próg 3). Zachowana najlepsza trasa; maks. długość nadal tylko obcina.
2. Drzewo 1:4:16 — ZMIENIONE: niepełne drzewo nie cofa głównej; końcowe filtry usuwają tylko sieroty.
3. Dopływy krótsze od celu — BEZ ZMIAN KODU: `riverTreeTryBranch` już zachowuje gałęzie ≥ minimum technicznego (6/2); poniżej minimum odrzucane (dotąd tak samo).
4. Ścieżka zatrzymana przez bufor/canRiverDrainStep — zachowana jako główna przy skróconym progu (przebieg skrócony), pod warunkiem `riverPathRespectsSeaBuffer`.
5. Krótkie cieki (masy 8–56 / ≥57) — BEZ ZMIAN: logika `short` i jej filtr nietknięte. NIE_ZMIERZONO wpływu osobno.
6. Ujście `failed` i dosiew — ZMIENIONE: po wyczerpaniu kandydatów przebieg skrócony ponawia próby (`failed.clear()`); dosiew bez rodzica nie jest usuwany przez filtr, jeśli spełnia bufor.
7. Parametry — BEZ ZMIAN. Kolejność losowań `rand()`: bez zmian dla mas, które kończą przebieg 0 z pełnym budżetem; przebieg skrócony dokłada losowania (opisane, nie wyeliminowane).

## TESTY

Czerwone→zielone (dowód dla „ląd, na którym dziś główna odpada, dostaje rzekę”):
- `node tools/river-best-effort-no-all-or-nothing-test.cjs`: baza 032cc1cc5 = **1 pass / 5 fail**; kandydat = **6 pass / 0 fail**.

Bramki i regresje (kandydat; uruchomione w `gra/`):
- `npx tsc --noEmit` (`node_modules/.bin/tsc`): **0 błędów**.
- `tools/logic-test.cjs`: **LOGIC OK (213/213)**.
- `tools/tech-tree-test.cjs`: **20 pass, 0 fail**.
- `tools/research-test.cjs`: **ALL GREEN**.
- `tools/unit-replace-test.cjs`: **21/21**.
- `tools/combat-test.cjs`: **All sanity checks passed.**
- `tools/unit-power-test.cjs`: **6 pass, 0 fail**.
- `tools/river-tree-proportion-test.cjs --quick`: **56 pass / 0 fail** (po zmianach asercji).
- `tools/river-sea-buffer-test.cjs`: baza **9 pass / 0 fail**; kandydat **9 pass / 0 fail** (po dodaniu bramki bufora; przed bramką było 8/1 — regresja naprawiona).
- `tools/river-mouth-gap-enforce-test.cjs`: baza **4 pass / 0 fail**; kandydat **4 pass / 0 fail** (przed bramką ogona 3/1 — regresja naprawiona).
- `tools/river-grid-coverage-test.cjs`: baza = 4 linie FAIL (hierarchia 307 / siatka 5/7 / płat 232 / Ziemia 93); kandydat = 3 linie FAIL (hierarchia 105 / płat 103 / Ziemia 77). Brak nowych porażek; siatka ≥75% przechodzi na kandydacie.
- `tools/map-gen-regression-test.cjs`: patrz sekcja GATE-MAPGEN niżej.

NIE_ZMIERZONO: `river-density-test`, `river-tree-joint` i pozostałe testy rzek nie uruchamiane tym razem (poza listą powyżej).

## POMIARY (przed = baza 032cc1cc5; po = kandydat; te same ziarna 42/7/123 × typy kontynenty/wyspy/pangea)

Harness: `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1/pomiary/harness/rv-measure2.cjs` (z gałęzi dispatchu) + `summ.cjs`, kopie kodu poza repo. Uwaga: pierwsza seria użyła błędnych nazw typu (`Kontynenty`/`Wyspy`/`Pangea` — generator ignorował typ i wszystkie trzy dawały tę samą mapę dla ziarna); została odrzucona i powtórzona z poprawnymi nazwami `kontynenty`/`wyspy`/`pangea` (`TypSwiata`).

Standardowy, poziom DUŻO (`high`, = maksimum), n=3 ziarna na wiersz:

| typ | wersja | rzek (sr.) | pól rzek | główne | średnie | małe | krótkie | masy 5–8 / z rzeką | masy 9–56 / z rzeką | masy ≥57 / z rzeką | czas gen. (s, sr.) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| kontynenty | przed | 610.3 | 2634 | 6.7 | 42.0 | 257.3 | 304.3 | 2.0 / 1.0 | 14.0 / 14.0 | 11.3 / 11.3 | 44.9 |
| kontynenty | po | 682.7 | 3751 | 123.0 | 112.3 | 352.0 | 95.3 | 2.0 / 1.0 | 14.0 / 14.0 | 11.3 / 11.3 | 109.8 |
| pangea | przed | 555.7 | 3049 | 8.0 | 62.0 | 459.3 | 26.3 | 0.0 / 0.0 | 0.0 / 0.0 | 1.0 / 1.0 | 29.8 |
| pangea | po | 691.0 | 3843 | 57.3 | 103.7 | 528.0 | 2.0 | 0.0 / 0.0 | 0.0 / 0.0 | 1.0 / 1.0 | 80.1 |
| wyspy | przed | 971.7 | 2705 | 0.7 | 2.7 | 14.0 | 954.3 | 6.0 / 1.0 | 20.3 / 20.3 | 25.7 / 25.7 | 61.0 |
| wyspy | po | 535.0 | 3101 | 144.7 | 107.0 | 99.0 | 184.3 | 6.0 / 2.0 | 20.3 / 20.3 | 25.7 / 25.7 | 110.7 |

Standardowy, poziom NORMALNIE (`medium`):

| typ | wersja | rzek (sr.) | główne | średnie | małe | krótkie | masy 5–8 / z rzeką | masy 9–56 / z rzeką | masy ≥57 / z rzeką | czas gen. (s) |
|---|---|---|---|---|---|---|---|---|---|---|
| kontynenty | przed | 585.0 | 7.3 | 35.0 | 214.0 | 328.7 | 2.0 / 1.0 | 14.0 / 14.0 | 11.3 / 11.3 | 66.7 |
| kontynenty | po | 576.3 | 76.0 | 95.0 | 288.7 | 116.7 | 2.0 / 1.0 | 14.0 / 14.0 | 11.3 / 11.3 | 85.3 |
| pangea | przed | 488.0 | 12.3 | 60.7 | 393.3 | 21.7 | 0.0 / 0.0 | 0.0 / 0.0 | 1.0 / 1.0 | 33.7 |
| pangea | po | 581.0 | 43.0 | 98.0 | 438.0 | 2.0 | 0.0 / 0.0 | 0.0 / 0.0 | 1.0 / 1.0 | 59.8 |
| wyspy | przed | 836.3 | 3.7 | 14.7 | 75.7 | 742.3 | 6.0 / 1.0 | 20.3 / 20.3 | 25.7 / 25.7 | 69.0 |
| wyspy | po | 592.3 | 114.3 | 83.7 | 164.3 | 230.0 | 6.0 / 1.3 | 20.3 / 20.3 | 25.7 / 25.7 | 86.7 |

Mały (`SIZE=Mały`), poziom DUŻO (`high`):

| typ | wersja | rzek (sr.) | główne | średnie | małe | krótkie | masy 5–8 / z rzeką | masy 9–56 / z rzeką | masy ≥57 / z rzeką | czas gen. (s) |
|---|---|---|---|---|---|---|---|---|---|---|
| kontynenty | przed | 338.3 | 3.0 | 13.7 | 83.0 | 238.7 | 2.0 / 1.0 | 7.0 / 7.0 | 6.0 / 6.0 | 8.2 |
| kontynenty | po | 258.7 | 49.7 | 49.0 | 90.3 | 69.7 | 2.0 / 1.3 | 7.0 / 7.0 | 6.0 / 6.0 | 16.1 |
| pangea | przed | 256.0 | 5.3 | 31.0 | 210.3 | 9.3 | 0.0 / 0.0 | 0.0 / 0.0 | 1.0 / 1.0 | 8.9 |
| pangea | po | 313.3 | 29.0 | 49.7 | 233.0 | 1.7 | 0.0 / 0.0 | 0.0 / 0.0 | 1.0 / 1.0 | 17.6 |
| wyspy | przed | 436.7 | 0.0 | 0.0 | 0.0 | 436.7 | 10.3 / 2.7 | 28.0 / 28.0 | 15.0 / 15.0 | 16.1 |
| wyspy | po | 301.7 | 59.3 | 31.0 | 0.3 | 211.0 | 10.3 / 3.3 | 28.0 / 28.0 | 15.0 / 15.0 | 19.6 |

Poziom MAŁO (`low`) i Standardowy/Mały poza tabelami: NIE_ZMIERZONO (nie wykonano w tej rundzie).

Kompletne vs częściowe drzewa (liczba głównych z pełnym 1:4:16 przed/po): NIE_ZMIERZONO osobną diagnostyką; w tabelach widać tylko łączne liczby głównych, średnich i małych.

## ODPOWIEDŹ NA PYTANIE WŁAŚCICIELA („czy coś się zmieniło w ilości rzek”)

- **Zasięg (czy każdy ląd ma rzekę):** w zmierzonym zestawie (3 ziarna × 3 typy) zmiana jest niewielka. Lądy 9–56 i ≥57 miały rzekę już na bazie (100%). Lądy 5–8 zyskały rzekę: Wyspy DUŻO 1 → 2 z 6 (Standardowy), Mały 2,7 → 3,3 z 10,3 średnio; Kontynenty bez zmiany (1 z 2). Hipoteza centralna („ląd ≥57 dziś bez rzeki”) NIE potwierdziła się w tym zestawie — ląd ≥57 bez rzeki nie wystąpił na bazie.
- **Liczba rzek (ścieżek) na mapę, DUŻO, Standardowy:** Kontynenty 610 → 683 (+12%), Pangea 556 → 691 (+24%), Wyspy 972 → 535 (−45%). Dla NORMALNIE: Kontynenty 585 → 576 (−2%), Pangea 488 → 581 (+19%), Wyspy 836 → 592 (−29%).
- **Struktura:** główne rzeki (`main`) rosną najmocniej (np. Kontynenty DUŻO 6,7 → 123), krótkie cieki maleją (Wyspy DUŻO 954 → 184). Zasada „wszystko albo nic” wpływała więc przede wszystkim na to, czy główna powstaje i jak wygląda drzewo, a nie na to, czy ląd dostaje rzekę.
- **Czas generowania:** wzrost ok. 1,3×–2,7× na Standardowym (DUŻO: 45 → 110 s na Kontynentach). Na Małym DUŻO: 8 → 16 s. To jest zmiana kosztu, której właściciel nie akceptował; wymaga osobnej decyzji lub optymalizacji (przebieg skrócony odpala pełne próby drzewa, potem częściowe).

## BLOKADY

- Brak blokad kodowych. Ryzyka: wzrost czasu generowania ok. 2× (patrz wyżej); spadek liczby krótkich cieków na Wyspach (zmiana, której przyczyny nie badałem, NIE_ZMIERZONO).
- Brak commit/push na main; brak deployu.

## GATE-MAPGEN

Wynik `node tools/map-gen-regression-test.cjs` na kandydacie (EXIT=1; log poza repo: `/tmp/claude-0/s/280692961569/scratchpad/rivbest/gates/mapgen.log`):

- Rzeki bez ujścia: trasy 13249/13249 OK; główne rzeki z realnym morzem 1878/1878 OK; 0 sierot sieci; dopływy domknięte (junction) PASS; determinizm A=B (f7618c35) PASS.
- AC czasowe: `standard <7s: WARN (48.90s)`, `duża <15s: WARN (298.83s)` — progi czasowe są pomiarem wydajności (wg R-PROC-AUTOBOT §6), a baza ma ten sam rząd czasu (44–52 s na standardowym, patrz tabela).
- Pangea nieregularna (FALA 187, 5 ziaren): FAIL ×4 (`masy=1 dom=1.000 bboxFill≈0.88 coast/√A≈4.1–4.2`), co daje `poprawność generatora: FAIL (4 twardych naruszeń)`.
  - To metryka KSZTAŁTU LĄDU. Równość `hashLand` (zbiór heksów lądu) między bazą a kandydatem wynosi **9/9** dla ziaren pangea 42, 7, 123 (wszystkie poziomy/rozmiary z pomiaru) oraz **2/2** dla ziaren 777 i 2026 (sprawdzone osobno, poziom DUŻO, standard). Zmiana nie dotyka lądu; wniosek: 4 FAIL-e są przedistniejące w bazie 032cc1cc5. **Uwaga:** pełnego `map-gen-regression-test` NIE uruchomiłem na bazie (czas ~1 h) — to wniosek z równości lądu, nie zmierzony wynik bazy (NIE_ZMIERZONO na bazie dla tej sekcji).
- Chat ze skarbami, spawn: PASS.

Pozostaje do decyzji orkiestratora/Evaluatora: bramka „Generator mapy” jest czerwona (EXIT=1) z powodu przedistniejących FAIL-i kształtu lądu; zmiana rzek nie wprowadza nowych naruszeń w sekcjach rzecznych.

## RUNDY

1/5 (Operator, HAIKU). Brak FAIL-ów tematu w tej rundzie; pozostają dwa ryzyka (czas, mapgen-gate).

## NASTĘPNY KROK

Evaluator (SONNET): sprawdzić diff (`gen-helpers.ts` ~12657–12850, ~13028–13120, ~13140–13240), potwierdzić czerwone→zielone testu nowego i zgodność asercji proporcji, ocenić koszt czasu (~2×) i decyzję właściciela o akceptacji. Final Control po werdykcie Evaluatora.

DEPLOY/PUSH: NIE WYKONANO

---

## RUNDA 2/5 — zakres tej rundy: „Zaktualizuj test” (żądanie właściciela)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: test dowodowy niezmiennika ujścia (rzeka kończy się na morzu lub na innej rzece; nie na pustyni, nie w środku lądu) zaktualizowany i uruchomiony na kandydacie 025be28ce.
ZMIANY/COMMIT: gra/tools/river-best-effort-no-all-or-nothing-test.cjs (sekcja 9: niezmiennik ujścia na mapach wyspa 14x14 i kontynent+pustynia 24x24, ziarna 42/7/123, poziom DUŻO). Kod generatora (gen-helpers.ts) NIE zmieniony w tej rundzie.
TESTY (wynik surowy, uruchomienie `node tools/river-best-effort-no-all-or-nothing-test.cjs` na 025be28ce):
- 8 pass dla sekcji 1–8 (bez zmian asercji)
- wyspa 14x14: ziarno 42 rzek=4, ziarno 7 rzek=5, ziarno 123 rzek=3; koniec w środku lądu=0; oba końce na pustyni=0
- kontynent+pustynia 24x24: ziarno 42 rzek=43 (oba końce na pustyni=5), ziarno 7 rzek=47 (5), ziarno 123 rzek=45 (6)
- ujście, koniec w środku lądu: PASS (naruszeń 0 z 147)
- ujście, oba końce na pustyni: FAIL (naruszeń 16) — czerwone, zgodnie z zasadą właściciela; to wskazuje zakres poprawki generatora
- razem: 9 pass / 1 fail
BLOKADY: punkty 2–6 dispatchu R2 (usunięcie progów 3/6/2 jako warunków odrzucenia, schemat „najbliżej celu, ≤3 próby” w jednym przebiegu, skracanie krótkich cieków od źródła, stała RIVER_MAX_ATTEMPTS) NIE wykonane w tej rundzie — zakres zlecenia to aktualizacja testu. Test czeka na zieloną wersję generatora. Pomiary (pkt 7) NIE wykonane. Test limitu prób i determinizmu na nowej ścieżce: NIE dodane (stała RIVER_MAX_ATTEMPTS jeszcze nie istnieje).
RUNDY: 2/5 (ta runda: test)
NASTĘPNY KROK: runda z zmianą generatora (punkty 2–6 R2) względem tego testu; zielony wynik = zerowe naruszenia w obu asercjach ujścia.
DEPLOY/PUSH: NIE WYKONANO


---

## RUNDA 3/5 (2026-12-09) — BAZA 7b314562a; KOD 021c0fe69; TEST 6482c9b70 → e177f148f

STATUS: DECISION_REQUIRED (kod i test zielone; 2 decyzje właściciela, sekcja REGULY ZIAREN)
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (R3 + DODATKI R3, R3b–R3h)
GOAL: hierarchia ujść (duża→morze, średnia→duża, mała/ciek→średnia), budowa od ujścia, RIVER_MAX_ATTEMPTS=3, bez progów 3/6/2, tabela ziaren N/M (rozmiar × poziom × typ).

ZMIANY/COMMIT:
- 021c0fe69: gra/src/map/gen-helpers.ts (zastosowany patch r3-niedokonczone-zmiany-operatora.patch, zweryfikowany; plus wpięcie tabeli ziaren) oraz gra/src/map/riverSeedSpacing.ts (nowy plik: tabela N/M).
- 6482c9b70, e177f148f: gra/tools/river-best-effort-no-all-or-nothing-test.cjs (sekcja 10: hierarchia na realnym generujSwiat, limit prób, determinizm).
- Parametry rzek NIE zmienione (newGameMapDefaults.ts, data/*.json nietknięte). Zmieniły się tylko odstępy ziaren N/M (zgodnie z ECHO R3f).

TESTY:
- tsc --noEmit po 021c0fe69: exit 0.
- river-best-effort po commicie (kandydat e177f148f): 17 pass / 0 fail. Sekcja 10: naruszenia hierarchii duża→morze=0, średnia→duża=0, mała→średnia=0, ciek→średnia=0 (9 map Standardowy/DUŻO); RIVER_MAX_ATTEMPTS=3; determinizm realnego generatora (kontynenty 42): różnic=0.
- Ten sam test na bazie 7b314562a (kopia poza repo): 13 pass / 4 fail. Czerwone: ujście „oba końce na pustyni” = 16 (kontynent+pustynia 24×24: 5/5/6 dla ziaren 42/7/123); RIVER_MAX_ATTEMPTS undefined; hierarchia ciek→średnia = 614 naruszeń na 9 mapach.
- NIE WYKONANO: 5 bramek referencyjnych (docs/decyzje/R-PROC-AUTOBOT.md §Bramki); river-grid-coverage (było 11/6), river-sea-buffer (6/3), river-mouth-gap-enforce (2/2) po zmianie NIE zmierzone; map-gen-regression-test NIE uruchomiony.
- NIE WYKONANO: harness rv-measure2 (poziomy Mało/Normalnie, Standardowy+Mały, klasy lądów 5–8/9–56/57+, RIVFAIL). Poniższa tabela to tylko 9 map z testu.

### Pomiar przed/po (9 map: Standardowy 168×120, DUŻO = high, ziarna 42/7/123 × Kontynenty/Wyspy/Pangea; sekwencyjnie)

| Typ, ziarno | rzek przed (7b314562a) | rzek po (e177f148f) | duże przed | duże po | mapGen przed [ms] | mapGen po [ms] |
|---|---|---|---|---|---|---|
| kontynenty 42 | 662 | 444 | 128 | 141 | 110059 | 70371 |
| kontynenty 7 | 678 | 445 | 125 | 135 | 115021 | 68475 |
| kontynenty 123 | 708 | 475 | 116 | 130 | 117219 | 62287 |
| wyspy 42 | 826 | 746 | 247 | 270 | 116272 | 117261 |
| wyspy 7 | 740 | 624 | 242 | 254 | 235075 | 130997 |
| wyspy 123 | 818 | 659 | 223 | 253 | 196532 | 125046 |
| pangea 42 | 778 | 631 | 71 | 103 | 176626 | 122956 |
| pangea 7 | 955 | 750 | 90 | 120 | 132067 | 126579 |
| pangea 123 | 1013 | 743 | 89 | 114 | 149711 | 142046 |

Odczyt: duże rzeki rosną o ok. 10–50 % (Pangea najmocniej: 71→103 na ziarnie 42); łączna liczba rzek spada o ok. 15–40 %, bo średnie i małe są teraz rozstawione co N/M heksów zamiast gęsto upakowanych jak w bazie. Czasy: jeden przebieg na mapę, sekwencyjnie, bez obciążenia równoległego; traktować jako orientację.
NIE_ZMIERZONO: lądy bez rzeki per klasa wielkości, kompletne vs częściowe drzewa, RIVFAIL (rawTooShort, failedFullTrees, removedPaths), rozkład maxMainPathLength vs 15/25/35, poziomy Mało/Normalnie, względem 032cc1cc5.

### Co zrobiono w kodzie
1. Hierarchia ujść: riverHierarchyPrune (gen-helpers.ts, ok. l.12701). Walidator wywołany w enforceRiverTreeParentRatio i na końcu generateRiverTree. Duża: ujście w morzu (mainOk / pathEndsAtSea). Średnia: złącze na zachowanej dużej. Mała i ciek: złącze na zachowanej średniej (ciek: sąsiedztwo średniej). Dziecko bez rodzica odpada kaskadowo. Pustynia-pustynia odpada.
2. Jeden przebieg na masę, bez shortPass (generateRiverTree, ok. l.13107). Stała RIVER_MAX_ATTEMPTS = 3 (gen-helpers.ts, ok. l.5752) steruje próbami na ujście i limitem prób masy. Próba celuje w riverParams.minLen; zostaje najdłuższa WAŻNA (finalizeMainRiverPath + bufor od morza).
3. Progi 3/6/2 jako warunki odrzucenia usunięte. Zostaje RIVER_TECH_MIN_LEN = 2 (techniczne ≥ 2 pola). Stała RIVER_MIN_MAIN_LEN = 3 nadal jest w pliku (eksport, bez użycia w tej ścieżce) — do sprzątnięcia.
4. Częściowe drzewo zawsze zachowane (brak cofania całej głównej). failedFullTrees tylko diagnostyka.
5. Tabela ziaren: gra/src/map/riverSeedSpacing.ts, klucz (typ × rozmiar × poziom). N (średnia z dużej) i M (mała ze średniej) wpięte jako odstępy kotwic w riverTreeTryBranch (sameGap i oppGap = N dla średnich, = M dla małych; tuning testowy nadal nadpisuje). Typ lądu idzie z generujSwiat → generateRivers (opts.worldTyp) → generateRiverTree(..., worldTyp). Wartości per typ identyczne z bazą (TYP_OVERRIDE_N/M puste).

### Zmiana zachowania do zobaczenia
Stare odstępy kotwic: średnie 5 (ta sama strona) / 2 (strona przeciwna), małe 1/1 (gęsto). Nowa tabela, Standardowy Normalnie: N=4 i M=3, obie strony. Efekt: mniej małych (łącznie −15–40 % rzek) i więcej dużych. Gęstość bazowa małych wróci przy M=1.

### REGULY ZIAREN (wartości i fakty z kodu)
- N (średnia z dużej): w bazie RIVER_TREE_MEDIUMS_PER_MAIN = 4 (gen-helpers.ts ok. l.12074) i odstęp kotwic 5/2 (ok. l.12526 i 12625 w bazie). Teraz: tabela.
- M (mała ze średniej): w bazie RIVER_TREE_SMALLS_PER_MEDIUM = 4 (ok. l.12075) i odstęp 1/1. Teraz: tabela.
- Tabela N/M (Mało / Normalnie / Dużo), N | M: Maleńki 4/3/2 | 3/2/1; Mały 4/3/2 | 3/2/1; Standardowy 5/4/3 | 4/3/2; Duży 6/5/4 | 4/3/2; Ogromny 6/5/4 | 5/4/3; Super 7/6/5 | 5/4/3 (ECHO R3f; per typ identyczne).
- Odległość zatrzymania odgałęzienia od cudzej rzeki (ECHO R3e = A, 2 pola, jedno pole przerwy): NIE zweryfikowano w tej rundzie. Test sekcji 10 tego nie sprawdza.
- Faktyczny odstęp co ile heksów wypływa średnia/mała: NIE zmierzono (kotwice wybierane w pętli z tolerancją na indeksie ścieżki).
- Parametry zależne od typu/masy/poziomu: typ → tylko N/M (identyczne per typ, komórki puste); masa → bez zmian (RIVER_TREE_LAND_PER_MAIN=140, cel pokrycia Q56 riverInteriorCoverGoal); poziom → N/M (tabela) oraz dotychczasowe resolveRiverMapParams. Brak nowych progów.

### DECISION_REQUIRED (jedno zdanie na wariant)
- N/M per TYP lądu (Kontynenty/Pangea/Wyspy/Ziemia): (A) jak w tabeli bazowej dla wszystkich typów (stan obecny); (B) osobne wartości per typ, wymaga decyzji i danych z runs/R-WEB-MAP-RIVER-PARAM-MATRIX-ALL-Q1/PARAMETRY-MACIERZE-R2.md.
- Odstęp małych M: (A) M z tabeli (mniej małych, −15–40 % rzek) albo (B) dawny gęsty odstęp 1 (zachowuje liczbę małych, ale nie realizuje „prawie całe pokrycie” z R3f). Pytanie do właściciela: czy zachować gęstość małych?

### BLOKADY
- Skracanie krótkich cieków od źródła (pkt 4 R2): NIE zrobione jako osobna zmiana.
- Dopływy poniżej celu zachowane w najlepszej długości (pkt 5 R2): NIE zweryfikowane osobno.
- Bramki referencyjne, harness rv-measure2, regresje river-grid-coverage / river-sea-buffer / river-mouth-gap-enforce: NIE wykonane po zmianie.
- Odległość 2 od cudzej rzeki (ECHO R3e): NIE zweryfikowane w kodzie.

RUNDY: 3/5 (ta runda; r2 FAIL nie była liczona jako porażka Haiku — wiadomość orkiestratora w kontekście).
NASTĘPNY KROK: (1) decyzje właściciela z DECISION_REQUIRED; (2) runda: skracanie krótkich cieków, weryfikacja odległości 2 (R3e); (3) bramki referencyjne i harness rv-measure2 względem 7b314562a i 032cc1cc5; (4) regresje river-grid-coverage, river-sea-buffer, river-mouth-gap-enforce.
UWAGI-DLA-ORKIESTRATORA: pełny test (9 map Standardowy/DUŻO plus determinizm) trwa ok. 15–20 min sekwencyjnie; uruchamiany nohup w tle, nie przez run_in_background.
DEPLOY/PUSH: NIE WYKONANO
