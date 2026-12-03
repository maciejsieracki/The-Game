STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-AUTOSAVE-RETRY-AFTER-AI-BATTLE-WINDOW-Q1
GOAL: autozapis rotacyjny pominiety w oknie ataku AI ponawia sie raz po zamknieciu okna (bez podwojnego zapisu, bez zmiany formatu, reczny zapis nietkniety).
ZMIANY/COMMIT: kandydat 8c6d58520; git merge-base --is-ancestor 63eb95cce 8c6d58520 = TAK. diff --stat vs baza: 6 plikow, 343 wstawien (main.ts +35/-1, autosave-retry-ai-window-live.cjs +187, autosave-retry-ai-window-test.cjs +77, save-block-ai-attack-window-test.cjs 1 linia, 2 raporty). Allowlista: OK (main.ts tylko autozapis/blokada; brak gra/data, WERSJE.md, gra-robocza, rust-port).
TESTY (wlasne, surowe wyjscie):
- autosave-retry-ai-window-test.cjs: "OK: autosave-retry-ai-window (strukturalny)", rc=0, mutanty per miejsce czerwone (porazki=2/1).
- save-block-ai-attack-window-test.cjs: REAL_FAIL=0 MUTANT_FAIL=0.
- tsc, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, battle-save-disabled, pre-battle-save, save-block-pre-capital: NIE_ZMIERZONO (brak gra/node_modules w worktree, wolne 979 MB na dysku; npm ci/vite build niewykonalne bez ryzyka dla innych slotow).
- Test zywy w Chromium czerwony->zielony: NIE_ZMIERZONO / NIESPELNIONY. Obrona potwierdza: 0 pominiec przez okno AI w 6 turach, baza nie uruchomiona.
OCENA ZARZUTOW: 1 slusznie (kryterium binarne dispatchu niespelnione; brak dowodu zywego) -> NAPRAW. 2 naprawione przez obrone (mutanty per miejsce czerwone, potwierdzone moim przebiegiem). 3 slusznie, test strukturalny nie jest dowodem zachowania -> NAPRAW. 4 slusznie: hook .then po wznowionej fazie AI nie sprawdza endTurnInProgress, a zwykly autozapis EOT (main.ts ~44249) nie jest bramkowany flaga; mozliwy podwojny zapis tej samej tury lub zapis w trakcie EOT. Dodatkowa uwaga: flaga ustawiana jest tylko w doRotatingAutosave, wywolywanym w sekwencji EOT po fazie AI; nie wykazano, ze pominiecie przez okno w ogole zachodzi w tym miejscu (mozliwy martwy kod) -- wymaga dowodu zywego lub haka testowego.
BLOKADY: brak dowodu zywego czerwony->zielony; ryzyko podwojnego zapisu nierozstrzygniete; brak haka wymuszajacego okno w chwili autozapisu EOT; srodowisko: dysk 979 MB.
RUNDY: 3/5 (FC po rundzie 2 obrony); ostatni werdykt Evaluatora FAIL; brak decyzji wlasciciela (inzynierska).
NASTEPNY KROK: runda Operatora z (a) guardem endTurnInProgress/dedupem w retryPendingAutosaveAfterAiWindow (np. pamietanie ostatniej zapisanej tury), (b) zywym testem w Chromium z wymuszonym oknem w EOT na bazie (czerwony) i kandydacie (zielony) z logami [Autosave] i numerami tur, (c) pelne bramki (tsc itd.). Wymaga >= 4 GB wolnego dysku.
DEPLOY/PUSH: NIE WYKONANO
