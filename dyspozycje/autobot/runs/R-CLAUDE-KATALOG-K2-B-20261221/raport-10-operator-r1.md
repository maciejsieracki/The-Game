STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-KATALOG-K2-B-20261221
GOAL: front kreatora nowej gry pobiera macierz cywilizacja x epoka jednym wywolaniem civ_availability_batch (kontrakt K2-A de3881404)
ZMIANY/COMMIT: 6df0f4a1adcc3f8d9f0dbae8019822c1a4510b95 (src-tauri/frontend-v2/src: controller/newGameCatalog.ts, controller/newGameQueries.ts, main.ts + testy newGameCatalog.test.mjs, newGameQueries.test.mjs). Reader: extraQueries.civAvailabilityBatch -> civ_availability_batch, walidacja civAvailabilityBatch (dlugosc/boole/niespodziewany wynik); planCivAvailabilityBatch + availabilityMapFromBatch; main.ts prepareQueries: petla N wywolan zastapiona jednym zadaniem (razem z reszta katalogu). Typy zawezone, bez as unknown as. Semantyka UI bez zmian.
TESTY: pomiar IPC przy otwarciu kreatora (test, atrapa silnika, 15 civ x 5 epok = 75 komorek): PRZED 25 wywolan (unikalne komorki; w main.ts dodatkowo 1 baza = 26), PO 1. Batch == wyniki pojedyncze (test rownowaznosci). tsc --noEmit 0 bledow; wszystkie *.test.mjs pass (newGameCatalog 18, newGameQueries 4, reszta bez zmian); npm run check OK; harness:mapa-duza rc=0; git diff --check OK. Pomiar na prawdziwym katalogu natywnym NIE_ZMIERZONO (bez uruchamiania Tauri).
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
