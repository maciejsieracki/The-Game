# R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1 — raport Evaluatora (Claude), runda 2/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-GEN-SPEEDUP-STARTS-TAIL-RIVERS-Q1
GOAL: przyspieszyć generowanie mapy bez zmiany wyniku (CPU pangea Standardowy 42 Dużo ≤ 75 s).
ZMIANY/COMMIT: oceniony f3099a27b (kod: 622798057); baza b274ec019. `git diff --name-only b274ec019..f3099a27b` = gra/src/map/gen-helpers.ts + runs/<ID>/10-operator-claude.md — w allowliście; brak zmian generator.ts, riverGenSwitch.ts, gra/data, testów (żaden test nie osłabiony).

## Przegląd kodu (gen-helpers.ts, 6 zmian)
- parseHexKey: indexOf/slice zamiast split; zachowane semantyki skrajne (brak przecinka → r=NaN; trzeci człon ignorowany) — równoważne.
- oceanConnectedWaterKeys: parseHexKey zamiast split — równoważne.
- growRiverFromCoastInland: lokalny RiverHexSpatialIndex gdy sepIndex nie podany i 0<minPathSep<=100. Sprawdziłem: sepIndex jest użyty wyłącznie w riverGrowStepPassesSep jako próg `>= minPathSep`; blockRiverKeys nie jest mutowany w pętli; indeks (maxRing 24 × komórka 6) jest dokładny dla odległości ≤ ~144, a poza zasięgiem daje Infinity/≥ próg — decyzja identyczna. Ryzyko teoretyczne tylko dla minPathSep > 100 (wyłączone warunkiem).
- coveredCoastalKeysFromMainRivers: jednorazowy snapshot coastalKeys (Set niezmienny w funkcji) — równoważne.
- generateRiverTree: płaskie tablice, ta sama kolejność i break — równoważne.
- clearRiverMarks: for..in vs Object.values na zwykłym obiekcie — równoważne.

## Bramki odtworzone samodzielnie (SHA f3099a27b, npm ci --ignore-scripts)
- tsc --noEmit: exit 0, 0 błędów.
- logic-test 213/213; tech-tree-test 20/0; research-test 33/0; unit-replace-test 21/21; combat-test 6/6 (wszystkie exit 0).
- map-gen-hash-identity-test.cjs na kandydacie: 15/15 OK, HASH-IDENTITY: PASS.
- NIEZALEŻNA referencja: ten sam test uruchomiony na gen-helpers.ts z b274ec019 (src = baza 0d3b4cdf0): 15/15 OK względem REF_HASHES — czyli zapisane skróty referencyjne są odtwarzalne na bazie, nie tylko z deklaracji operatora.
- seed-world-sort-test mismatches 0; river-coast-streams-q47b 12/0; river-confluence-edge 2/0; river-loop 7/0; river-turn-window 10/0; river-tree-proportion 88/0.
- NIE URUCHOMIONO przeze mnie: world-density-test, river-tree-compact-fixture, river-grid-coverage, river-map-scale, river-path-adjacency (przy tożsamości skrótów map wynik nie powinien się różnić; raport operatora twierdzi identycznie jak baza — NIE ZWERYFIKOWANE przeze mnie).

## Mutacja własna
W kopii gen-helpers.ts zmieniono w coveredCoastalKeysFromMainRivers `<= 1` na `<= 2`; test `--only=pangea-Maly-rzDużo-s42` → FAIL (hash ec93364b… ≠ 488f1d90…), HASH-IDENTITY: FAIL (1). Plik przywrócony (cmp z kandydatem OK, git status czysty).

## Czas CPU (process.cpuUsage, sekwencyjnie, naprzemiennie, load 1,7–2,2 < 4), pangea Standardowy 42 Dużo
| | rep1 | rep2 | mediana |
|---|---|---|---|
| baza b274ec019 | 54,8 | 54,8 | 54,8 s |
| kandydat f3099a27b | 25,9 | 25,4 | 25,7 s |
Stosunek 2,1×; kryterium ≤ 75 s spełnione. (Dodatkowo z pełnych przebiegów testu, 1 rep: baza pangea Std Normalnie 46,1 s, kontynenty Std Dużo 50,4 s; kandydat 30,1 s i 35,9 s — przy lekkim nakładaniu się innych procesów.) Wartości bezwzględne różnią się od TIMEATTR (121 s) — host/obciążenie; wniosek oparty na stosunku w tym samym przebiegu.

## Zarzuty
1. (drobny, dokumentacyjny) Komunikat commita 622798057 mówi „skróty 13/13”, test i raport mają 15 konfiguracji. Brak wpływu na kod.
2. (uwaga) Test tożsamości używa suwaków Normalnie dla zasobów/lasu/gór oraz Mały/Standardowy; nie pokrywa rozmiarów większych ani innych ziaren niż 42/7 — pokrycie ścieżek `minPathSep>100`/sepIndex podanego z zewnątrz zero, ale te ścieżki nie zostały zmienione (zmiana dotyczy tylko gałęzi bez sepIndex). Nie jest niespełnieniem kryteriów dispatchu (≥12 konfiguracji, ziarna 42 i 7).
3. (uwaga) Operator nie zweryfikował asercji river-grid-coverage/map-scale/path-adjacency (timeout 900 s także na bazie) — NIE ZMIERZONO, bez dowodu regresji.
Brak zarzutów blokujących.

## BLOKADY
brak

## RUNDY
Evaluator r2/5

## NASTĘPNY KROK
Obrona/Final Control; integracja po FC (orkiestrator). Ewentualne dalsze optymalizacje riversMain opcjonalne.

## DEPLOY/PUSH: NIE WYKONANO
