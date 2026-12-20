STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-REGRESSION-FIX-Q1
GOAL: usunąć regresję map-gen-regression z a6b8974cf (rzeki „Normalnie”): trasa bez ujścia (pangea, ziarno 7, mała, rivers medium) i 2 pola sieci odcięte (wyspy, ziarno 123, standard, rivers medium). Bez zmiany RIVER_MAX_ATTEMPTS, progu F, zasad ujść, tabeli N/M i „Mało”.
BAZA: fc9b7c6205ffa72062f16e5873ba00192f57810f (origin/main). Rundy: 1/5.

PRZYCZYNA (zmierzona, nie zgadywana):
 (1) Pangea 168x120? NIE — mała, ziarno 7, rivers medium: trasa idx 264 (tributary, 4 pola, koniec na górach obok łąki jeziora) jest spójna w finalnej sieci, ale bramka testu (pathHasValidRiverOutlet) sprawdza trasę na PREFIKSIE listy riverPaths. Dopływ dołożony w dosiewie stał PRZED swoją średnią (idx 334), więc na prefiksie wyglądał na bez ujścia. Test jest zależny od kolejności; wynik zależy od tego, który dopływ powstał przed średnią.
 (2) Wyspy, ziarno 123, standard, rivers medium: 2 heksy PLYTKIE z rzeka.obecna=true, których nie ma w żadnej trasie (krawędziowe „wąsy” ujścia z markRiverPath / syncRiverEdgeBonusHexes). Powstały PO ostatniej bramce ujść w krokach refill ujść wybrzeża i enforceRiverTreeParentRatio, więc zostały w stanie końcowym jako sieroty.

ZMIANY/COMMIT: allowlista = gra/src/map/gen-helpers.ts (jedyny zmieniony plik kodu) + dyspozycje/autobot/runs/R-WEB-MAP-RIVER-LEVEL-REGRESSION-FIX-Q1/ (raport + pomiary/*.log, commitowane z -f). REF_HASHES (gra/tools/map-gen-hash-identity-test.cjs) NIE zmieniane — wszystkie 20 konfiguracji zgodne z istniejącymi wzorcami. Nowe funkcje w gen-helpers.ts:
 - sortRiverPathsParentsFirst(hexes, {paths,kinds}, w, h): odracza na koniec trasy niebędące główną, które nie mają ujścia na prefiksie listy, i wstawia je po rodzicu; jeśli wszystkie trasy są poprawne na prefiksie, zwraca wejście bez zmian (hash mapy bez zmian).
 - clearUnreachedRiverFlags(hexes, paths, kinds, w, h): zdejmuje rzeka.obecna z heksów spoza tras i spoza sieci spływającej do morza (ten sam zbiór osiągalnych heksów; terenu nie rusza).
 - finalizeRiverArraysInPlace(...): porządek + czyszczenie, wołane na końcu refillMainRiverCoastMouthGapsOnMap.
 Wywołania: koniec ensureRiverOutlets (gate ujść, wołany wielokrotnie w riversFill/purge), koniec refillMainRiverCoastMouthGapsOnMap, koniec enforceRiverTreeParentRatio (po hierarchii). Zmiany w allowlistcie: brak poza gen-helpers.ts.
 Próba pośrednia (sortowanie całej listy wg rangi main<medium<short<tributary) ZŁAMAŁA hash Ziemi (ziemia-Maly/Std rzNormalnie/Dużo) — odrzucona; stąd wersja z odroczeniem tylko tras w konflikcie z prefiksem.
 Mains nie są odraczane (test „granica fixture” w river-best-effort: główna bez ujścia w fixture nie może się przesunąć).

TESTY (wszystko na kandydacie + poprawce, surowe wyjście w pomiary/):
 - tsc --noEmit: EXIT=0.
 - map-gen-regression-test.cjs (pełny): EXIT=0. Sekcje: trasy bez ujścia 14296/14296 PASS; główne z realnym morzem 7910/7910 PASS; sieć rzek 0 sierot PASS; junction PASS; determinizm PASS (hash A=B=35b12fc); Pangea nieregularna PASS; chat ze skarbami PASS (poprawność generatora 0 twardych naruszeń). Czasy (pod obciążeniem — 2 bramki naraz): standard 181 s, duża 670 s; oba WARN (nie są twardą porażką). NIE ZMIERZONO względem bazy b8e312917 +15% (dispatch) — brak spokojnego pomiaru.
 - map-gen-hash-identity-test.cjs: 20/20 OK, HASH-IDENTITY PASS, EXIT=0 (włącznie z ziemia-Maly/Std rzNormalnie/rzDużo — Ziemia bez zmian; pangea/kontynenty Normalnie/Dużo — wzorce bez zmian).
 - river-level-density-test.cjs: WYNIK 231 pass / 0 fail, EXIT=0 (w tym D5: Mało). Liczby pól rzek Normalnie/Dużo na 15 mapach NIE porównywane z tabelą RIVLEVEL (dispatch wymaga) — NIE ZMIERZONO; zmiana usuwa tylko znaczniki na heksach spoza tras (riverHexCount może spaść), nie trasy.
 - river-always-created-test: EXIT=0.
 - river-best-effort-no-all-or-nothing-test: EXIT=0 (w tym limit prób RIVER_MAX_ATTEMPTS=5).
 - river-sea-buffer-test: EXIT=0.
 - river-mouth-gap-enforce-test: EXIT=0.
 - river-tree-proportion-test --quick: EXIT=0.
 - medium-river-test: EXIT=0.
 - river-path-adjacency-test: EXIT=0.
 - river-interior-coverage-test: EXIT=0.
 - river-grid-coverage-test: 13 PASS / 4 FAIL, EXIT=1 — ZNANA CZERWONA (13/4 na bazie, zgodnie z dispatch; nie naprawiane).
 - world-detail-coast-river-test: 48 przypadków, 48 naruszeń (wszystkie landTouchingSea), EXIT=1 — ZNANA CZERWONA (~48 na bazie, zgodnie z dispatch; nie naprawiane).
 - Nie uruchamiano osobno: river-density-test, river-render-levels, river-cap etc. (nie w allowliście/dispatchu).
 Czasy: NIE ZMIERZONO w spokojnych warunkach (bramki równoległe). Dla Pangea 168x120 Normalnie kryterium +15% wymaga osobnego pomiaru.

BLOKADY:
 - Pomiar czasu +15% względem b8e312917 (wymaga pustej maszyny).
 - Tabela pól rzek Normalnie/Dużo (RIVLEVEL, r3/pomiary/tabela-pola-rzek-r3.md) — nie policzona na nowym kodzie; test RIVLEVEL nie był uruchamiany ponad level-density.
 - Dwie znane czerwone bramki (grid 4 FAIL, world-detail 48 FAIL) — zgłoszone liczbami, nie naprawiane.
 - Podpis commita: patrz sekcja DEPLOY/PUSH i wynik commita (bez --no-gpg-sign).

UWAGI-DLA-ORKIESTRATORA:
 - Oryginalna bramka map-gen-regression z lipca zakłada, że trasy na prefiksie są poprawne; odroczenie tras w sortowaniu rozwiązuje to bez zmiany testu. Warto rozważyć, czy właściciel akceptuje zmianę kolejności riverPaths (kolejność w pliku mapy) — dotąd nie była elementem decyzji.
 - Dwa pliki pomocnicze testów (gra/tools/.river-best-effort-*) generowane przez test są sprzątane przez test; nie commitowane.

NASTĘPNY KROK: FC (Sonnet) — powtórzyć szybkie bramki (tsc, hash-identity, level-density, always-created, best-effort), sprawdzić allowlistę (git diff --stat: gen-helpers.ts + katalog runu), ocenić czas na czystej maszynie.
DEPLOY/PUSH: NIE WYKONANO
