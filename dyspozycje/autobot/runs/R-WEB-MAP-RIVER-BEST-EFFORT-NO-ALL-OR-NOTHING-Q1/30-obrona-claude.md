# R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (generator rzek, wersja webowa)
TEMAT: R-WEB-MAP-RIVER-BEST-EFFORT-NO-ALL-OR-NOTHING-Q1 (tag RIVBEST)
GOAL: zlikwidowanie zasady „wszystko albo nic” w generatorze rzek; parametry bez zmian (cele); gdy cel nieosiągalny, zostaje najlepszy możliwy wynik i rzeka powstaje.
BAZA: origin/main `032cc1cc5084c91d902ad5e943fb74f57e6dbb18`. KANDYDAT r1: `54c5ea98c`. Czubek tej pracy: patrz pole `sha` w StructuredOutput (commit na gałęzi detached od `54c5ea98c`).

## Zmiany w tej rundzie (allowlista zachowana)

- `gra/src/map/gen-helpers.ts` (`generateRivers`, etap krótkich cieków, ~l.12900): zajęte pole na początku (źródle) krótkiej rzeki → przycięcie od strony źródła, ujście przy morzu zostaje; zamiast odrzucenia całej rzeki. Brak zmian w `rand()`, parametrach i progach.
- `gra/tools/river-best-effort-no-all-or-nothing-test.cjs`: dodany eksport `generateRivers` i dwie asercje na poziomie generatora (poziom DUŻO, wyspa 10×10 na planszy 14×14): (a) główna powstaje, (b) ten sam ziarno → identyczny wynik.
- Brak zmian w `newGameMapDefaults.ts`, `data/*.json`, `WERSJE.md`, `gra-robocza/`, `rust-port/`.

## Odpowiedzi na zarzuty Evaluatora (commit 5a749180e)

1. PRZYJMUJĘ (naprawione). Test filtra nie dowodził generatora. Dodano test generatora. Dowód:
   - baza 032cc1cc5: `river-best-effort-no-all-or-nothing-test.cjs` = **2 pass / 6 fail** (w tym „wyspa 10×10 na 14×14: main=0”);
   - kandydat (ta runda): **8 pass / 0 fail** (główna: main=2 na tej samej wyspie);
   - mutacja (w kopii poza repo: wszystkie `shortPass = true; attempts = 0; failed.clear();` zastąpione `break;`): **7 pass / 1 fail** — test wykrywa wyłączenie przebiegu skróconego.
2. CZĘŚCIOWO ODRZUCAM i CZĘŚCIOWO PRZYJMUJĘ.
   - Poziom Mało: ODRZUCAM z dowodem: zasada testowania właściciela (2026-11-26) mówi „innych poziomów nie trzeba mierzyć”; pomiar wykonano na poziomie maksymalnym (DUŻO).
   - Diagnostyka RIVFAIL (rawTooShort, failedFullTrees, removedPaths, dosiew, maxMainPathLength vs minLen) oraz podział kompletne/częściowe drzewa: PRZYJMUJĘ jako NIE_ZMIERZONO w tej rundzie. Nie wykonano; hipoteza centralna pozostaje nierozstrzygnięta.
3. PRZYJMUJĘ jako NIE_ZMIERZONO. Spadek krótkich cieków na Wyspach (954→184 w raporcie r1) nie został zbadany przyczynowo. Pomiar kandydata z tą rundą (poniżej) daje te same liczby co raport r1, więc spadek jest powtarzalny, a przyczyna nieznana.
4. PRZYJMUJĘ jako fakt i BLOKADĘ dla właściciela. Czas generowania wzrósł (raport r1: Standardowy DUŻO 45→110 s). Nie optymalizowano w tej rundzie. Decyzja: akceptacja kosztu czasu albo osobny temat optymalizacji.
5. PRZYJMUJĘ (naprawione częściowo, dowód pomiarowy). Bramka „Generator mapy” na BAZIE 032cc1cc5 uruchomiona w całości: **EXIT=1, 4 FAIL** (`masy=1 dom=1.000 bboxFill=0.883/0.881/0.876/0.874`, `coast/√A=4.130/4.219/4.122/4.148`, `poprawność generatora: FAIL (4 twardych naruszeń)`). Te same cztery FAIL-e co na kandydacie — przedistniejące (potwierdzone uruchomieniem bazy, nie tylko równością hashLand). Log: `/tmp/claude-0/s/280692961569/scratchpad/rivbest/gates/mapgen-base.log`. Pełnej bramki mapgen NIE powtórzono na kandydacie z poprawką punktu 5 (≈1 h); patrz NIE_ZMIERZONO niżej.
6. PRZYJMUJĘ (częściowo zrealizowane). Punkt (5) dispatchu: „krótkie cieki: za długi / zajęte pole → skrócenie zamiast odrzucenia”. Przypadek „za długi” był już obsłużony w kodzie przed tą rundą (`keys.slice(keys.length - coverMaxLen)`). Dołożono przycięcie „zajęte pole”. Pozostaje odrzucanie w ścieżce ujść (`reject('occupied')` w bloku mouth-gap, ~l.12800), które nie zostało zmienione — NIE_ZMIERZONO skutku.
7. PRZYJMUJĘ (naprawione). Determinizm przebiegu skróconego: test generatora (ten sam ziarno → identyczny wynik, `JSON.stringify` wyniku) = PASS na kandydacie. Dodatkowo mapgen A=B (r1) PASS.
8. ODRZUCAM z cytatem. Dispatch (00-dispatch.md, pkt ZADANIE) mówi, że końcowy filtr „MOŻE usuwać tylko to, co strukturalnie błędne (sieroty bez rodzica, duplikaty)”. To uprawnienie, nie wymóg. Nie ma w dispatchu zadania usuwania duplikatów. Zmiana wagi niskiej (zgodnie z oceną Evaluatora).

## Pomiary (DUŻO = poziom maksymalny; Standardowy; ziarna 42/7/123; typy kontynenty/wyspy/pangea)

Harness: `dyspozycje/autobot/runs/R-WEB-MAP-RIVER-PARAMS-FULL-SPEC-BY-LEVEL-AND-FIX-CONCLUSIONS-Q1/pomiary/harness/rv-measure2.cjs` (z gałęzi dispatchu), kopia kodu poza repo (`/tmp/claude-0/s/280692961569/scratchpad/rivbest/new/gra`).

Kandydat z poprawką punktu 5 (ta runda), 9 map (średnia z 3 ziaren):

| typ | ścieżek | pól | główne | średnie | małe | krótkie |
|---|---|---|---|---|---|---|
| kontynenty | 682.7 | 3751 | 123.0 | 112.3 | 352.0 | 95.3 |
| wyspy | 535.0 | 3101 | 144.7 | 107.0 | 99.0 | 184.3 |
| pangea | 691.0 | 3843 | 57.3 | 103.7 | 528.0 | 2.0 |

Porównanie: te liczby są IDENTYCZNE z tabelą „po” raportu r1 (kandydat 54c5ea98c, DUŻO Standardowy). Wniosek: poprawka punktu 5 nie zmieniła żadnej z 9 map (zajęte-pole-przy-źródle nie wystąpiło lub nie zmieniło wyniku); pomiar jest powtarzalny. Czas (94–97 s na mapę) nieporównywalny z r1 — pomiar równoległy z bramką mapgen.

Pomiar „przed” (baza) dla tej rundy: NIE_ZMIERZONO ponownie; użyto tabeli „przed” z raportu r1 (ta sama harness, te same ziarna).

## Bramki (kandydat z poprawką; uruchomione w `gra/`)

- `npx tsc --noEmit`: **0 błędów**.
- `tools/river-best-effort-no-all-or-nothing-test.cjs`: **8 pass / 0 fail** (baza: 2/6).
- `tools/river-tree-proportion-test.cjs --quick`: **56 pass / 0 fail**.
- `tools/river-sea-buffer-test.cjs`: **9 pass / 0 fail**.
- `tools/river-mouth-gap-enforce-test.cjs`: **4 pass / 0 fail**.
- `tools/logic-test.cjs`: **LOGIC OK (213/213)**.
- `tools/tech-tree-test.cjs`: **20 pass, 0 fail**.
- `tools/research-test.cjs`: **PASSED 33 / FAILED 0**.
- `tools/unit-replace-test.cjs`: **21/21**.
- `tools/combat-test.cjs`: **COMBAT TEST 6/6 pass**.
- `tools/unit-power-test.cjs`: **6 pass, 0 fail**.
- `tools/river-grid-coverage-test.cjs`: kandydat z poprawką **13 pass / 4 fail**: Std kontynenty hierarchia 105; Std kontynenty płat ≤30 103; Std Ziemia hierarchia 77; **Ogromny Ziemia hierarchia 194** (nowe w tabeli z pełnego wyjścia).
  - baza 032cc1cc5 (pełne wyjście): **11 pass / 6 fail**: Std kont. hierarchia 307; Std kont. siatka 5/7; Std kont. płat 232; Std Ziemia hierarchia 93; **Ogromny Ziemia hierarchia 411**; plus jedna dodatkowa linia FAIL (w logu `gridcov-base.log`).
  - Kandydat nie pogarsza względem bazy (4 < 6 FAIL-i; każda linia hierarchii spadła).
  - Uwaga: raport r1 podawał 3 FAIL-e kandydata; pełne wyjście pokazuje 4 (dodana linia Ogromny). Różnica wynika z tego, że r1 nie wypisał wszystkich linii.
- `tools/map-gen-regression-test.cjs` na BAZIE 032cc1cc5: **EXIT=1, 4 FAIL** (4× `masy=1 nieregularny obrys`), `poprawność generatora: FAIL (4 twardych naruszeń)`; sekcje rzek: „Główne rzeki OK 144/144”, „0 sierot”, „dopływy z junction PASS”, „determinizm PASS”, „spawn chat PASS”. AC czasowe: standard 34.6 s WARN, duża 111.4 s WARN (na bazie, pod obciążeniem równoległego pomiaru).

## Mutacja pokrycia testem

- Mutant (przebieg skrócony wyłączony w kopii): `river-best-effort-no-all-or-nothing-test` = **7 pass / 1 fail** (test generatora wykrywa).

## NIE_ZMIERZONO (jawnie)

- Diagnostyka RIVFAIL (rawTooShort, failedFullTrees, removedPaths, dosiew, maxMainPathLength vs minLen) i podział kompletne/częściowe drzewa.
- Przyczyna spadku krótkich cieków na Wyspach.
- Pełna bramka mapgen na kandydacie z poprawką punktu 5 (dotychczasowy wynik kandydata 54c5ea98c: EXIT=1, te same 4 FAIL-e pangea).
- Linia `Ogromny Ziemia hierarchia` na bazie vs przed poprawką punktu 5 (`gridcov-prehead.log` w trakcie w chwili pisania raportu; po zakończeniu: `/tmp/claude-0/s/280692961569/scratchpad/rivbest/gates/gridcov-prehead.log`). Wynik 194 kandydata z poprawką jest zmierzony; wpływu poprawki na tę linię nie rozstrzygnięto.
- Czas generowania po poprawce (nieporównywalny z r1 z powodu równoległego obciążenia).

## BLOKADY

- Brak blokad kodowych. Ryzyka: wzrost czasu generowania (ok. 1,3–2,7× wg r1) — decyzja właściciela; spadek krótkich cieków na Wyspach bez przyczyny; bramka „Generator mapy” czerwona także na bazie (przedistniejące 4 FAIL-e kształtu lądu pangea).
- Brak commit/push na main; brak deployu; brak merge.

## RUNDY

2/5 (obrona, Operator HAIKU). Zarzuty 1, 5 (częściowo), 6 (częściowo), 7 zrealizowane z dowodem; 2, 3, 4 pozostają jako NIE_ZMIERZONO/blokada; 8 odrzucony z cytatem.

## NASTĘPNY KROK

Evaluator (SONNET) weryfikuje: test generatora (baza 2/6, kandydat 8/0, mutant 7/1); poprawkę punktu 5 (pomiar identyczny z r1); decyzje dla właściciela: czas generowania (blokada), pozostałe NIE_ZMIERZONO. Ewentualnie osobny temat: diagnostyka RIVFAIL i przyczyna spadku krótkich cieków.

DEPLOY/PUSH: NIE WYKONANO
