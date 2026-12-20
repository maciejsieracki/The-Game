STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-REGRESSION-FIX-Q1
GOAL: usunąć regresję map-gen-regression (trasa bez ujścia / sieroty rzeczne) po zmianie gęstości rzek, bez zmiany "Mało", Ziemi, RIVER_MAX_ATTEMPTS, progu F, tabeli N/M.
ZMIANY/COMMIT: kandydat 502f6108b0aafc578c5f40bba11d751e4bae4ce9 (baza fc9b7c6205ffa72062f16e5873ba00192f57810f; merge-base --is-ancestor: TAK). Diff względem bazy: 29 plików; jedyny kod = gra/src/map/gen-helpers.ts (+137/-2: sortRiverPathsParentsFirst, clearUnreachedRiverFlags, finalizeRiverArraysInPlace, 3 wywołania); reszta = raporty i pomiary w katalogu runu. Allowlista zachowana; REF_HASHES, testy, progi, RIVER_MAX_ATTEMPTS bez zmian. Commit kandydata podpisany (wg Obrony).
TESTY (własne, na 502f6108b, surowe wyjście; poziom maksymalny rzek tam, gdzie test go przewiduje):
 - tsc --noEmit: EXIT=0
 - map-gen-hash-identity: 20/20 OK, HASH-IDENTITY PASS, EXIT=0 (Ziemia i Mało bez zmian)
 - river-level-density: 231 pass / 0 fail, EXIT=0
 - river-always-created: 15/0; river-sea-buffer: 9/0; river-mouth-gap-enforce: 4/0
 - medium-river: 29/0; river-path-adjacency: EXIT=0
 - river-best-effort-no-all-or-nothing: EXIT=0
 - river-interior-coverage: 99/0; river-tree-proportion --quick: 56/0
 - map-gen-regression pełny: NIE powtarzany (zasada R1b: ufam logowi z commita, pomiary-obrona/map-gen-regression.log): EXIT=0, 0 tras bez ujścia, 0 main bez realnego morza, 0 sierot, junction PASS, determinizm PASS, 0 twardych naruszeń; 2 WARN czasu (75 s / 336 s) tak jak na bazie.
 - river-grid-coverage 13/4 i world-detail ~48: znane czerwone na bazie, nie naprawiane, nie uruchamiane.
OCENA ZARZUTÓW:
 1. Czas Pangea 168x120 Normalnie: ODDAL/zamknięty. Obrona zmierzyła sekwencyjnie na pustym hoście: 9782bf793 ~169 s vs baza ~114 s (+48%, FAIL), po poprawce c3 98,8/116,8 s vs baza 102,3/107,8 s (~+2,6%). Pomiar szumny (2 pary); moja własna bramka czasu NIE ZMIERZONA (testy szły równolegle). Poprawka jest strukturalna (O(n^2) -> przyrostowo), wynik identyczny (hash 20/20, rzekaHex 5027 = 5027). Uwaga: baza fc9b7c620 mierzyła 116-153 s, więc część kosztu istniała już przed tym tematem.
 2. Tabela 15 map: zamknięty. 30/30 konfiguracji liczby pól rzek fc9b7c620 vs 9782bf793 identyczne (0,00%); c3 zgodny z 9782 z definicji (hash-identity 20/20). Nie powtarzałem 30 map sam; ufam logom w pomiary-obrona/.
 3. Zmiana kolejności riverPaths: ODDAL jako uwaga. Zmiana następuje tylko gdy dopływ stoi przed swoją średnią/główną (przypadek regresji); hash-identity 20/20 bez zmian.
BLOKADY: brak twardych.
UWAGI-DLA-ORKIESTRATORA: (a) przed deployem zalecany jeden spokojny pomiar czasu Pangea 168x120 Normalnie vs b8e312917 (dowód czasu tylko od Obrony, szumny); (b) akceptacja zmiany kolejności riverPaths (kolejność w pliku mapy) do decyzji orkiestratora; (c) ewentualne zapisane mapy/stany zależne od kolejności tras nie były analizowane.
RUNDY: 2/5 (Operator r1 9782bf793, obrona r2 502f6108b, FC).
NASTĘPNY KROK: integracja orkiestratora (merge-tree, sprawdzić merge-base i diff --stat), potem READY_FOR_DEPLOY.
DEPLOY/PUSH: NIE WYKONANO
