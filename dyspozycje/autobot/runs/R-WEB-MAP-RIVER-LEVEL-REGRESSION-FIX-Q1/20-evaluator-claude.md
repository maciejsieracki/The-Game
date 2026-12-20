STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-REGRESSION-FIX-Q1
GOAL: usunąć regresję map-gen-regression (trasa bez ujścia pangea/ziarno 7/mała/rivers medium; 2 sieroty wyspy/ziarno 123/standard/rivers medium) bez zmiany "Mało", Ziemi, RIVER_MAX_ATTEMPTS, progu F, tabeli N/M.
ZMIANY-COMMIT: oceniany kandydat 9782bf793 (baza fc9b7c6205ffa72062f16e5873ba00192f57810f). Allowlista OK: git diff --name-only = gra/src/map/gen-helpers.ts + pliki w katalogu runu (10-operator + pomiary/*.log); brak zmian w testach (river-level-density-test.cjs, map-gen-hash-identity-test.cjs nietknięte, REF_HASHES bez zmian), brak osłabionych testów, brak zmian logiki poza rzekami (nowe: sortRiverPathsParentsFirst, clearUnreachedRiverFlags, finalizeRiverArraysInPlace; 3 wywołania).
TESTY (własne, na 9782bf793, poziom maksymalny: rivers=high tam gdzie test to przewiduje; pełne mapy rivers medium/high):
 - tsc --noEmit: EXIT=0.
 - map-gen-hash-identity: 20/20 OK, PASS (Ziemia i wszystkie wzorce bez zmian), EXIT=0.
 - river-always-created 15/0; river-sea-buffer 9/0; river-mouth-gap-enforce 4/0; medium-river 29/0; river-interior-coverage 99/0; river-level-density 231/0 (EXIT=0, w tym D5 Mało); river-best-effort 0 FAIL w logu (EXIT potwierdzony w osobnym przebiegu: 22/0 w logu operatora); river-path-adjacency 0 FAIL; tree-proportion --quick: log operatora 56/0 (nie powtarzałem).
 - Cel regresji (własny skrypt zawężony do 2 przypadków z dispatchu, ta sama logika co map-gen-regression-test): pangea s7 mała medium: badOutlet=0 (335 tras, 39 main, 0 bez morza); wyspy s123 standard medium: orphans=0.
 - WŁASNA MUTACJA: (A) sortRiverPathsParentsFirst = identyczność -> pangea s7: badOutlet=1 (test pada); (B) clearUnreachedRiverFlags = no-op -> wyspy s123: orphans=2 (test pada). Oba mechanizmy są konieczne, test dowodowy je rozróżnia. Pliki przywrócone, diff czysty.
 - Liczby pól rzek: kandydat vs baza fc9b7c620 na 10 mapach (mała: kontynenty 7/777/42, pangea 7, wyspy 777 x medium/high) IDENTYCZNE (0% zmiany, nie ma spadku >1%); plus hash 20/20 bez zmian.
 - Nie powtarzałem: pełnego map-gen-regression (~25+ min; log operatora EXIT=0, 14296/14296, 0 sierot), river-grid-coverage (13/4 znana), world-detail (48 znana).
BLOKADY: brak.
ZARZUTY:
 1. (nota, niski) Kryterium czasu Pangea 168x120 Normalnie <= +15% względem b8e312917 nie zostało zmierzone przez Operatora (bramki równoległe; "NIE ZMIERZONO"); ja też nie mierzyłem spokojnie. Ryzyko niskie (funkcje dodatkowe O(n) po trasach/heksach), ale brak dowodu - do pomiaru przez FC/orkiestratora na czystej maszynie.
 2. (nota, niski) Tabela 15 map RIVLEVEL (168x120) nie przeliczona na nowym kodzie przez Operatora; moja próbka 10 map + hash 20/20 wskazują brak zmian, ale 168x120 nie sprawdzone bezpośrednio.
 3. (nota dla właściciela) sortRiverPathsParentsFirst może zmienić kolejność riverPaths w mapach, gdzie dopływ stał przed średnią (hash 20 konfiguracji bez zmian, więc rzadkie) - decyzja o akceptacji kolejności w pliku mapy po stronie orkiestratora.
RUNDY: 1/5 (ocena Evaluatora)
NASTĘPNY KROK: Final Control (Sonnet) - czas na czystej maszynie, ewent. pełny map-gen-regression.
DEPLOY-PUSH: NIE WYKONANO
