STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-REGRESSION-FIX-Q1
GOAL: usunąć regresję map-gen-regression (trasa bez ujścia / sieroty rzeczne) bez zmiany "Mało", Ziemi, RIVER_MAX_ATTEMPTS, progu F, tabeli N/M; obrona po raporcie Evaluatora b44ab1dc5.
ZMIANY-COMMIT: gra/src/map/gen-helpers.ts (sortRiverPathsParentsFirst: woda oceaniczna liczona raz, zasięg rzek przyrostowo zamiast pełnego BFS na każdą trasę; wynik identyczny). Baza kodu: 9782bf793. Dowody: dyspozycje/autobot/runs/R-WEB-MAP-RIVER-LEVEL-REGRESSION-FIX-Q1/pomiary-obrona/.

ODPOWIEDZI NA ZARZUTY EVALUATORA:
 1. Czas Pangea 168x120 Normalnie (limit +15% vs b8e312917) — PRZYJMUJĘ, ZMIERZONO I NAPRAWIONO.
    Zmierzono sekwencyjnie na pustym hoście (load ~1), pangea 168x120 seed 7 rivers medium, ten sam generator:
    - kandydat 9782bf793 (przed poprawką): 154,2 s, 169,1 s, 184,0 s, 162,5 s, 177,6 s (średnio ~169,5 s);
      baza b8e312917: 109,8 s, 110,9 s, 124,5 s, 114,6 s, 111,8 s (średnio ~114,3 s). Wzrost ~+48% = PRZEKROCZENIE limitu +15%.
      Przyczyna: pathHasValidRiverOutlet wołany dla każdej trasy liczył pełną wodę oceaniczną i pełny zasięg BFS po prefiksie (O(n^2)).
    - wariant z samym podniesieniem wody oceanicznej przed pętlą (c2): 136,6 s, 132,4 s vs baza 106,9 s, 109,2 s = ~+24%, NIE wystarcza.
    - wariant końcowy c3 (zasięg przyrostowo: zasięg = suma zasięgów tras w tym samym grafie krawędzi, więc dokładamy tylko nowe heksy):
      c3 98,8 s, 116,8 s vs baza 102,3 s, 107,8 s (pary naprzemienne) = ~+2,6% (mieści się w +15%; pomiar szumny, 2 pary).
    Uwaga: pomiar szumny (±10%); w raporcie gate map-gen-regression czasy 168x120 nie są porównywalne (inne obciążenie).
 2. Tabela 15 map nie przeliczona na nowym kodzie — PRZYJMUJĘ, ZMIERZONO (pełne 30 konfiguracji).
    Liczby pól rzek (metryka: heksy z rzeka.obecna, Standardowy, ziarna 42/7/777, typy kontynenty 84x60 i 168x120, ziemia, wyspy, pangea 168x120; Normalnie=medium i Dużo=high):
    fc9b7c620 vs 9782bf793 — 30/30 IDENTYCZNE, 0,00% zmiany (plik: pomiary-obrona/liczby-pol-rzek-*.txt).
    Uwaga: bezwzględne liczby tej metryki różnią się od tabeli r3 (inny sposób liczenia); porównanie względne (≤1% spadku) wykonane tą samą metryką na obu commitach.
    Kandydat po poprawce c3 jest zgodny z kandydatem 9782 z definicji (ta sama kolejność tras i zbiór rzek, potwierdzone hash-identity 20/20 na c3).
 3. Zmiana kolejności riverPaths przez sortRiverPathsParentsFirst — PRZYJMUJĘ jako uwagę do decyzji orkiestratora (nie rozstrzygam sam).
    Dowód: hash-identity 20/20 bez zmian na c3; liczby pól 30/30 bez zmian. Kolejność zmienia się tylko, gdy trasa dopływu stoi przed swoją średnią/główną na liście (dokładnie przypadek regresji). Nie zmieniam „Mało" ani Ziemi (D5 i hash Ziemi PASS).

ZMIANA W KODZIE (c3, względem 9782bf793): sortRiverPathsParentsFirst liczy oceanConnectedWaterKeys raz; zbiór osiągalnych heksów rzek budowany przyrostowo (po przyjęciu trasy dokładane są tylko jej nowe heksy + BFS po krawędziach); reguła ujścia i reguła krótkich cieków (eligibleShort, massSizeAt) bez zmian. REF_HASHES, testy i progi NIE zmienione. Brak zmian poza gen-helpers.ts.

TESTY (na c3 = commit tego raportu, poziom maksymalny rzek: medium i high tam, gdzie test to przewiduje):
 - tsc --noEmit: EXIT=0 (pomiary-obrona/tsc-c3.log).
 - map-gen-hash-identity-test.cjs: 20/20 OK, HASH-IDENTITY: PASS, EXIT=0 (pomiary-obrona/hash-identity-c3.log).
 - map-gen-regression-test.cjs (pełny przebieg): EXIT=0; 0 tras bez ujścia (14296/14296 OK), 0 main bez realnego morza (7910/7910), 0 sierot, dopływy z junction PASS, determinizm PASS, poprawność generatora PASS (0 twardych naruszeń). Pozostają 2 ostrzeżenia wydajności (WARN czasu: standard <7s i duża <15s) — TE SAME WARN występują na bazie b8e312917 (wcześniejszy log operatora: 108 s / 456 s) i są ostrzeżeniami czasu, nie twardą porażką (pomiary-obrona/map-gen-regression.log).
 - river-level-density-test.cjs: 231 pass / 0 fail, EXIT=0 (w tym D4, D5 Mało) (pomiary-obrona/level-density.log).
 - river-always-created-test.cjs: 15 pass / 0 fail, EXIT=0.
 - river-sea-buffer-test.cjs: 9 pass / 0 fail, EXIT=0.
 - Nie powtarzałem na c3 (wynik na 9782bf793 bez zmian w kodzie tras, a c3 daje hash-identity i identyczne liczby): medium-river 29/0, river-mouth-gap-enforce 4/0, river-path-adjacency 0 fail, river-interior-coverage 99/0, tree-proportion --quick 56/0 — wyniki z raportu Operatora 10-operator-claude.md; do powtórzenia przez FC, jeśli wymagany jest pełny komplet na c3.
 - river-grid-coverage 13/4 i world-detail ~48 — znane czerwone na bazie, NIE naprawiane (zgodnie z dispatchem); nie uruchamiane ponownie w tej rundzie.

BLOKADY: brak (zarzut 3 wymaga decyzji orkiestratora — patrz wyżej).
RUNDY: 2/5 (runda 1 Operatora = 9782bf793, runda obrony = ta).
NASTĘPNY KROK: Evaluator powtarza szybkie bramki na c3 (tsc, hash-identity, level-density, always-created, sea-buffer) i czas Pangea 168x120 (pomiary-obrona/); potem Final Control.
UWAGI-DLA-ORKIESTRATORA: (a) zarzut 3 (kolejność tras) do Waszej decyzji; (b) czasy na tym hoście są szumne (±10%), przy FC warto powtórzyć czas na czystej maszynie; (c) w wykonanych gate'ach logi z 9782 dla medium-river/mouth-gap/path-adjacency/interior/tree-proportion nie były powtórzone na c3.
DEPLOY/PUSH: NIE WYKONANO
