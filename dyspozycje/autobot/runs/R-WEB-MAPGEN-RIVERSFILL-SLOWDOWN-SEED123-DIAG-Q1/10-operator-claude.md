# R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1
GOAL: ustalić, dlaczego riversFill na kandydacie 86932f8fd (poprawka determinizmu) jest 10–20× wolniejszy na ziarnie 123 (ziemia, rzeki medium), czy to skutek samej poprawki (A) czy latentna patologia generatora (B); zaproponować/zaimplementować minimalną poprawkę.
ZMIANY/COMMIT: brak zmian kodu gry (gra/src, gra/data nietknięte). Dodano wyłącznie `dyspozycje/autobot/runs/R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1/` (raport + evidence/). Commit tego katalogu w tej rundzie.
DEPLOY/PUSH: NIE WYKONANO

## 1. Wynik w jednym zdaniu

Wolny riversFill nie jest błędem tylko kandydata: to latentna patologia (B) w `enforceMaxDryLowlandPatches` (gen-helpers.ts). Gdy na danym ziarnie zostaje nierozwiązywalna za duża sucha łata lądu (>25 heksów), funkcja przy każdym z ~60–70 wywołań ponawia tę samą nieudaną próbę, a każda próba kosztuje ~40 pełnych skanów mapy. Poprawka A (zmiana strumienia rand) tylko przesunęła świat ziarna 123 w ten stan; na bazie ziarno 9 (ziemia) wpada w ten sam stan i trwa 178 s.

## 2. Odtworzenie (ziemia@123, medium, Standardowy, trudność normal)

Narzędzie: wywołanie `generujSwiat(123, standardowy, 'ziemia', {rivers:'medium', forest/desert/relief:'medium', ...})` bundlowane esbuildem w node (bez przeglądarki). Pomiar z `mapGenTimings.riversFill`. Driver: `evidence/drv-timing.cjs`. Narzędzie `map-gen-regression-sections.cjs` nie istnieje w drzewie tego worktree (jest tylko `map-gen-regression-test.cjs`), użyto własnego drivera.

| build | riversFill ms | riversMain ms | hash mapy (md5 12 znaków) |
|---|---|---|---|
| baza dc4149b70 | 14 358 (2. przebieg 15 133 / 14 591) | 23 465 | 80f3333c7e9d |
| kandydat 86932f8fd | 278 126 (2. przebieg 288 576; 265 851; 282 561) | 23 462 | 21c433638885 |

Hash kandydata identyczny w kolejnych przebiegach (A=B deterministyczne w obrębie builda). Zmierzony stosunek ≈ 19× (mediana bazy z 20 ziaren na ziemi: 13 590 ms).

## 3. Profil (node --cpu-prof, kandydat, ziemia@123)

Całkowity czas próbkowany 319 s. Gorące miejsca (self-time):

- collectRiverHexKeys (gen-helpers.ts ~8715): 36,5% — pełny przegląd `Object.entries(hexes)`.
- buildOceanReachableRiverHexKeys (~8743): 13,1% — BFS po całej sieci rzek przy każdym wywołaniu.
- pozostałe: parseHexKey 6,9%, nearestRiverHexDistance 6,0%, aStarRiverToTarget 5,7%, buildMediumRouteTargetKeys 4,7%, GC 4,4%.

Łańcuch wywołań (`evidence/profile-callers-collectRiverHexKeys.txt`): 113,5 s z 116 s przechodzi przez
`buildOceanReachableRiverHexKeys <- buildMediumRouteTargetKeys (8225) <- buildGridRouteCandidates (7048) <- tryPlaceGridSource (10100)`.

Wywołania `tryPlaceGridSource` (`evidence/profile-callers-tryPlaceGridSource.txt`, 245 s z 319 s):
- `tryForceRiverThroughDryPatch (10978)` ← `fillDryLowlandPatches` ← `enforceMaxDryLowlandPatches (11086)` ← `ensureRiverGridAndProximity` — 165 s,
- ta sama ścieżka z `topUpRiverGridCoverageBody` — 32 s + 25 s,
- `trySubdivideDryPatch` ← `enforceMaxDryLowlandPatches` — 14 s.

## 4. Liczniki wywołań (instrumentowane kopie; kod gry nietknięty)

Instrumentacja: `evidence/mkcnt-instrument.cjs` (liczniki w kopii src). Rundy: `evidence/mktrace.cjs`.

| licznik | baza ziemia@123 | kandydat ziemia@123 | baza ziemia@9 | czytelność |
|---|---|---|---|---|
| enforceMaxDryLowlandPatches (wywołania) | 33 | 68 | 68 | — |
| iteracje pętli rund (`round`) | 1 | 53 | 50 | główna różnica |
| przebiegi fillDryLowlandPatches (`pass`) | 61 | 149 | 139 | — |
| tryForceRiverThroughDryPatch | 49 | 412 | 301 | — |
| tryPlaceGridSource = buildMediumRouteTargetKeys (pełny BFS) | 643 | 14 810 | 10 225 | koszt ≈ 18 ms/wywołanie |

Ślad rund (`evidence/trace-cand-ziemia-123-enforce-rounds.json`): w pierwszym wywołaniu enforce duża łata maleje 61→60→58→56→54→50 heksów (postęp legalny, 5 rund z `anySuccess`). Od wywołania 2 do 68 ta sama łata (50 heksów, `over:1`) pozostaje nietknięta, `anySuccess=false`, mimo to za każdym razem wykonywana jest pełna próba `tryForceRiverThroughDryPatch` (40 kandydatów × pełny BFS).

Ślad bazy na ziemia@9 (`evidence/trace-base-ziemia-9-enforce-rounds.json`): identyczny wzorzec — łata 36 heksów (`over:1`) nietknięta w 58 wywołaniach enforce, `tpg=10 225`, riversFill 169 s (w skanie 178 s).

## 5. Rozstrzygnięcie A/B (skan ≥20 ziaren)

Skan: 20 ziaren (42, 123, 777, 7, 2026, 1–6, 8–16) × typy ziemia i kontynenty; Standardowy; rzeki medium; ta sama trudność normal. Baza i kandydat, 40 przebiegów każdy. Surowe dane: `evidence/scan-base-ziemia-kontynenty-20seeds.jsonl`, `evidence/scan-cand-ziemia-kontynenty-20seeds.jsonl`.

Mediany riversFill: ziemia — baza 13 590 ms, kandydat 17 451 ms; kontynenty — baza 30 503 ms, kandydat 29 496 ms.

Ziarna > 5× mediana bazy:
- BAZA: ziemia@9 = 177 754 ms (13,1× — patologia obecna na bazie, B). Ziemia@8 = 2,3×, kontynenty@16 = 1,2×, brak innych >5×.
- KANDYDAT: ziemia@123 = 271 228 ms (20,0×); kontynenty@123 = 525 167 ms (17,2×). Pozostałe ziarna kandydata ≤ 3,8× mediany bazy danego typu (najwyższe: ziemia@15 = 3,8×, ziemia@6 = 3,7×, kontynenty@5..16 ≤ 1,9× mediany, zob. tabelę surową w `evidence/scan-*.jsonl`).

Uwaga o porównaniu: w skrypcie stosunek kandydat/baza dla tej samej pary ziarno-typ (np. ziemia@9: baza 177 s, kandydat 44 s) pokazuje, że poprawka nie tworzy wolnej ścieżki, tylko przesuwa, które ziarna w nią wpadają.

Rozstrzygnięcie: **B z udziałem A (wyzwalacz).** Mechanizm (nieograniczone ponawianie nieudanej próby łaty w enforceMaxDryLowlandPatches, koszt O(N) na próbę) występuje na bazie (ziemia@9, 13× mediany). Zmiana strumienia rand przez SEED1ND (A) przesuwa świat ziarna 123 do stanu, w którym ta łata się pojawia — świat jest równie prawidłowy, ale trafia w latentną ścieżkę (kontynenty@123 na kandydacie: 17×, również wyzwolona przez zmianę świata). Poprawka A nie jest przyczyną samą w sobie.

## 6. Kod zmieniony?

NIE. Przyczyna jest jednoznaczna co do mechanizmu, ale poprawka wymaga zmiany strumienia rand (liczba wywołań ctx.rand w ścieżce łat) i tym samym zmiany map wszystkich ziaren. Spełnienie kryteriów zmiany kodu (czas ziarna 123 ≤ 3× mediany, A=B hash, ±10% rzek i kształt lądu w ≥20 ziarnach) wymaga dodatkowego skanu po poprawce, którego nie wykonano w tej rundzie. Zgodnie z regułą „nieuchwytne → dowód bez zmiany kodu” nie wprowadzono zmiany.

## 7. Propozycja poprawki (do osobnego tematu, wymaga kontroli rozkładu map)

Najmniejsza lokalna zmiana: w `enforceMaxDryLowlandPatches` zapamiętać sygnaturę nieudanej próby (zbiór kluczy łaty + liczba ścieżek rzek + suma heksów ścieżek) i pominąć tryForce dla tej samej łaty, gdy sygnatura się nie zmieniła od poprzedniego wywołania. Alternatywa: twardy limit prób per łata na całą generację. Każda wersja zmienia strumień rand, więc wymaga: (a) czerwony test czasu ziarna 123 ≤ 3× mediany, (b) skan ≥20 ziaren bazy/kandydata z porównaniem kształtu lądu (bez zmian) i liczby rzek (±10%), (c) determinizm A=B. Decyzja o kształcie map po poprawce należy do właściciela (mapa się zmieni na wszystkich ziarnach — to już zakres pytania Q59 / SEED1ND).

## 8. Bramki

Nie uruchamiano bramek (tsc, logic, tech-tree, research, unit-replace, combat, unit-power, seed-world-sort-test, sekcje determinizm/kontrakt/pangea): brak zmiany kodu gry. NIE_ZMIERZONO.
Zasada testowania „poziom maksymalny”: pomiary wykonano na rzekach `medium` zgodnie z dispatchem; poziomu `high` nie mierzono (NIE_ZMIERZONO). Rozmiar Standardowy, trudność normal.

## 9. Ograniczenia i uwagi

- `npm ci --ignore-scripts` w worktree `gra/` (tylko do esbuild/tsc; nie uruchomiono `build`/`dev`).
- Kopie instrumentowane i skan leżały w katalogu scratchpad sesji (poza repo); w repo tylko raport i `evidence/`.
- Stosunki w tabeli skanu liczone względem mediany bazy danej typologii; pojedyncze liczby z przebiegów powtórnych różnią się o ~±10%.
- UWAGI-DLA-ORKIESTRATORA: (1) brak `gra/tools/map-gen-regression-sections.cjs` w tym worktree (wspomniany w dispatchu, w historii jako #281 MAPREG-SPLIT, refs/keep/MAPREGSPLIT-fc); (2) zalecany osobny temat naprawczy po decyzji Q59 — patrz §7; (3) nie tworzono sesji ani zadań.

## 10. Pliki (evidence/)

- drv-timing.cjs, drv-counters.cjs, mkcnt-instrument.cjs, mktrace.cjs — drivery i instrumentacja
- prof-summary.cjs, prof-callers.cjs — analiza cpuprofile (sam profil .cpuprofile 3,3 MB usunięty z repo)
- profile-cand-ziemia-123-self.txt, profile-callers-collectRiverHexKeys.txt, profile-callers-tryPlaceGridSource.txt
- scan-base-ziemia-kontynenty-20seeds.jsonl, scan-cand-ziemia-kontynenty-20seeds.jsonl
- trace-cand-ziemia-123-enforce-rounds.json, trace-base-ziemia-9-enforce-rounds.json

BLOKADY: brak (zmiana kodu nie była wymagana; poprawka do decyzji właściciela i osobnej rundy).
RUNDY: 1/5 — ostatni werdykt: brak (Operator); decyzja wymagana: Q59 (kształt map po poprawce) przed wdrożeniem poprawki.
NASTĘPNY KROK: Evaluator (SONNET) weryfikuje dowody (liczniki, skan, ślady) i wskazuje, czy temat zamknąć diagnozą, czy zlecić rundę naprawczą (propozycja §7) po decyzji Q59.
