# 20-evaluator-claude-r4 — R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (runda 4/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1
GOAL: niezależna ocena kandydata 9f76d15e9 (baza 1f45ba7290b1ab930a7f06c6ac9168f8cfe9e4c4); Evaluator nie wydaje werdyktu końcowego.
ZMIANY/COMMIT: allowlista OK — `git diff --name-only 1f45ba729..9f76d15e9` = tylko runs/R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1/{10-operator-claude-r4.md, evidence/*}. ZERO zmian w gra/ (kod = 1f45ba729), brak osłabionych testów, brak zmian logiki gry.

## Zarzuty

1. (BLOKUJĄCY) Operator nie ustalił mechanizmu regresji "0 sierot" i wskazał go błędnie. Raport §1 zgaduje "etapy po pruneOrphanRiverPaths / trimRiverPathRings" i zostawia NIE_ZMIERZONO. Dowód Evaluatora (zmierzone): przyczyną jest luka w WERYFIKATORZE, nie w generatorze. `verifyRiverNetworkConnectivity` -> `buildOceanReachableRiverHexKeys` (gra/src/map/gen-helpers.ts:8773) uznaje cieki `short` za podłączone tylko gdy masa lądu ma 8..RIVER_TREE_SHORT_STREAM_MAX_MASS (=56) pól i NIE sprawdza `isRiverCoastStreamsLarge()`, w przeciwieństwie do l. 9719 (ten sam warunek tam uwzględnia wariant B). Krótkie rzeki B leżą z definicji na lądach 57+, więc ich heksy są liczone jako sieroty mimo dojścia do morza. Eksperyment: seed 42 kontynenty, rivers=medium, standardowy: B włączone = orphans 395 (87 short, 2259 hex rzeki; zgodnie z evidence r3 = 395); B wyłączone = 0 (13 short, 1802 hex); B włączone + jednowierszowa lokalna zmiana l. 8773 na `(isRiverCoastStreamsLarge() || size <= RIVER_TREE_SHORT_STREAM_MAX_MASS)` = orphans 0 przy IDENTYCZNYCH 2259 hex/371 ścieżkach. Czyli bramka sieci rzek czerwona jest skutkiem niedokończonej integracji B z weryfikatorem (dispatch r1 mówił wprost o rozszerzeniu wyjątku na wszystkie lądy od 8 pól), a rekomendacja operatora "osobny temat naprawy orphans / kandydat nie nadaje się" opiera się na błędnej diagnozie. (Zmiana lokalna cofnięta, w commicie jej nie ma.)
2. (BLOKUJĄCY) Runda nie spełnia kryterium binarnego dispatchu r4 w 2 z 3 punktów: (a) zrzuty z Chromium NIE wykonane ("NIE_ZMIERZONO", bundle nie zbudowany) — zastąpione zrzutami schematycznymi z pngjs/canvas, czego dispatch wprost zabronił jako substytutu; (b) sekcja "Sieć rzek + dopływy" porównana z bazą tylko na 8 mapach (podzbiór), bez pełnych 40 — akceptowalne jako realna próba, ale razem z pkt 1 nie domyka tematu. Operator mimo to był w stanie podać próbkę — ta część OK.
3. Sprzeczność wewnętrzna raportu: §5 mówi "zakończony pełny przebieg", a BLOKADY pkt 4 "pełny map-gen-regression nie zakończony ... sekcja pangea w toku". Nieczytelny stan dowodu. Dodatkowo §4: logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power oznaczone NIE_ZMIERZONO (kod niezmieniony względem r3, więc ryzyko niskie, ale kryterium wymagało zielonych bramek). Evaluator ich w tej rundzie nie powtarzał (kod bez zmian poza dokumentami).
4. Sekcja "Pangea nieregularna" FAIL 4/5 w map-gen-regression nie porównana z bazą (NIE_ZMIERZONO) — nie wiadomo, czy to regresja. Nie sprawdzono (Evaluator też nie, zbyt długi przebieg) — pozostaje otwarte.
5. Wniosek o pokryciu (0,846 -> 0,673 na Ziemi 168x120 s7) jest wiarygodny co do mechanizmu (identyczne drzewa główne r2 vs r3, różnica tylko w liczbie krótkich rzek; sumy 5585/3779 orphanów z evidence zgodne z plikami), ale operator sam przyznaje brak metryki "najdalszy ląd od rzeki" i traktuje to jako decyzję właściciela; obserwacja Evaluatora: pokrycie 0,771 dla 84x60 s42 odtworzone dokładnie (100 rzek, 27 short). Nie jest zarzutem do kodu, tylko luką w opisie skutku dla gracza.
6. Higiena: raport wspomina pliki pomocnicze w gra/tools (.river-*-bundle.cjs) niecommitowane, a w evidence "przypadkowe" PNG z poprzedniej rundy (q47b-r4-168x120..., q47b-r4-84x60...) pozostawione w worktree — niejasne, czy są w commicie (w diffie ich nie ma; w commicie są wyłącznie `q47b-r4-schemat-*.png`). Drobne.

## Odtworzone bramki (kandydat 9f76d15e9 = kod 1f45ba729), surowe wyniki
- tsc --noEmit: czysto (brak wyjścia).
- river-tree-proportion-test --quick: 68 pass / 0 fail (w tym mutacja trybu drzewa OFF czerwona).
- river-coast-streams-q47b-test: 10 pass / 0 fail (A..F; A=13 krótkich na 57+, F mutacja B wyłączone = 0).
- river-mouth-gap-enforce-test: 4 pass / 0 fail (kontynenty s42 i pangea s7, worst 7).
- Pomiar 84x60 kontynenty s42 B: rivers 100, short 27, worstGap 7, pokrycie 0,771, lądy bez rzeki 0 — zgodne z raportem operatora.
- Sieć rzek: B włączone orphans 395 (seed 42 kontynenty medium), B wyłączone 0, B włączone + łatka weryfikatora 0 (patrz zarzut 1).
- NIE powtarzałem: logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power (kod bez zmian względem r3), 5 pozostałych map pomiarowych, pełny map-gen-regression (zbyt długi), Chromium.
- Własna mutacja: łatka weryfikatora (zarzut 1) wykazała, że czerwień bramki sieci jest wywołana wyłącznie warunkiem l. 8773; kod gry nie był modyfikowany w commicie.
- Obciążenie: nproc 4, loadavg 5–7.

## UWAGI-DLA-ORKIESTRATORA
- Rekomendowana naprawa (minimalna, w allowliście gen-helpers.ts): w `buildOceanReachableRiverHexKeys` (l. ~8773) i spójnie w l. ~9121 / ~12415 dopuścić cieki `short` na masach >= 8 gdy `isRiverCoastStreamsLarge()`. Po poprawce potwierdzić pełną sekcję "Sieć rzek" (orphans 0 na 40 mapach) i że dla B wyłączonego nic się nie zmienia (hash/determinizm). Potem dopiero decyzja o pokryciu.
- Zapisy: bez zmian (stare zapisy bez mapSnapshot dostają inną sieć rzek).

RUNDY: 4/5
NASTĘPNY KROK: runda 5 — Operator naprawia warunek weryfikatora (zarzut 1), potwierdza 0 sierot na pełnej sekcji, zrzuty z Chromium; Final Control wydaje werdykt.
DEPLOY/PUSH: NIE WYKONANO
