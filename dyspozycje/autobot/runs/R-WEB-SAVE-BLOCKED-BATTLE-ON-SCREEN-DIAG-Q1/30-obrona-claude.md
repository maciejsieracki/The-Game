# R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1 — obrona Operatora (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w `gra/src`)
TEMAT: R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1
GOAL: rozstrzygnąć zmierzeniem na prawdziwej ścieżce UI, czy flaga „bitwa na ekranie” wraca do stanu wolnego (artefakt harnessu czy błąd gry).
BAZA: kandydat be4fce668 (origin/main 63eb95cce), detach; zmiany obrony: `gra/tools/battle-save-flag-live.cjs` (sonda Ctrl+S) i dowody w `evidence/obrona-*`.

## ODPOWIEDZI NA ZARZUTY EWALUATORA

1. **Bramki nieuruchomione przez Operatora — PRZYJĘTE i zamknięte.** Uruchomiłem je sam w tej rundzie (wyniki z surowego wyjścia, log w scratchpadzie):
   - `tsc --noEmit` exit 0
   - `logic-test` LOGIC OK (213/213)
   - `tech-tree-test` 20 pass, 0 fail
   - `research-test` PASSED 33 / FAILED 0
   - `unit-replace-test` 21 × `[OK]`, bez FAIL
   - `combat-test` COMBAT TEST 6/6 pass
   - `unit-power-test` 6 pass, 0 fail
   - `battle-save-disabled-test` Wynik 8 PASS / 0 FAIL
   - `pre-battle-save-test` OK
   - `save-block-pre-capital-test` PASS=26 FAIL=0
   - `save-block-ai-attack-window-test` REAL_FAIL=0 MUTANT_FAIL=0
   Zgodne z tabelą Evaluatora. `npm ci --ignore-scripts` (71 pakietów) i build `vite` do scratchpadu; bez `npm run build`/`dev`.

2. **Brak żywego dowodu na ręczny zapis przy otwartym podsumowaniu — PRZYJĘTE, dodano sondę na żywo.** Harness `gra/tools/battle-save-flag-live.cjs` dostał krok: gdy podsumowanie jest widoczne (wariant inny niż `auto`), wysyła Ctrl+S (klawiatura, a gdy brak efektu — to samo zdarzenie na `window`) i zapisuje, czy podpowiedź „Zapis niedostępny w trakcie bitwy” się pojawiła oraz czy podsumowanie zostało. Wyniki (surowe, `evidence/obrona-probe-*.log`):
   - kont-4242 (auto-kontynuuj): klawiatura `hint=false summaryStillOpen=true`; window `hint=false summaryStillOpen=true`
   - manual-4242: klawiatura `hint=false summaryStillOpen=true`; window `hint=false summaryStillOpen=true`
   - kont-777: klawiatura `hint=false summaryStillOpen=true`; window `hint=false summaryStillOpen=true`
   - manual-777: klawiatura `hint=false summaryStillOpen=true`; window `hint=false summaryStillOpen=true`
   Interpretacja: podsumowanie pozostaje otwarte i nie pojawia się żaden sukces zapisu. Brak podpowiedzi NIE wynika z przejścia zapisu: przyczyna w kodzie to `showHintMessage` (`gra/src/main.ts:18770`) — przy `endTurnInProgress` komunikat jest odkładany (`shouldDeferEotEvents` → `deferredEotHints`) i pokazany dopiero po końcu tury; `notifySaveBlockedByBattle` (`main.ts:43253`) nie przekazuje `showNowDuringEot`. Twarda blokada działa w `persistSaveToSlot` (`main.ts:43297`) i `doQuickSave` (`main.ts:43336`) — zwraca `ok:false` przed jakimkolwiek zapisem. Przy okazji: w trakcie tury AI gracz nie dostaje natychmiastowej informacji, dlaczego Ctrl+S nie działa (ZAUWAŻONE, patrz UWAGI). Menu pauzy z przyciskiem „Zapisz grę” nie jest osiągalne przy otwartym podsumowaniu, bo Escape je zamyka (`main.ts` handler Escape — `hideGamePauseMenu`/`hidePostBattleSummary`); dlatego sonda używa skrótu, a nie przycisku menu. Ścieżka przycisku/menu nie została zmierzona osobno — NIE ZMIERZONO (ograniczenie).
   Dowód: `isPostBattleSummaryOpen` wchodzi w `isSaveBlockedByBattle` (`main.ts:43250`), więc każda ścieżka zapisu przechodzi przez tę samą bramkę `persistSaveToSlot`.

3. **Maksimum ustawień niepełne (suwak puli Pracy) — ODRZUCAM z dowodem.** Suwak „Podział przyrostu Pracy” jest per-miasto (`gra/src/ui/cityPanel.ts` ok. :5444, `procentBudynki`), nie globalny. Zakres: `MIN_PODZIAL_PRACY_BUDYNKI_PERCENT = 50`, `MAX_PODZIAL_PRACY_BUDYNKI_PERCENT = 100` (`gra/src/game/cities.ts:444-445`). Część na ulepszenia = 100 − procentBudynki, więc **maksymalny udział ulepszeń = 50%** i jest on dokładnie domyślnym podziałem gracza (`DEFAULT_PODZIAL_PRACY = { procentBudynki: 50 }`, `cities.ts` / `cityPanel.ts:1117`). Harness nie nadpisuje tego pola, więc gracz w pomiarach jest już na maksimum udziału ulepszeń. Wartość „33%” z zarzutu nie ma potwierdzenia w kodzie; NIE ZMIERZONO dla innych poziomów. Maksimum uznane: udział ulepszeń 50% (procentBudynki 50). Dla samej flagi bitwy podział Pracy nie wpływa na blokadę (blokada zależy tylko od sceny i podsumowania).

4. **Ziarno 4242 zweryfikowane tylko z evidence operatora — ODRZUCAM.** Dowody dla ziarna 777 istnieją i są w repo: `evidence/live-auto-777.json`, `evidence/live-kont-777.json`, `evidence/live-manual-777.json` (wariant B: T3–T6 pominięte „bitwa na ekranie”; C i A: zapis w każdej turze). Dodatkowo w tej rundzie na żywo: `obrona-probe-kont-777.log` pokazuje `[Autosave] ... tura=2..N` po zamknięciu podsumowania. Zgodne z własnym pomiarem Ewaluatora (auto pomija T3–T5; auto-kontynuuj i manual zapisują w T2–T5).

5. **Komunikat „Zapis niedostępny w trakcie bitwy” przy otwartym podsumowaniu może mylić — ODRZUCAM jako zarzut błędu, PRZYJMUJĘ jako uwagę.** Flaga działa zgodnie z zamierzeniem (`main.ts:43250`). Treść komunikatu to decyzja produktowa/tekstowa dla właściciela — NIE rozstrzygam jej tutaj i NIE zmieniam kodu. Wpis do UWAG-DLA-ORKIESTRATORA (kandydat pytania ABC, decyzja orkiestratora zgodnie z zasadami turnieju).

## ROZSTRZYGNIĘCIE (bez zmiany)

Flaga „bitwa na ekranie” nie wraca do stanu wolnego po zamknięciu podsumowania: w wariantach C (auto-kontynuuj) i A (manual) autozapis działa w każdej turze po zamknięciu (ziarna 4242 i 777). Wariant B (replika r2, podsumowanie niezamykane) pomija zapis, bo podsumowanie nadal jest otwarte. Wniosek bez zmian: artefakt harnessu, nie błąd gry — zgodnie z raportem rundy 1.

## ZMIANY I COMMIT

- `gra/tools/battle-save-flag-live.cjs`: sonda Ctrl+S przy podsumowaniu (klawiatura + window), wpis `trace.probe` (ten sam mechanizm, nic w `gra/src`).
- `dyspozycje/autobot/runs/R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1/evidence/obrona-probe-*.{json,log}`: surowe dowody sondy.
- `dyspozycje/autobot/runs/R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1/30-obrona-claude.md` (ten plik).

## TESTY / BRAMKI

- Bramki z dispatchu: wszystkie wyniki jak w punkcie 1 (surowe wyjście, exit 0 dla każdej).
- Sonda na żywo: 4 przebiegi (kont-4242, manual-4242, kont-777, manual-777), 4 tury każdy; w kont/manual autozapis `tura=2..5` po zamknięciu podsumowania (`obrona-probe-*.log`).
- Build: `node ./node_modules/vite/bin/vite.js build --outDir <scratchpad>/dist-battleflag`.

## BLOKADY

- Ścieżka „Zapisz grę” z menu pauzy przy otwartym podsumowaniu NIE ZMIERZONA (Escape zamyka podsumowanie; skrót Ctrl+S użyty jako proxy tej samej bramki `persistSaveToSlot`).
- Treść komunikatu przy otwartym podsumowaniu: decyzja właściciela, nie rozstrzygana.

## UWAGI-DLA-ORKIESTRATORA

1. Kandydat pytania ABC (nie zadawałem): treść komunikatu blokady przy otwartym podsumowaniu w trakcie tury AI. Obecnie komunikat jest odkładany do końca tury (`shouldDeferEotEvents`), więc gracz nie widzi go od razu po Ctrl+S. Warianty do rozstrzygnięcia przez właściciela: (A) zostawić jak jest, (B) pokazać komunikat natychmiast (przekazać `showNowDuringEot`), (C) zmienić treść na „Zapis po zamknięciu podsumowania”. To jest wpływ na grę (informacja dla gracza), więc właściwy kanał to pytanie ABC wg zasad.
2. Harness r2 (`autosave-retry-ai-window-live.cjs`) nie obsługuje „Kontynuuj” — do przyszłych pomiarów używać `battle-save-flag-live.cjs`.
3. Zarzut 3 (33%) wymaga osobnego wyjaśnienia, jeśli orkiestrator chce mierzyć suwak globalny; w kodzie nie ma globalnego suwaka puli Pracy o takim domyślnym.

BLOKADY-GATE: brak (wszystkie bramki z dispatchu zielone w tej rundzie).
RUNDY: 2/5
NASTĘPNY KROK: orkiestrator: Evaluator weryfikuje odpowiedzi na zarzuty 1–5 i sondę (`evidence/obrona-probe-*`); po zgodzie — zamknięcie jako „artefakt harnessu, zero zmian w grze”.
DEPLOY/PUSH: NIE WYKONANO
