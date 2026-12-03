# R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1 — raport Operatora (runda 1/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w `gra/src`)
TEMAT: R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1
GOAL: rozstrzygnąć zmierzeniem na prawdziwej ścieżce UI, czy flaga „bitwa na ekranie” po pierwszej bitwie wraca do stanu wolnego (artefakt harnessu czy błąd gry).
BAZA: origin/main 63eb95cce910b7fe304a3b366c0d98d4d0d3a789 (worktree detach, bez zmian w `gra/src`).

## ROZSTRZYGNIĘCIE: ARTEFAKT HARNESSU (zamierzone zachowanie gry)

Harness r2 (`autosave-retry-ai-window-live.cjs`) kliknął „Auto” w oknie przedbitewnym (`doMapAutoResolve`, bez `BattleScene`), a w `dismissBlockers` nie obsługiwał przycisku „Kontynuuj” podsumowania bitwy. Podsumowanie (`showPostBattleSummary`, z-index 10100) zostało otwarte do końca przebiegu, więc `isPostBattleSummaryOpen()` pozostawało `true`. Zapis był pomijany z powodem „bitwa na ekranie” — to jest zamierzone zachowanie: flaga obejmuje ekran podsumowania (komentarz w `main.ts` przy `isSaveBlockedByBattle`).

Po zamknięciu podsumowania realnym kliknięciem flaga schodzi do zera (wariant C) i po realnie przeprowadzonej bitwie ręcznej (wariant A) — autozapis działa w każdej kolejnej turze.

## CYKL ŻYCIA FLAGI (kod, stan 63eb95cce)

- `gra/src/main.ts:43250` `isSaveBlockedByBattle() = isBattleSceneOpen() || isPostBattleSummaryOpen()`; autozapis pomija turę z powodem „bitwa na ekranie” w `gra/src/main.ts:43479`.
- Składnik 1, scena: `gra/src/battle/battleSceneOpen.ts:23` (`markBattleSceneOpen`, Set, idempotentne) wołane z konstruktora `gra/src/battle/battleScene.ts:3637`; zdejmowane w `dispose()` (`battleScene.ts:3863`). `dispose()` wołają: `main.ts:38897` (ręczna bitwa, w callbacku podsumowania), `main.ts:39683` (callback podsumowania), `main.ts:42718` (oblężenie, `afterSummary`), `main.ts:42837` (duża bitwa, od razu po wyniku), `battleScene.ts:3444` („Wycofaj się” — dispose, potem onCancel).
- Składnik 2, podsumowanie: `gra/src/ui/postBattleSummary.ts:576` `showPostBattleSummary` ustawia `overlayEl`; `:589` `hidePostBattleSummary` zeruje; `:597` `isPostBattleSummaryOpen() = overlayEl !== null`. Zamykają je: przycisk (`buildContinueButton`, ok. :505), Esc (`handlePostBattleEscape`) i Enter (`attachKeyboard`).
- Ścieżka „Auto” (`main.ts:38822`, `doMapAutoResolve`) nie tworzy sceny; blokuje wyłącznie podsumowanie.
- Nie znaleziono ścieżki, w której po prawidłowym zamknięciu UI flaga zostaje. Nie wprowadzono poprawki.

## POMIAR ŻYWY (Chromium, realny bundle `vite build`, tryb war)

Ustawienia (harness, jak r2): Trudny, koszty Wysoki (`kosztJednostekPace: wysoki`), `civTypesCount: 14`, jakość mapy i renderu Wysoka, `battleAlwaysManual: true`, barbarzyńcy trudny, dyplomacja-wojna trudna, kultura/religia trudny (kulturaReligiaLevel i AI), `wzrostLudnosciPace: wysoki`. Uwaga: nie zweryfikowałem, czy każdy suwak ma tu wartość maksymalną (np. suwak puli Pracy na ulepszenia pozostał domyślny w tym harnessie) — NIE ZMIERZONO dla pozostałych suwaków.

Wojna z najbliższą AI, jednostki AI przy stolicy; okno przedbitewne w turze 1 (`windows: [{turn:1}]` we wszystkich przebiegach).

Warianty: B = replika r2 („Auto”, podsumowanie niezamykane); C = „Auto” + klik „KONTYNUUJ”; A = ręczna bitwa („Start” → „Pomiń do wyniku” → ekran porażki → „POWRÓT NA MAPĘ”, realne kliknięcia).

| ziarno | wariant | krok po bitwie | stan blokady (log `[Autosave]`) | autozapisy w 3 kolejnych turach |
|---|---|---|---|---|
| 4242 | B (r2) | T2 | zapis OK (slot 1) | — |
| 4242 | B (r2) | T3, T4 (przebieg diag: T3–T4; przebieg 5 tur: T3–T6) | POMINIĘTE „bitwa na ekranie” | 0/3 |
| 4242 | C (Kontynuuj) | T2–T6 | zapis OK każdej tury | 3/3 |
| 4242 | A (UI do końca) | T2–T5 | zapis OK każdej tury | 3/3 |
| 777 | B (r2) | T2 OK; T3–T6 | POMINIĘTE „bitwa na ekranie” | 0/3 |
| 777 | C (Kontynuuj) | T2–T6 | zapis OK każdej tury | 3/3 |
| 777 | A (UI do końca) | T2–T6 | zapis OK każdej tury | 3/3 |

Dowód stanu w B (ziarno 777, T3): widoczne nakładki z-index >= 1000: ekran „ODKRYŁEŚ NOWĄ CYWILIZACJĘ” (9650, ZAMKNIJ), podsumowanie bitwy „Hetyci” (10100, przycisk KONTYNUUJ). Bez klika KONTYNUUJ flaga trwa. Przycisk jest renderowany z CSS jako wielkie litery (innerText = „KONTYNUUJ”).

Ślad kliknięć (trace w JSON): A — `deploy` → `skip` (raz) → ekran porażki w scenie → `POWRÓT NA MAPĘ` (kliknięcie `close`); C — `auto` → `close` (Kontynuuj).

## ZAŁĄCZNIKI (dowody surowe)

Katalog: `dyspozycje/autobot/runs/R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1/evidence/`:
- `live-auto-4242.json`, `live-auto-4242-diag.json` (diagnostyka nakładek), `live-auto-777.json` — wariant B
- `live-kont-4242.json`, `live-kont-777.json` — wariant C
- `live-manual-4242.json`, `live-manual-777.json` — wariant A
Harness: `gra/tools/battle-save-flag-live.cjs` (argv: dist, out, seed, war, tury, wariant auto|auto-kontynuuj|manual).

## TESTY / BRAMKI

- Zmiany w `gra/src`: brak (zero zmian w grze, więc bramki jednostkowe nie były wymagane do decyzji).
- NIE URUCHOMIONO z listy dispatchu: tsc, logic 213, tech-tree 20, research 33, unit-replace, combat, unit-power, battle-save-disabled 8/0, pre-battle-save OK, save-block-pre-capital 26/0, save-block-ai-attack-window REAL_FAIL=0 MUTANT_FAIL=0. Powód: brak zmian w kodzie; nie zostały uruchomione w tej rundzie.
- Pomiar żywy: wykonano jak wyżej (dwa ziarna, trzy warianty); harness nie stworzył zmian w repo poza plikiem narzędziowym.
- Build: `node ./node_modules/vite/bin/vite.js build --outDir <scratchpad>/dist-battleflag --emptyOutDir` po `npm ci --ignore-scripts`, bez `npm run build`/`dev`.

## UWAGI-DLA-ORKIESTRATORA

1. Zamierzone (wg kodu i komentarzy): podsumowanie bitwy oraz ekran porażki w scenie blokują zapis do zamknięcia. Komunikat „Zapis niedostępny w trakcie bitwy” pada także dla otwartego podsumowania — to może być myląca etykieta dla gracza, ale nie błąd flagi. Decyzja, czy zmienić treść/zachowanie, należy do właściciela (pytanie ABC, nie zmieniałem).
2. Wcześniejszy wynik r2 („zapis zablokowany w turach 3–9”) należy zamknąć jako artefakt harnessu: nie zamykał podsumowania KONTYNUUJ. Wniosek do wpisu w rejestrze: „brak błędu gry; artefakt harnessu (BATTLEFLAG)”.
3. Harness `autosave-retry-ai-window-live.cjs` (r2) do przyszłych pomiarów wymaga obsługi KONTYNUUJ — obecny `dismissBlockers` jej nie obsługuje.
4. Ekran porażki w scenie („POWRÓT NA MAPĘ”) pozostawia otwartą scenę, dopóki gracz nie kliknie — zgodne z projektem (R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP).
5. Zaobserwowano też wyskakujący ekran „ODKRYŁEŚ NOWĄ CYWILIZACJĘ” (z-index 9650) w turze 1–2; nie blokuje zapisu.

BLOKADY: brak (poza gate'ami z listy niewykonanymi w tej rundzie, zob. TESTY).
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator: Evaluator weryfikuje tabelę i artefakt; zamknięcie tematu jako „artefakt harnessu” bez zmian w grze, lub decyzja właściciela o treści komunikatu dla otwartego podsumowania (pytanie ABC, jeśli chce).
DEPLOY/PUSH: NIE WYKONANO
