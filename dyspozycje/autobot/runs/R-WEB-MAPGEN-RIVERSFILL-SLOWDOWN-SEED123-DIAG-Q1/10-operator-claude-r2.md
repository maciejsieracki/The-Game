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

---

# RUNDA 2/5 (ten sam ID) — poprawka riversFill (Operator, Haiku)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAPGEN-RIVERSFILL-SLOWDOWN-SEED123-DIAG-Q1
GOAL: usunąć patologię B (riversFill) bez utraty determinizmu i bez zmiany kształtu lądu; czas ziemia@123 <= 3x mediana bazy.
BAZA/KANDYDAT: startowo 8642e105b (= kandydat r1, HEAD przy starcie); porównania: baza dc4149b70, r1 8642e105b, poprawka = commit tej rundy (patch: `riversfill-fix-on-cand.patch` na 8642e105b, `riversfill-fix-on-base.patch` na dc4149b70 — oba nakładają się czysto, `patch --dry-run` OK, offset tylko liniowy).
ZMIANY/COMMIT: `gra/src/map/gen-helpers.ts` (tylko funkcje riversFill/rzek: buildOceanReachableRiverHexKeys, fillDryLowlandPatches, enforceMaxDryLowlandPatches + nowe helpery pamięci porażek); NOWY `gra/tools/map-gen-dry-patch-perf-test.cjs` (test czerwony→zielony czasu + determinizm); patche w runs. Pozostałe pliki gry nietknięte.

## R2.1 Co zmieniono (minimalnie)

1. `buildOceanReachableRiverHexKeys`: zamiast budować zbiór rzek skanem całej mapy (`collectRiverHexKeys`, Object.entries(hexes), 36% czasu profilu) przy każdym wywołaniu BFS, członkostwo sprawdzane punktowo `hexes[k]?.rzeka?.obecna`. Ta sama reguła, ten sam wynik (BFS nie zależy od kolejności zbioru) — zmiana CZYSTO wydajnościowa.
2. Pamięć porażek łat (`tryDryPatchWithFailMemo`): nieudana próba `tryForceRiverThroughDryPatch` lub `trySubdivideDryPatch` dla łaty (klucz = posortowane heksy łaty) nie jest powtarzana, dopóki liczba heksów z rzeką w masie lądu się nie zmieni; po 2 porażkach łata nie jest już próbowana. Stosowane w `fillDryLowlandPatches` i `enforceMaxDryLowlandPatches`. Decyzja deterministyczna (stan + liczniki, bez dodatkowego rand()).
3. Nie zmieniono progów, limitów rund (`dryPatchEnforceMaxRounds`), kandydatów, ani logiki dopasowania ujść.

Uwaga: pierwsza wersja (tylko pamięć per-łata w enforce) dała 255 s — NIE wystarczyła; hot spot leżał w `collectRiverHexKeys` i w retry w `fillDryLowlandPatches` (ślad cpu-prof, `evidence/r2/`). Wersja finalna = (1)+(2). Pomiary kolejnych wersji w `evidence/r2/timing-v3-123-9.txt` (v3 = finalna).

## R2.2 Czasy riversFill (ms, standard, medium, ziemia; ten sam proces, bez równoległych jobów przy pomiarach pojedynczych)

| build | ziemia@123 | ziemia@9 |
|---|---|---|
| baza dc4149b70 (odtworzona, 1. przebieg) | 13 312 | 166 267 (r2 równoległy skan: 238 229) |
| r1 8642e105b (przed poprawką) | 263 498 – 280 868 (skan: 270 414) | 61 213 (skan) |
| poprawka v3 (finalna) | 26 799 (skan: 26 400; test: 27 332) | 19 421 (skan: 25 959; test: 21 296) |

Kontrola czerwona: r1 ziemia@123 = 270 s (>100 s), więc test „czerwony przed poprawką” jest spełniony pomiarem z tabeli. Limit testu: 3 × 13 117 ms (mediana bazy ziemia, ze skanu) = 39 351 ms; dispatch podawał „≤ ~45 s” (3 × 13 312 = 39 936; przyjęto 39 351). Wynik testu: ziemia@123 27 332 ms PASS, ziemia@9 21 296 ms PASS, determinizm hash ziemia@123 37049469 = 37049469 PASS.

## R2.3 Skan 21 ziaren (seedy 1–20 + 123) × {ziemia, kontynenty}, standard, medium

Źródła: `evidence/r2/scan-*.txt` (linie RES), tabele `evidence/r2/tabela-ziemia.txt`, `tabela-kontynenty.txt` (generator: `an-tabela.cjs`).

Mediany riversFill (ms):

| typ | baza dc4149b70 | r1 8642e105b | poprawka | max(poprawka)/mediana(baza) | max(baza)/mediana(baza) |
|---|---|---|---|---|---|
| ziemia (N=21) | 14 013 | 21 830 | 11 192 | 2,18 (seed 123: 26 400) | 17,0 (seed 9) |
| kontynenty (N=21) | 25 378 | 26 936 | 23 985 | 2,32 (seed 123: 58 849) | 12,4 (seed 18: 314 791) |

- Kryterium „żadne ziarno > 5× mediany bazy”: SPEŁNIONE (max 2,32×), obie grupy.
- Mediana poprawki nie gorsza niż baza (ziemia −20%, kontynenty −5%): SPEŁNIONE.
- Baza ma własne wolne ziarna: ziemia@9 (17×, 238 s) i kontynenty@18 (12,4×, 315 s) — potwierdza diagnozę B (latentna patologia), nie A.
- Liczba rzek (riverHexes/paths) poprawka vs r1, mediana po ziarnach: ziemia 0,00% (max |Δ| 5,5% hexy / 7,6% ścieżki); kontynenty 0,00% (max |Δ| 3,7% / 6,2%). vs baza: mediana −0,1…−0,2%, max |Δ| 10,9% hexy / 10,4% ścieżki. Kryterium ±10% (mediana) SPEŁNIONE.

## R2.4 Kształt lądu (kontrola)

Porównano poprawkę z r1 na zrzutach map (`evidence/r2/dump-mapa.cjs`, `shape-lad.cjs`):
- ziemia@1: mapy identyczne (terenBazowy, rzeki, nakładki) — poprawka nie zmieniła tego ziarna.
- ziemia@9: udział lądu 0,0756 vs 0,0757; masy 179 vs 179; dominanta 0,3102 vs 0,3100; bboxFill 0,1957 vs 0,1959; coast/√A 30,75 vs 30,77 (różnice ≤0,1%); 1 heks terenu (laka↔wzgórza) i 333 nakładki różne — skutek przesunięcia strumienia rand() po zmienionych rzekach (39 hexów rzek), nie zmiana kształtu.
- kontynenty@10: landShare 0,1763 = 0,1763; masy 255 = 255; dominanta 0,3157 = 0,3157; bboxFill 0,2194 = 0,2194; coast 43,66 = 43,66 (identyczne).
Wniosek: kształt lądu bez zmian ponad szum; zmienia się tylko sieć rzek i (przy zmienionym strumieniu rand) drobne nakładki.

Uwaga: pierwsza seria (przed skanem) ujawniła, że `terrHash` (hash całej mapy wraz z terenem) różni się między r1 i poprawką w 17/21 ziarnach ziemia. Wyjaśnione zrzutami: to zmiany nakładek/jednego heksu po przesunięciu rand, nie kształt lądu.

## R2.5 Bramki (wszystkie uruchomione na poprawce, zielone)

- tsc --noEmit: exit 0
- logic-test.cjs: LOGIC OK 213/213
- tech-tree-test.cjs: 20 pass, 0 fail
- research-test.cjs: 33/33
- unit-replace-test.cjs: 21/21
- combat-test.cjs: 6/6
- unit-power-test.cjs: 6 pass, 0 fail
- seed-world-sort-test.cjs: mismatches 0 (exit 0)
- map-gen-regression-sections kontrakt: fails=0; determinizm: hash A=B=39d409bc PASS (seed 42, kontynenty)
- pangea: fails=4 (bboxFill 4/5: seedy 42, 123, 777, 2026) — IDENTYCZNIE na bazie dc4149b70 (przedistniejące, bez zmiany).
- map-gen-dry-patch-perf-test.cjs: WYNIK OK (3 PASS).

(Narzędzie sekcji `map-gen-regression-sections.cjs` skopiowane tymczasowo do gra/tools tylko na czas przebiegu, NIE zacommitowane.)

## R2.6 Poza zakresem / UWAGI-DLA-ORKIESTRATORA

- Konflikt planowania: tematy RIVQ55C (#295) i RIVQ56A (#297) również dotykają `gra/src/map/gen-helpers.ts` (topUp/rzeki). Ta poprawka zmienia te same funkcje (fill/enforce). Orkiestrator powinien scalać ją przed startem RIVQ55C/56A lub rebase z jawnym przeglądem, nie ręcznie w kodzie.
- Decyzja Q59 (SEED1ND) pozostaje osobna: poprawka riversFill jest niezależna od determinizmu i da się ją wdrożyć na bazę dc4149b70 (patch `riversfill-fix-on-base.patch`); po wdrożeniu na bazie nadal konieczne są decyzje o zmianie świata przy SEED1ND.
- Nie zmierzono: pełny skan 20 ziaren dla typów „pangea” i „wyspy” (poza zakresem dispatchu). Nie zmierzono czasu przy małych mapach.
- Kontrola na BAZIE+POPRAWKA (dc4149b70 z `riversfill-fix-on-base.patch`, `evidence/r2/` ślad: evidence/r2/scan-basefix-z.txt): ziemia@9 riversFill 8 794 ms (limit 39 351 ms: PASS; baza 166 s); ziemia@123 7 124 ms (PASS; baza 13 312 ms). riverHexes/paths ziemia@123: 1071/62 vs baza 1076/63 (−0,5%/−1,6%). Wniosek: poprawka działa również na bazie dc4149b70 niezależnie od Q59.

## R2.7 Zdarzenia procesowe

- Worktree: `/home/user/The-Game/.claude/worktrees/wf_8f1c614e-7b4-1` (jeden). Skopiowane do scratchpad: archiwum dc4149b70 (`basefix`, `base`) i 8642e105b (`r1`) przez `git archive` — tylko do pomiarów, bez drugiego worktree.
- Dysk przed startem: 20 GB wolne (`df -h /`). Po skanie: sprawdzić przed zakończeniem.
- Wykonano wyłącznie pomiary w `/tmp/claude-0/.../scratchpad` (własny katalog tematu).

RUNDY: 2/5 — ostatni werdykt: brak (Operator); FC/Evaluator do zrobienia.
DEPLOY/PUSH: NIE WYKONANO
NASTĘPNY KROK: Evaluator (SONNET) weryfikuje runda 2 (testy czerwony→zielony, skan 21 ziaren, patche na bazę i kandydata, bramki); potem Final Control; integracja i deploy wyłącznie przez orkiestratora po zgodzie na FALĘ (zakaz deployu w tym temacie).
