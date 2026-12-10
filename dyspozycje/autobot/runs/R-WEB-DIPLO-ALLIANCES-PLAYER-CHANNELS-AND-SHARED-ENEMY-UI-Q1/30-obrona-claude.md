STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1 (ALLYUI)
GOAL: kanały gracza dla wspólnej wojny — obrona po FC FAIL r3 (zarzuty nr 1–5): KROK 3 (wiersz „Wspólny wróg" + podpowiedź + reset/zapis), testy wykonawcze KROKU 2 i 3 z ≥6 mutacjami wiringu, KROK 5 (wiki + bundle; zrzuty UI NIE WYKONANE)
BAZA: 62011f319 (kandydat FC r3). Commit obrony: patrz pole sha w StructuredOutput.
ZAKRES TEJ RUNDY: KROK 3 (zarzut 1, 4), testy wiringu KROKU 2/3 (zarzut 2, 4), wiki + wikiBundle (zarzut 3), uzasadnienie zarzutu 5.

ODPOWIEDZI NA ZARZUTY (Evaluator 5f02c6c5137b4de1ae8006aa8a633a43fcb21daa):
1. KROK 3 — brak wiersza „Wspólny wróg" i podpowiedzi — PRZYJMUJĘ i NAPRAWIONE.
   - diplomacy-factors.ts: nowe pole ContinuousFactorFlags.wspolnyWrogUlgaProguZaufania; wiersz „Wspólny wróg (niższy próg sojuszu)" (pozytywne) TYLKO gdy ulga > 0. Wiersz nie jest częścią sumy Zaufania; nie duplikuje „Wspólna wojna".
   - main.ts getRelationBreakdown: wspolnyWrogUlgaProguZaufania = sharedEnemyReliefForPair(a, b, turn).zaufanie.
   - Podpowiedź: main.ts maybeShowSharedEnemyHint(player, x) — wołana w playerDeclareWarOnOwner (po wypowiedzeniu wojny) oraz w applySharedWarAcceptedByPlayer (po wspólnej wojnie). Pokazuje „<Y> też walczy z <X> — wspólna wojna ułatwia sojusz." tylko gdy Y: nie jest graczem/X/barbarzyńcą/wyeliminowany, gracz zna Y (diplomaticContactEstablishedSet), Y jest w wojnie z X. Raz na klucz gracz-Y-xX (sharedEnemyHintKey).
   - diplomacy-shared-enemy-relief.ts: zbiór podpowiedzi _sharedEnemyHintShown; resetSharedEnemyWarSince czyści go (reset w 6 miejscach nowej gry/wczytania już był — dziedziczy).
   - Zapis/wczytanie: save.ts pole opcjonalne sharedEnemyHintShown (string[]); main.ts eksport w obiekcie zapisu, import przy wczytaniu; import odrzuca śmieci i przyjmuje stare zapisy bez pola (pusty zbiór).
   - Uwaga: tekst podpowiedzi używa nazw cywilizacji (ownerDiploLabel), nie słowa „Cywilizacja Y" — sens i treść zgodne z dispatchem.
2. Testy wykonawcze KROKU 2 i KROKU 3, ≥6 mutacji wiringu — PRZYJMUJĘ i NAPRAWIONE: nowy plik gra/tools/diplo-shared-war-player-request-wiring-test.cjs.
   - Część A (AST na realnym main.ts i diplomacyAudience.ts): W1 sharedWarTargets = sharedWarRequestTargetsFor; W2 onSharedWarRequest = handlePlayerSharedWarRequest; W3 handlePlayerSharedWarRequest woła evaluateSharedWarAcceptance + playerMayDeclareWarOn + applySharedWarAcceptedByPlayer; W4 sharedWarRequestTargetsFor filtruje wojnę A↔X i uprawnienie gracza; W5 rozbicie relacji czyta ulgę przez sharedEnemyReliefForPair; W6 maybeShowSharedEnemyHint w obu punktach wejścia w wojnę; W7 zapis i wczytanie sharedEnemyHintShown; W8 klik przycisku w audiencji woła cfg.onSharedWarRequest(ownerId, x).
   - Część B: 11 mutacji wiringu (M1–M11: brak sharedWarTargets; brak onSharedWarRequest; ocena akceptacji zastąpiona „ok"; brak skutku akceptacji; ulga zerowana; brak podpowiedzi w obu punktach; brak zapisu i wczytania podpowiedzi; klik nie woła silnika; lista celów bez uprawnienia gracza). Wynik: 11/11 wykryte.
   - Część C (wykonawcza, esbuild na realnych modułach): C1 wiersz „Wspólny wróg" obecny tylko gdy ulga > 0, nie zmienia innych wierszy, brak duplikatu; C2 klucz, mark/was, reset czyści podpowiedzi; C3 zapis→wczytanie zachowuje zbiór, śmieci odrzucone, stary zapis = pusty zbiór; C4 ulga tylko dla trwającej wspólnej wojny (zerowa bez wojny).
   - Wynik: 23 zielone / 0 czerwonych.
   - Mutacje wiringu main.ts (zarzut 2: „zakomentowano applySharedWarAcceptedByPlayer → testy zielone") są teraz łapane przez W3/M4.
3. KROK 5 — wiki i wikiBundle — PRZYJMUJĘ część i NAPRAWIONE: docs/encyklopedia/pojecia/wspolna-wojna.md rozszerzone o „Kanały gracza" (propozycja od komputera, przycisk gracz→AI, podpowiedź, wiersz „Wspólny wróg"); gra/src/data/wikiBundle.json REGENEROWANY narzędziem node gra/tools/bundle-wiki-for-game.cjs (22 rozdz. + 186 haseł, ~1353 KB; nie ręcznie). Strażnik wiki-rules-text-guard-test: 18 fraz PASS, 0 FAIL.
   - Zrzuty UI na żywo (Chromium 1920x1080 dpr 2, karta oferty, przycisk w oknie dyplomacji, wiersz „Wspólny wróg", komunikat po akceptacji): NIE WYKONANE w tej rundzie — brak buildu poza repo i scenariusza z hookami testowymi. To jest otwarte (patrz BLOKADY).
4. Reset i zapis dla elementów KROKU 3 (brak testów) — PRZYJMUJĘ i NAPRAWIONE: C2 (reset czyści podpowiedzi), C3 (zapis→wczytanie, śmieci, stare zapisy), W7 (wiring zapisu/wczytania w main.ts), reset w 6 miejscach nowej gry już wiązał resetSharedEnemyWarSince z nowym czyszczeniem.
5. UI KROKU 2 niezweryfikowane wizualnie; wydajność sharedWarRequestTargetsFor — PRZYJMUJĘ część wizualną (NIE ZMIERZONO na żywo, zob. BLOKADY). ODRZUCAM część „wpływ wydajności": sharedWarRequestTargetsFor to pętla po allAiOwnerIdsOnMap (kilkanaście cywilizacji), a w niej getDiploRelation i playerMayDeclareWarOn (sprawdzenia pokoju i uprawnienia, bez pętli wewnętrznych) — koszt O(N) na render, bez pomiaru czasu; czasu NIE ZMIERZONO. ODRZUCAM uwagę „handlePlayerSharedWarRequest nie używa powodu 'czestosc_oferty'": dispatch KROKU 2 wymienia jako odmowę tylko: proponujący w wojnie z A, blokada pokoju/pakt z X, wojna A↔X nie trwa, bramki R1/R2 — częstość dotyczy kanału AI→gracz (cooldown), nie gracz→AI. Dowód: dispatch (KROK 2, lista odmów) i kod evaluateSharedWarAcceptance (brak sprawdzenia cooldownu).

ZMIANY/COMMIT (allowlista tematu):
- gra/src/game/diplomacy-factors.ts (pole + wiersz „Wspólny wróg")
- gra/src/game/diplomacy-shared-enemy-relief.ts (podpowiedź: klucz, mark/was, eksport/import, reset)
- gra/src/game/save.ts (opcjonalne pole sharedEnemyHintShown — poza wprost wymienionym plikiem; zmiana tylko typu, konieczna do zapisu podpowiedzi; zgłaszam jak w r2)
- gra/src/main.ts (import, maybeShowSharedEnemyHint, wywołania w 2 miejscach, ulga w getRelationBreakdown, zapis/wczytanie)
- gra/tools/diplo-shared-war-player-request-wiring-test.cjs (NOWY)
- docs/encyklopedia/pojecia/wspolna-wojna.md (kanały gracza)
- gra/src/data/wikiBundle.json (regeneracja narzędziem)
- dyspozycje/autobot/runs/R-WEB-DIPLO-ALLIANCES-PLAYER-CHANNELS-AND-SHARED-ENEMY-UI-Q1/30-obrona-claude.md (ten raport)

TESTY (gra/, npm ci --ignore-scripts wykonane w worktree; NIE ZMIERZONO: npm run build/dev):
- npx tsc --noEmit: tylko znany błąd src/ui/eventViewport.ts(38,24); zero nowych błędów (po dodaniu pola w save.ts).
- node tools/diplo-shared-war-player-request-wiring-test.cjs: wynik ogólny 23 zielonych / 0 czerwonych (w tym A 8/8 checków AST, mutacje 11/11 wykryte, C 14/14 checków wykonawczych) — exit 0.
- node tools/diplo-shared-war-player-wiring-ast-test.cjs: PASS=13 FAIL=0.
- node tools/diplo-shared-war-engine-r4-test.cjs: 43 pass / 0 fail.
- node tools/diplo-shared-war-player-channels-test.cjs: 106 pass / 0 fail.
- node tools/diplo-shared-war-player-request-test.cjs: 30 pass / 0 fail.
- node tools/diplo-shared-war-offer-wiring-test.cjs: PASS=10 FAIL=0.
- node tools/diplo-shared-war-proposal-test.cjs: WSZYSTKO ZIELONE; diplo-shared-war-engine-test.cjs: 36/0.
- node tools/diplomacy-shared-enemy-relief-test.cjs: ALL GREEN.
- node tools/diplomacy-test.cjs: 149 passed / 0 failed.
- node tools/ai-test.cjs: 297 passed / 0 failed.
- node tools/city-state-alliance-test.cjs: 74 passed / 0 failed.
- node tools/era-war-ally-protects-target-test.cjs: 38 pass / 0 fail.
- node tools/alliance-war-wiring-ast-test.cjs: 23 passed / 0 failed; alliance-full-auto-join-test: 16/0; alliance-war-obligation-test: 14/0.
- node tools/diplomacy-zero-trust-unit-test.cjs: PASS=44 FAIL=0; diplo-war-declare-zero-trust-test.cjs: 45 OK / 0 FAIL; diplo-truce-r4-ai-test.cjs: 24/0.
- node tools/diplo-factors-military-row-current-only-test.cjs: prod pass=20 fail=0 (mutanty łapane: 12).
- node tools/wiki-rules-text-guard-test.cjs: 18 fraz PASS, 3 zakazanych nieobecnych PASS, 0 FAIL.
- NIE ZMIERZONO: 5 bramek referencyjnych z R-PROC-AUTOBOT §Bramki (nie uruchamiano w tej rundzie); tick-brake (brak pliku o tej nazwie w gra/tools); zero-trust-test (brak pliku o tej nazwie — użyto wariantów diplomacy-zero-trust-unit-test i diplo-war-declare-zero-trust-test); testy live w Chromium; zrzuty UI.

BLOKADY:
- KROK 5 — zrzuty UI na żywo (karta oferty AI→gracz, przycisk w oknie dyplomacji, wiersz „Wspólny wróg", komunikat po akceptacji) NIE WYKONANE. To jedyny niezamknięty punkt dispatchu; wymaga buildu poza repo (vite build --outDir poza repo) i scenariusza z hookami testowymi.
- Zachowanie w grze na żywo nie zostało zmierzone: testy są wykonawcze na modułach i strukturalne (AST) na main.ts/diplomacyAudience.ts, nie przeglądarkowe.
- save.ts (opcjonalne pole sharedEnemyHintShown) poza wprost wymienioną allowlistą — do decyzji FC.
- Wydajność sharedWarRequestTargetsFor — NIE ZMIERZONO czasowo.

RUNDY: 3/5 (obrona r3)
NASTĘPNY KROK: Final Control dla KROKÓW 1–4 oraz wiki/bundle. Status tematu FAIL, bo KROK 5 (zrzuty UI na żywo) jest niewykonany; kolejna runda do tego samego ID tylko na zrzuty i weryfikację na żywo.
UWAGI-DLA-ORKIESTRATORA: brak nowych sesji/tematów utworzonych przez Operatora. Znalezisko poza zakresem: test o nazwie zero-trust-test i tick-brake-test wymienione w dispatchu nie istnieją pod tymi nazwami w gra/tools — wpisać do listy bramek.
DEPLOY/PUSH: NIE WYKONANO
