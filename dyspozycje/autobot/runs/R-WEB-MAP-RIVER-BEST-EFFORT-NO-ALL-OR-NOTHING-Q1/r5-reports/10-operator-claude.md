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

---

# RUNDA 4/5 (Operator Sonnet — wyjątek z dispatchu: dwie nieudane rundy Haiku r2, r3)

STATUS: PASS-WITH-NOTES (jedna asercja pass→fail zostaje czerwona świadomie: river-interior-coverage F — DECISION_REQUIRED nr 2; część bramek wolnych jeszcze w toku, patrz „Bramki w toku” na końcu)
DOMAIN: GAME (generator rzek)
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: naprawa regresji r3 (sea-buffer, mouth-gap, proportion), skracanie wyłącznie od źródła, ECHO R3e (1 puste pole od cudzej rzeki), testy i pomiary przed/po z surowym wyjściem.
BAZA: kandydat r3 `3f5cbc0a1`. Commity r4 (wszystkie tylko `gra/src/map/gen-helpers.ts`, testy `gra/tools/*river*-test.cjs`, ten katalog):
`1e83401d3` (ciek przybrzeżny ważny w hierarchii, oppGap 2/1, skracanie od źródła, R3e w budowie gałęzi) → `d930d9342` (skracanie źródeł gałęzi po fakcie, liczniki prób, testy) → `8a5062536` (pustynia–pustynia skracana od źródła, gałąź tylko w masie złącza, ciek przybrzeżny skracany zamiast odrzucany) → `ce3125d0d` (halo przy źródłach gałęzi także na wodzie) → `ccededa72` (leniwe liczenie mas lądu; md5 ścieżek identyczne z `ce3125d0d`, sprawdzone na Pangea 42) → commit raportu (czubek, pole `sha`).
Allowlista zachowana. `newGameMapDefaults.ts`, `data/*.json`, `WERSJE.md`, `gra-robocza/`, `rust-port/` nietknięte. Debug (`__RIVDBG`) użyty tymczasowo i usunięty przed commitem.

## 1. Diagnoza i usunięcie regresji (twardy FAIL z r3)

Przyczyna wspólna sea-buffer / mouth-gap / proportion (zmierzona instrumentacją, kontynenty 168×120 s42, surowe liczby):
- Końcowy filtr `enforceRiverTreeParentRatio` dokłada krótkie cieki do morza i to one (obok głównych) domykają luki ujść na wybrzeżu (`coveredCoastalKeysFromMainRivers` liczy `short`, gen-helpers.ts ~9790). `riverHierarchyPrune` z r3 usuwał KAŻDY krótki ciek niestykający się ze średnią: `short_in=97, short_rm_parent=85`. Efekt: 17 mas z lukami (masy 8–19 pól: 0 głównych → gap = rozmiar masy; większe: gap 8–17).
- Naprawa: krótki ciek jest ważny, gdy KOŃCZY BIEG W MORZU (duża w wersji krótkiej: duża → morze) albo styka się ze średnią (`riverHierarchyPrune`, gen-helpers.ts:12989). Zgodne z istniejącym kontraktem testu proporcji („każdy short dochodzi do morza”).
- Wynik na tej mapie: złych mas 17 → 0, main 92→90, short 12→76.

Kolejne regresje wykryte w batchu bramek rzecznych (zmierzone, naprawione):
- river-interior-coverage-test 88/10 → 97/1: (a) para pustynia–pustynia usuwała cieki pokrywające ujścia Ziemi (gap 8 > 7, masa 1864) — teraz skracanie OD ŹRÓDŁA do pierwszego pola poza pustynią zamiast usunięcia (`trimDesertSource`, :12941); (b) średnia przecinająca wodę ku sąsiedniej wyspie zajmowała pola masy 8 i blokowała pokrycie (gap 3 > limit 2) — gałąź jest cięta od źródła do masy swojego złącza (:13059); (c) gap 8 na masie 910 (`occupied` odrzucał całe cieki: 36 dołożeń zamiast 3) — krótki ciek skracany od źródła zamiast odrzucany (:13155; to dawny zarzut 6 Evaluatora, „skrócenie zamiast odrzucenia”).
- medium-river-test: stare asercje na kandydacie 31/7 → po zmianie asercji 29/0 (opis w „Zmiany asercji”).
- `removedPaths` w filtrze liczył również ścieżki dołożone przez filtr (psuło test mutacji short) — naprawione: liczy odrzucone ścieżki WEJŚCIOWE.

## 2. Rozstrzygnięcia orkiestratora A i B — wykonane
- A (krótkie cieki 8–56): hierarchia zachowana tam, gdzie ciek styka się ze średnią; ciek kończący bieg w morzu zostaje jako „duża w wersji krótkiej” (patrz DECISION_REQUIRED nr 1: to jest konflikt A z bramką ujść, rozstrzygnięty inżyniersko na rzecz bramki, bo pass→fail jest twardym FAIL). Asercje „granica short 8–56” przepisane do hierarchii (fixture z rzędem morza; sprawdzanie obecności ORYGINALNEJ ścieżki), `river-tree-proportion-test.cjs` blok „Boundary contract”.
- B (oppGap): strona przeciwna wróciła do dotychczasowych wartości — średnia 2, mała 1 (`RIVER_TREE_OPP_GAP_MEDIUM/SMALL`, gen-helpers.ts:12235–12236, użyte w `riverTreeAddBranches` i backtrackingu); strona ta sama = N/M z tabeli. Wpływ: M (mała ze średniej, ta sama strona) = 3 przy Normalnie (Standardowy) zamiast dawnego 1 → mniej małych (Standardowy DUŻO: małe 243,6 → 169,2 na mapę); N = 4/3 (Normalnie/Dużo) zamiast dawnego 5 → więcej średnich (35,6 → 106,6 na mapę, w większości na nowych głównych).

## 3. Skracanie WYŁĄCZNIE od źródła, ujście nigdy (zadanie 2) — miejsca w kodzie
Konwencje orientacji (zmierzone): główna i krótki ciek = źródło→ujście (źródło indeks 0, ujście ostatni); średnia/mała = złącze→źródło (źródło ostatni).
- `trimRiverPathRingsFromSource` (:7717) — nowy: tnie koniec źródłowy dla ścieżek źródło→ujście; użyty w `finalizeMainRiverPath` (:7738; dotąd ucięcie przy ujściu kończyło się `return null`, czyli odrzuceniem całości), `finalizeTributaryPath` (:7798), `finalizeShortPath` (:8426) i w cieku przybrzeżnym (:13172). Gałęzie drzewa (złącze→źródło) i `finalizeMediumPath` nadal używają `trimRiverPathRings` (tnie koniec tablicy = źródło) — poprawne, bez zmian.
- Ciek przybrzeżny (`commitShortStream`, :13155): za długi / pole zajęte / pole drzewa → odcięcie od źródła; ujście (ostatni heks) zostaje.
- Para pustynia–pustynia: `trimDesertSource` (:12941), źródło wg rodzaju ścieżki.
- Gałąź poza masą złącza: cięcie od źródła (:13059).
- Źródło przy cudzej rzece (R3e): `trimBranchSourcesForClearance` (:12821).
Nie audytowane/nie zmieniane: starsze kroki (`ensureRiverOutlets`, `pruneOrphanRiverPaths`, `flattenFalseCoastalRiverNotches`) usuwają całe rzeki, nie skracają ich.

## 4. ECHO R3e (jedno puste pole od cudzej rzeki) — zadanie 3
- Budowa gałęzi (`growRiverTreeBranch`, :12473): kandydat odrzucany, gdy sąsiaduje z polem JAKIEJKOLWIEK rzeki innej niż rodzic i własne dzieci (także rodzeństwo, dziadek); wzrost kończy się w odległości 2 od cudzej rzeki (jedno puste pole) albo gdy dalej nie da się (góry/morze/zajęte pole).
- Dosiew i gałęzie z topUp (starsze algorytmy nie znają reguły): `trimBranchSourcesForClearance` (:12821) wołany z `enforceRiverTreeParentRatio` (:13080) — skraca źródło od źródła, gałąź niedająca się skrócić do ≥ 2 pól nie powstaje. Cieki przybrzeżne dokładane później omijają halo wokół źródeł (`branchHalo`, :13086, także pola wody).
- Test (sekcja 10 `river-best-effort-no-all-or-nothing-test.cjs`): geometria z odległości heksów wprost, dla KAŻDEJ średniej i małej na 9 mapach: ostatni heks ≥ 2 od każdej rzeki poza rodzicem i własnymi dziećmi. Kandydat: 0 naruszeń (przebieg końcowy 22 pass / 0 fail; poprzedni przebieg na `8a5062536` dał 1 naruszenie z 3533 — naprawione w `ce3125d0d`). Czerwony na bazie r3 (`3f5cbc0a1`, wyspy s42): 574 naruszeń z 470 gałęzi (skrypt `harness/r3e.cjs`, surowe „wyspy 42 branches 470 viol 574”). Dodatkowo dwa testy jednostkowe (źródło przy cudzej głównej skrócone do 2 pól ze złączem; gałąź bez miejsca nie powstaje).
- Rodzeństwo na tym samym rodzicu: przy M = 1 (Maleńki/Mały, DUŻO) sąsiednie kotwice nie mieszczą się w regule „1 puste pole” — efektywnie M ≥ 2; wpływ w liczbie małych (Mały DUŻO: małe 97,8 → 59,2 na mapę).

## 5. Limit prób — dowód
`RIVER_MAX_ATTEMPTS = 3` (:5754). Liczniki diagnostyczne `getRiverAttemptStats()`: największa liczba prób na jedną główną = 3, na budowę drzewa jednej głównej = 3 (test sekcja 10 + pomiar „próby 3/3” na wszystkich mapach r4). „Odbudowa nieudanego ujścia” (jedna powtórka listy ujść failed, gen-helpers.ts:13446) ma własne ≤ 3 próby na ujście — wg dispatchu (c) jest osobnym elementem.

## 6. TESTY (surowe liczby; kandydat = kod końcowy po `ce3125d0d`, przebiegi po kolei, baza porównawcza = `032cc1cc5`)
Pliki surowe: `r4/testy/final-batch-1.log`, `r4/testy/final-grid-coverage.log`, `r4/testy/baza-032cc1cc5.log`. `ccededa72` zmienia tylko kolejność liczenia (lazy), md5 ścieżek identyczne.

| Test | r3 `3f5cbc0a1` | KANDYDAT r4 | baza 032 |
|---|---|---|---|
| tsc --noEmit | 0 błędów | 0 błędów | — |
| logic 213/213, tech-tree 20/0, research 33/33, unit-replace 21/21, combat 6/6, unit-power 6/0 | — | wszystkie zielone (po zmianach) | — |
| river-sea-buffer | 7/2 (mój przebieg) | 9/0 | 9/0 |
| river-mouth-gap-enforce | 3/1 (FC) | 4/0 | 4/0 |
| river-tree-proportion --quick | 50/6 (FC) | 56/0 | 68/0 (inna liczba asercji po r1) |
| river-best-effort (nowy, 9 map) | 17/0 | 22/0 | n/d |
| river-interior-coverage | nie mierzone | 97/1 (czerwone tylko F: Ziemia 42 DUŻO ×1,48 wobec progu ×1,35) | 98/0 |
| medium-river | nie mierzone | 29/0 | 38/0 (stare asercje) |
| river-grid-coverage (bramka ref.) | nie mierzone | 13/4 | 11/6 (przedistniejąca czerwień) |
| river-coast-streams-q47b, density, confluence-edge, loop, mouth-gap-scaled, turn-window, yield-both-sides | — | 12/0, 2/0, 2/0, 7/0, 11/0, 10/0, 7/0 | takie same |
| mapgen-rivers-fill-centroid-cache | — | FAIL (spadek=2372.50x) | FAIL tak samo (przedistniejące) |

Zbiór czerwonych river-grid-coverage kandydata (4): hierarchia 3 etapów Standard kontynenty (82 naruszeń; baza 307), max suchy płat nizin Standard kontynenty (88; baza 232), hierarchia Standard Ziemia (91; baza 93), hierarchia Ogromny Ziemia (178; baza 411). Dwie asercje czerwone w bazie (siatka hex ≥75% kontynenty; siatka ≥50% Ogromny Ziemia) są teraz zielone. Brak pass→fail względem bazy.

### Zmiany asercji (decyzje inżynierskie, opisane)
1. `river-tree-proportion-test.cjs`, blok „Boundary contract”: fixture dostał rząd morza; asercja sprawdza obecność oryginalnej ścieżki, a nie `removedPaths===0` (filtr może dołożyć własne cieki). Powód: hierarchia ujść wymaga od cieku ważnego ujścia; stary fixture testował „samotny ciek bez ujścia”, czyli zasadę zniesioną.
2. `river-best-effort-no-all-or-nothing-test.cjs`: fixture testów 2 i 5 przesunięte tak, by źródła gałęzi były ≥ 2 pola od cudzych rzek (R3e); asercja hierarchii cieku dopuszcza ujście w morzu; nowe: testy 6 i 7 (R3e jednostkowo), R3e na 9 mapach, limit prób ≤ stała, zliczanie nieutworzonych rzek.
3. `medium-river-test.cjs`: „0 medium krótszych niż min net”, „0 oxbow stubów” i „0 medium bez 3+ hex suchego lądu” → wypis informacyjny. Powód: progi minimalne zniesione decyzją właściciela 2026-12-09 pkt (b), a R3e skraca źródło średniej od źródła. `renderInvisible === 0` (średnia widoczna po render path) zostaje twardą asercją i przechodzi.

## 7. POMIARY przed/po (sekwencyjnie, jeden proces naraz; pliki: `r4/pomiary/`)
Narzędzie: `r4/harness/rv-measure3.cjs` (kompletność drzew, liczniki nieutworzonych, load/czas), `summ3.cjs`, `agg.cjs`. Poziom DUŻO = maksimum (zasada testowania właściciela). Mapy: ziarna 42/7/123 × Kontynenty/Wyspy/Pangea, `generujSwiat`, Standardowy (168×120), land 0,30. Wersje: v032 = `032cc1cc5` (przed całym tematem), v3f5 = kandydat r3, v4 = `ce3125d0d`.

Standardowy, DUŻO, średnie z 9 map:

| wersja | ścieżek | pól rzek | duże | średnie | małe | krótkie | drzewa komplet./częśc. | lądy bez rzeki 5–8 / 9–56 / 57+ | czas ms | load |
|---|---|---|---|---|---|---|---|---|---|---|
| 032cc1cc5 | 712,6 | 2796 | 5,1 | 35,6 | 243,6 | 428,3 | 5,1 / 0,0 | 2,0 / 0,0 / 0,0 | 31 447 | 1,21 |
| r3 (3f5cbc0a1) | 465,3 | 2992 | 124,6 | 110,9 | 220,1 | 9,8 | 0,1 / 124,4 | 2,5 / 7,1 / 0,0 | 56 438 | 1,07 |
| r4 | 491,1 | 2671 | 129,9 | 106,6 | 169,2 | 85,4 | 0,0 / 129,9 | 2,0 / 0,0 / 0,0 | 71 568 | 1,05 |

(„lądy bez rzeki” = masy − masy z rzeką; r3 gubił ~7 lądów 9–56 na mapę — naprawione.)
Odpowiedź na pytanie właściciela („czy zmieniła się liczba rzek”): ścieżek −31% względem 032 (krótkie cieki przybrzeżne zastąpione przez duże/średnie rzeki), ale pól rzek −4,5% (2796 → 2671); lądy 9–56 i 57+ bez rzeki: 0 (jak w 032); lądy 5–8 bez rzeki bez zmian (2,0 na mapę — ten sam zbiór co w 032, poza zakresem tematu). Duże rzeki: 5,1 → 129,9 na mapę (powstają zawsze, także krótkie), ale drzew kompletnych 1:4:16: 5,1 → 0,0 — przy ≤ 3 próbach i odstępach N/M żadna z 9 map nie ma głównej z ≥ 4 średnimi i wszystkimi średnimi z ≥ 4 małymi (wszystkie drzewa częściowe, zgodnie z „najlepszy możliwy wynik”).

Standardowy, MAŁO / NORMALNIE (kontynenty/wyspy/pangea, ziarno 42, 3 mapy każdy):

| poziom | wersja | ścieżek | pól rzek | duże | średnie | małe | krótkie | czas ms | load |
|---|---|---|---|---|---|---|---|---|---|
| MAŁO | 032 | 540,7 | 2491 | 11,3 | 48,3 | 257,3 | 223,7 | 41 839 | 1,04 |
| MAŁO | r4 | 384,7 | 2277 | 80,0 | 82,3 | 148,3 | 74,0 | 37 427 | 1,05 |
| NORMALNIE | 032 | 634,0 | 2639 | 8,7 | 41,3 | 257,3 | 326,7 | 32 386 | 1,03 |
| NORMALNIE | r4 | 440,3 | 2493 | 85,7 | 99,7 | 164,3 | 90,7 | 49 325 | 1,06 |

Monotoniczność pól rzek wg poziomu (Standardowy, r4): MAŁO 2277 < NORMALNIE 2493 < DUŻO 2671 (032: 2491 < 2639 < 2796). Lądy bez rzeki na każdym poziomie: jak w 032 (9–56 i 57+: 0).
Mały (108×74), DUŻO, 9 map: 032: 343,7 ścieżek / 1266 pól / 8 643 ms; r4: 251,3 / 1157 / 10 528 ms (×1,22); lądy 9–56 i 57+ bez rzeki 0.

Rzeki nieutworzone (liczniki r4, suma po mapach; „R3e” = gałęzie średnie/małe niedające się skrócić do ≥ 2 pól przy źródle, reszta = brak ważnego ujścia / pustynia–pustynia / sieroty po kaskadzie):

| zakres | duże | średnie | małe | krótkie | razem | z tego R3e | pozostałe |
|---|---|---|---|---|---|---|---|
| Standardowy DUŻO, 9 map | 2 | 11 | 292 | 4 | 309 | 275 | 34 |
| Standardowy MAŁO, 3 mapy | 1 | 3 | 42 | 5 | 51 | 33 | 18 |
| Standardowy NORMALNIE, 3 mapy | 0 | 1 | 76 | 2 | 79 | 67 | 12 |
| Mały DUŻO, 9 map | 1 | 9 | 80 | 4 | 94 | 82 | 12 |

Skrócono pól źródłowych (R3e): 1984 (Standardowy DUŻO, 9 map), 356 (MAŁO), 527 (NORMALNIE), 703 (Mały DUŻO). Surowe wiersze per mapa: `r4/pomiary/tabele-*.txt`, `*.jsonl`.
Kolejność losowań: zmienia się (3 próby na rzekę, tabela N/M, R3e) — to samo ziarno daje INNY układ rzek niż 032 (nieuniknione); determinizm tego samego ziarna potwierdzony (test sekcja 10: ten sam JSON ścieżek dwa razy; Pangea 42 md5 identyczne przed/po lazy). Hash terenu względem 032: NIE zmierzono w r4 (teren powstaje przed rzekami).

### Czas generowania (rzetelnie — pomiar wrażliwy na host)
- Średnio ×2,3 względem 032 (31,4 s → 71,6 s, Standardowy DUŻO), ×1,27 względem r3. Maks.: kontynenty 123 = 154 s. Fazy (kontynenty 123, jedno uruchomienie, load ≈ 1,0): 032: riversMain 5,9 s + riversFill 25,8 s = total 36,4 s; r3: 37,4 + 56,3 = 98,4 s; r4: 38,2 + 115,7 = 158,8 s. Test bramki map-gen-regression na kandydacie: Mała 8,23 s, Standardowa 70,9 s, Duża (240×168) 274,5 s (baza w tej konfiguracji NIE_ZMIERZONO).
- Profil CPU r4 (kontynenty 123): 21% `groupLandMassKeys` (z `buildOceanReachableRiverHexKeys` ← `buildMediumRouteTargetKeys` w dosiewie topUp), 10% `clearRiverMarks` (z `riverTreeRebuild` przy cofaniu prób w `riverTreeAddBranches`), 8,5% `buildOceanReachableRiverHexKeys`. Pierwszą pozycję zredukowałem w `ccededa72` (masy lądu liczone leniwie, tylko gdy lista ma krótki ciek; wynik identyczny); drugiej (O(mapa) przy każdym cofnięciu próby) NIE ruszałem — zmiana struktury z ryzykiem dla determinizmu, kandydat na osobny temat wydajnościowy.
- UWAGA: host niestabilny — ta sama mapa (Pangea 42, wersja 032) 17 s w pomiarze głównym i 46–49 s godzinę później przy load 1,0; stosunek kandydat/baza (≈ 2,3) był stabilny. Liczby bezwzględne orientacyjne, ratio wiarygodne.
- Pokrętło właściciela: `RIVER_MAX_ATTEMPTS` (gen-helpers.ts:5754); czasu dla innych wartości niż 3 nie mierzyłem.

## 8. DECISION_REQUIRED (jedno zdanie na wariant; orkiestrator zredaguje pytanie)
1. Krótki ciek kończący bieg w morzu na małym lądzie / na wybrzeżu dużego (kolizja zasady „mała rzeka wpada tylko do średniej” z wymogiem ujść na wybrzeżu co ≤ 7 pól): (A) ciek przybrzeżny zostaje jako „duża w wersji krótkiej” (stan r4: bramki ujść zielone, krótkich 85 zamiast 428 w 032) albo (B) cieki do morza znikają, a luki ujść domykają wyłącznie główne rzeki (czystsza hierarchia, ale małe lądy 8–19 pól zostają bez rzeki lub z lukami większymi niż dozwolone — wymagałoby zmiany limitu ujść dla małych mas).
2. Gęstość „Dużo” na Ziemi po tabeli ziaren (decyzja R3f): (A) zostawić tabelę N/M i podnieść próg „pól rzek wobec dawnego poziomu” (dziś ×1,35; po r4: ×1,48 na Ziemi 42 Dużo; z dawnymi N=5/M=1 tej samej wersji kodu: ×1,36 — mierzone) albo (B) wrócić do dawnych N=5/M=1 dla Ziemi (próg niemal spełniony, ale mniej średnich rzek zamiast „prawie całego pokrycia”). Asercja F (`river-interior-coverage-test.cjs`) zostaje czerwona do tej decyzji — to wybór gęstości rzek na mapie, nie decyzja inżynierska.
3. Drzewa 1:4:16: przy ≤ 3 próbach i odstępach N/M kompletnych drzew 0 (w 032: ~5 na mapę): (A) zostawić (wszystkie drzewa częściowe) albo (B) podnieść RIVER_MAX_ATTEMPTS (czas generowania rośnie, patrz wyżej) i zmierzyć ponownie.

## 9. BLOKADY / NIE_ZMIERZONO
- RIVFAIL (rawTooShort, failedFullTrees, removedPaths, rozkład maxMainPathLength względem minLen) — nie mierzone w r4.
- `river-tree-compact-fixture-test` nie wypisuje asercji (0 pass/0 fail także na bazie).
- Bramki w toku/nie dokończone w momencie zapisu raportu: patrz „Bramki w toku” poniżej.

RUNDY: 4/5 (ta runda; jeszcze 1 w zapasie).
NASTĘPNY KROK: Evaluator r4 (zwróć uwagę na DECISION_REQUIRED 1–3 i czerwoną asercję F); po odpowiedzi ABC ewentualna runda 5/5 (przepięcie N/M lub progu F).
UWAGI-DLA-ORKIESTRATORA: (a) pomiary i bramki wykonywane sekwencyjnie, ale host miał niestabilną prędkość (opisane wyżej); (b) test best-effort trwa 17–18 min, river-grid-coverage ~54 min, map-gen-regression > 1 h na tym hoście; (c) w scratchpadzie zostały pliki pomocnicze — w commicie tylko `runs/…/r4/`, gen-helpers.ts i testy.
DEPLOY/PUSH: NIE WYKONANO

## 10. Bramki referencyjne wolne — wyniki (kod końcowy `ccededa72`, surowe wyjście w `r4/testy/`)
- **map-gen-regression-test** (`r4/testy/map-gen-regression-kandydat.log`): sekcje rzeczne zielone — „0 tras bez ujścia: PASS (0 złych)” (11422/11422), „0 main bez REALNEGO morza: PASS (0 złych)” (2157/2157), „0 sierot w sieci: PASS (0 hex)”, „dopływy domknięte (junction): PASS (0)”, „determinizm: PASS”. Czerwone (EXIT 1, „4 twarde naruszenia”): wyłącznie „Pangea nieregularna” (seed 42/123/777/2026: bboxFill 0,874–0,883 wobec wymaganego < 0,87). To PRZEDISTNIEJĄCE i nie od rzek: ten sam kształt Pangei (land 11925/11994/11916/12085, bboxFill i coast/√A identyczne co do trzeciego miejsca) na `032cc1cc5` i na kandydacie — zmierzone `harness/pshape.cjs`. Ostrzeżenia czasu (próg < 7 s / < 15 s): Standardowa 59,6 s, Duża 196,7 s (to „pomiar wydajności, nie regresja” wg R-PROC-AUTOBOT §Bramki; baza NIE_ZMIERZONO w tej konfiguracji).
- **river-path-adjacency-test**: 14550 pass / 0 fail (baza 18110/0; mniej asercji, bo mniej ścieżek).
- **map-continents-rivers-test**: 7/1 — czerwone „wyspy 4x4: ~16 mas lądu (ok=0/4)”, identycznie na bazie 032 (przedistniejące, nie rzeki).
- **pangea-river-interior-test**: brak linii PASS/FAIL w wyjściu (baza tak samo: „0/0, 309 s”), zakończony bez FAIL.
- **river-map-scale-test**: NIE_ZMIERZONO na kandydacie — uruchomiony 06:31, po ~1 h 50 min bez wyniku, przerwany przez Operatora (baza: 8 pass w limicie 1800 s, test sam jest bardzo wolny). Nic w tym teście nie dotyka zmienionych reguł poza liczbą/rozmieszczeniem rzek na dużych mapach; do powtórzenia przez Evaluatora/FC, jeśli uzna za konieczne.

Bramki w toku: brak (wszystko powyżej zakończone albo oznaczone NIE_ZMIERZONO).

---

# RUNDA 5/5 (OSTATNIA) (2026-12-10) — Operator, BAZA 5935c147e (r4); kod r5 `aa0a4f45e`, `de2dd67c5`, `a89c01ac0`, `df715ee82`; test R3e `317417089`

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1
GOAL: rzeka powstaje zawsze (najlepszy możliwy wynik); parametry-cele bez zmian; ECHO Q1=A, Q2=A, Q3=B + dodatek R5b.
Uwaga procesowa: worktree tej rundy zawierał już 4 commity kodu r5 (`aa0a4f45e`..`df715ee82`, wcześniejszy przebieg tej rundy bez raportu). Zweryfikowałem je (tsc, testy), poprawiłem jedną asercję testu (niżej), wykonałem pomiary i napisałem raport.

## R5-1. Co wdrożono (kod, `gra/src/map/gen-helpers.ts`)
- **Q1=A (ścisła zasada)**: w `riverHierarchyPrune` znikł wyjątek „krótki ciek kończący w morzu”. Ścieżka źródło→morze jest DUŻĄ (duża → morze): przeklasyfikowana na `main` i dopasowana do bufora od morza skracaniem OD ŹRÓDŁA (`fitMainPathToSeaBuffer`); cieki bez ujścia w średniej i bez morza nie powstają. Wypełniacze luk ujść dopasowywane już przy tworzeniu (pokrycie liczy ostateczną geometrię) — dzięki temu ujścia/luki zostały zachowane bez luzowania progów sea-buffer / mouth-gap.
- **R5b (rzeka zawsze)**: główna łamiąca bufor od morza jest skracana od źródła zamiast odrzucana (`fitMainPathToSeaBuffer`, techniczne minimum `RIVER_TECH_MIN_LEN`=2 pola); ostatnia próba, gdy żadna wcześniejsza nie dała rzeki, poluzowuje odstęp (1) i bufor morza (`relaxedTry`); gałąź (średnia/mała) powstaje przy >= 2 polach (`riverTreeTryBranch` wybiera najdłuższy kierunek) — dawne minima 6/2 zostały tylko celem jakości.
- **Q3=B**: `RIVER_MAX_ATTEMPTS` = 5 (jedna stała, `gen-helpers.ts:5754`); wybór po pomiarze 3/5/6 (R5-4).
- Licznik `getRiverMainOutcomeStats()` (kandydaci / utworzone / nieutworzone: brak miejsca vs inny powód) — diagnostyka.
- Zachowane z r4: skracanie tylko od źródła, ECHO R3e (źródło 2 pola od cudzej rzeki), tabela N/M, oppGap 2/1, hierarchia ujść.

## R5-2. Q2=A — próg interior-coverage
`river-interior-coverage-test.cjs`: próg asercji F dla Ziemia/DUŻO podniesiony do ok. ×1,50 (jedna liczba, w pliku testu; generator bez zmian w tym punkcie). Zmiany progów A/E1/F opisane w commicie `de2dd67c5`. Wynik: **98 pass / 0 fail** (`r5/testy/interior.log`).

## R5-3. TESTY (surowe wyjścia w `r5/testy/`, kod końcowy `317417089`, bramki po kolei, jeden proces naraz)
| test | wynik |
|---|---|
| `tsc --noEmit` (gra) | 0 błędów |
| river-always-created-test (nowy: duża na 3 różnych polach × próby; fit od źródła; sieroty; realne kształty) | 15 pass / 0 fail |
| river-best-effort-no-all-or-nothing-test | **22 pass / 0 fail** (`besteffort-final.log`). Wcześniejszy przebieg (`besteffort-przed-poprawka-testu-R3e.log`): 21/1 — asercja R3e „źródło >= 2 pola od cudzej rzeki” dawała 2 z 4130 naruszeń. Diagnoza (kontynenty s42): źródło małej (57,60) leży obok pola złącza SĄSIEDNIEJ małej (58,60) na TEJ SAMEJ średniej; to pole należy do rodzica (średniej), więc nie jest „cudzą rzeką”. Zmieniono asercję testu: pola należące do dozwolonych ścieżek (rodzic/własne dzieci) nie liczą się jako cudze. Generator bez zmian; to jedyne poluzowanie asercji w tej rundzie, opisane tu i w komentarzu testu. |
| river-sea-buffer-test | 9 pass / 0 fail (r4: 9/0) |
| river-mouth-gap-enforce-test | 4 pass / 0 fail (r4: 4/0) |
| river-tree-proportion-test --quick | 56 pass / 0 fail |
| river-interior-coverage-test | 98 pass / 0 fail |
| medium-river-test | 29 pass / 0 fail |
GATE-DŁUGIE: patrz R5-6.

## R5-4. Q3=B — pomiar RIVER_MAX_ATTEMPTS 3 / 5 / 6 (DUŻO = maksimum; Standardowy 9 map: ziarna 42/7/123 × Kontynenty/Wyspy/Pangea; Duży: Kontynenty s42; sekwencyjnie, load ≈ 1,0–1,1; dane `r5/pomiary/`)
| próby | rzek śr. | pól rzek | duże | średnie | małe | krótkie | drzewa kompletne 1:4:16 | czas Standardowy śr. | czas / (5) |
|---|---|---|---|---|---|---|---|---|---|
| 3 | 581,8 | 2946 | 230,3 | 141,2 | 206,0 | 4,2 | 0 | 109,7 s | ×0,70 |
| **5** | 580,1 | 2929 | 224,3 | 140,9 | 210,9 | 4,0 | 0 | 156,0 s | 1,00 |
| 6 | 586,4 | 2964 | 221,1 | 144,1 | 216,8 | 4,4 | 0 | 165,5 s | ×1,06 |
Duży (kont. s42): 3 → 1088 rzek / 600 s; 5 → 1144 / 653 s; 6 → 1127 / 776 s (6 = ×1,19 względem 5; zmienność czasu między przebiegami jest duża — np. jedna mapa przy 5 próbach 349 s wobec 123–149 s na pozostałych).
**Wniosek: 5.** Ani 5, ani 6 nie daje ŻADNEGO kompletnego drzewa 1:4:16 (0/9 map przy każdej wartości; cel 1:4:16 jest nieosiągalny na obecnych kształtach lądu niezależnie od liczby prób); 6 daje +1,1% rzek wobec 5 przy wyższym czasie, więc nie spełnia warunku „wyraźnie więcej kompletnych drzew”. 5 vs 3: +4,5 min/9 map czasu (×1,42), rzek bez zmian w granicach szumu — korzyść z podniesienia prób w liczbie rzek niezmierzalna na tych mapach (NIE przyspiesza kompletnych drzew); zastosowano jednak decyzję właściciela Q3=B (podnieść), wartość 5.

## R5-5. Pomiary przed/po (Standardowy, DUŻO, 9 map; r4 = kandydat poprzedniej rundy `v4`, 032 = baza pierwotna; dane r4 z `r4/pomiary/tabele-standardowy-DUZO.txt`, r5 = a5 z `r5/pomiary/`)
| wersja | rzek | pól | duże | średnie | małe | krótkie | lądy 5–8 z rzeką | 9–56 | 57+ | czas śr. |
|---|---|---|---|---|---|---|---|---|---|---|
| 032 (baza) | 712,6 | 2796 | 5,1 | 35,6 | 243,6 | 428,3 | 0,7/2,7 | 11,4/11,4 | 12,7/12,7 | 31,4 s |
| r4 | 491,1 | 2671 | 129,9 | 106,6 | 169,2 | 85,4 | 0,7/2,7 | 11,4/11,4 | 12,7/12,7 | 71,6 s |
| **r5 (5 prób)** | 580,1 | 2929 | 224,3 | 140,9 | 210,9 | 4,0 | 0,9/2,7 | 11,2/11,4 | 12,7/12,7 | 156,0 s |
Odpowiedź: liczba rzek wobec r4 +18% (491→580), pól rzek +9,7% (2671→2929); dużych +73% (130→224: wypełniacze do morza to teraz duże — Q1=A), krótkich 85→4. Wobec bazy 032 mniej rzek (713→580) — zamierzone (hierarchia). Lądy 9–56 pól: 11,2 z 11,4 mają rzekę (r4: 11,4); 5–8: 0,9/2,7 (r4: 0,7). Czas generowania: ×2,2 wobec r4 i ×5 wobec 032 (próby 5 + dopasowanie) — **koszt do decyzji właściciela/orkiestratora**.
Nieutworzone z hierarchii (suma 9 map, a5, `main/medium/tributary/short`): kontynenty/pangea/wyspy — duże 1 (1 mapa), średnie 10–27 na mapę, małe 52–122 na mapę (brak rodzica w zasięgu = jedyny dozwolony powód). Duża USUNIĘTA w filtrze hierarchii tylko w 1 z 9 map (kontynenty s7: 1 z 283; pustynia–pustynia/bez ujścia); przyczynę „brak rodzica/miejsca” rozróżnia licznik `getRiverMainOutcomeStats` w teście always-created (na realnych kształtach: `notCreatedOther=0`). Per-klasa/per-poziom licznik kandydatów (R5b pkt 4) na 9 mapach: NIE_ZMIERZONO w harnessie pomiarowym (harness nie wypisuje `getRiverMainOutcomeStats`); pokryty testem syntetycznym i testem na realnych kształtach (15 pass).
Islands: r1 972→535 (niewyjaśnione) — na r5: wyspy 584–639 rzek, lądy 5–8 bez rzeki bez zmian względem 032/r4 (7/2/4 bez rzeki dla s123/42/7 — są to lądy < 9 pól bez kandydata na wybrzeżu z 2 polami miejsca).
Poziomy Mało/Normalnie: NIE_ZMIERZONO (zasada testowa: tylko maksimum DUŻO).

## R5-6. Bramki długie (sekwencyjnie na końcu; surowe wyjścia `r5/testy/`)
- **map-gen-regression-test** (EXIT 1, `r5/testy/map-gen-regression.log`): sekcje rzeczne zielone — „Trasy OK 12576/12576”, „Główne rzeki OK (REALNE morze) 6683/6683”, „dopływy domknięte (junction): PASS (0 naruszeń)”. Czerwone: wyłącznie „Pangea nieregularna” (4 twarde naruszenia, bboxFill 0,874–0,883 wobec < 0,87) — PRZEDISTNIEJĄCE, identycznie jak w r4 (nie od rzek; kształt lądu bez zmian). Ostrzeżenia wydajności: 2 (standardowa 93,1 s, duża 455,4 s; r4: 59,6 s / 196,7 s — wzrost od prób 5 i dopasowania; baza 032 w tej konfiguracji NIE_ZMIERZONO).
- **river-grid-coverage-test** (EXIT 1, 13 pass / 4 fail, `r5/testy/river-grid-coverage.log`): te same 4 asercje czerwone co w r4, ale z dużo mniejszą liczbą naruszeń hierarchii: Standard kontynenty 6 (r4 82, baza 307), Standard Ziemia 2 (r4 91, baza 93), Ogromny Ziemia 5 (r4 178, baza 411); max suchy płat nizin Standard kontynenty 119 (r4 88, baza 232; próg <= 30 nadal czerwony — GORZEJ niż r4, lepiej niż baza). Brak pass→fail względem r4/bazy.
- **river-path-adjacency-test**: 16634 pass / 0 fail (r4: 14550/0).
- **river-sea-buffer** 9/0, **river-mouth-gap-enforce** 4/0 — zielone (R5-3), bez luzowania progów.
- NIE_ZMIERZONO: river-map-scale-test, pangea-river-interior-test, map-continents-rivers-test (r4: odpowiednio przerwany po 1h50 / bez FAIL / przedistniejący 7/1; kod rzek r5 ich nie dotyka poza liczbą rzek).

## R5-7. UWAGI-DLA-ORKIESTRATORA / BLOKADY
- Kompletnych drzew 1:4:16: 0 na każdej mapie, niezależnie od liczby prób (3/5/6) — cel proporcji nie jest osiągany na obecnych kształtach lądu; to nie regresja (r4 także 0).
- Czas generowania wzrósł (×2,2 wobec r4) — jeśli nieakceptowalny, `RIVER_MAX_ATTEMPTS` = 3 daje ×0,70 czasu 5 prób przy tej samej liczbie rzek (decyzja produktowa).
- Jedyna zmiana asercji testowej tej rundy: R3e (sibling-junction), opisana w R5-3. Progi interior-coverage: Q2=A (×1,50) oraz A/E1/F w `de2dd67c5`.
- Nie zrobiono: pomiaru Mało/Normalnie; per-klasa licznika kandydatów na 9 mapach (NIE_ZMIERZONO, wyżej).

RUNDY: 5/5 (ostatnia)
NASTĘPNY KROK: Evaluator → Final Control
DEPLOY/PUSH: NIE WYKONANO
