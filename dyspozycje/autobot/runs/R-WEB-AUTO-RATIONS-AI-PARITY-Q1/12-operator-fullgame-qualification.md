# Operator — kwalifikowana próba pełnej gry: Auto-Żywienie z zapasów

Data: 2026-12-02. WIP: `2c0a24602b9c208318e7dfed3528e663bcea7738`. Operator gpt-6-luna/high. Zakres kwalifikacji z `00-dispatch.md`, kontynuacja po raportach 10/11/20.

## Środowisko i izolacja

- Worktree `/dev/shm/ration-choice-wip`, gałąź `codex/auto-rations-stockpile-choice`, przed próbą HEAD zgodny z WIP zlecenia.
- Przed startem: overlay `/` 100% (0 wolnego); `/dev/shm` 983 MB wolnego. Budowa Vite (106 MB) i Chromium profile zostały skierowane do `/dev/shm`.
- Sprawdzenie `pgrep`/`ps` nie wykazało aktywnego Chromium przed uruchomieniem; znalezione procesy Chrome były zombie. Po bieżącej próbie nie uruchamiam kolejnego Chromium, zgodnie z żądaniem orkiestratora oczekującym na task #241.

## Próba żywej gry — częściowa

Zbudowano produkcyjny Vite bundle z WIP HEAD i uruchomiono go w Chromium headless przez HTTP localhost. Harness użył `?civTest=1` oraz istniejącego `__nnsMeasureDebug.startGame()` — to wywołuje realne `doStartGame()`; wybrano seed `687221`, małą mapę, 4 typy cywilizacji i 1 miasto-państwo. Po zakończeniu nakładki generowania mapy harness założył miasto przez istniejący `foundFirstCity()`.

- Świat doszedł do tury 1, 8 miast, flaga oczekiwania na pierwsze miasto wyłączona.
- Z otwartego HUD-owego chipu Spichlerza przejście do produkcyjnego panelu Spichlerza i checkbox „Korzystaj z zapasów”: stan przed `off`, po zmianie `on`.
- `__eraTestDebug.endTurn()` wywołał produkcyjną ścieżkę tury; stan zmienił się z tury 1 na 2.
- Interakcja z overlayem panelu Spichlerza przechwyciła klik przycisku menu pauzy. Próba nie doszła do zapisu/wczytania przez menu, a odczyt prognozy w tej próbie nie został utrwalony w artefakcie. Nie deklaruję zgodności podglądu z wynikiem z tej próby.
- Brak błędów logiki odnotowanych przed przerwaniem etapu zapisu. Brak screenshots w repo; tymczasowe build/profile pozostały w `/dev/shm`.

Status bramki pełnej gry: **WSTRZYMANY / niezakwalifikowany**. Dowiedziono przełączenia ustawienia i produkcyjnego końca tury na żywym świecie; wymagane pozostaje ponowienie preview-vs-actual oraz save/load przez menu. Pierwsza poprawka harnessu powinna zamknąć `.civ-emp-close[data-close]` przed menu pauzy, odczytać checkbox po ponownym wczytaniu i utrwalić forecast/stan zapasu w JSON. Nie należy traktować API roundtrip z testów komponentowych jako substytutu interakcji menu.

## Testy uruchomione ponownie

- `npm run typecheck` — PASS.
- `auto-wyzywienie-flow-balance-test.cjs` — 22/22.
- `auto-wyzywienie-live-recalc-test.cjs` — 65/65.
- `auto-wyzywienie-kosztarmii-kryterium-test.cjs` — 18/18.
- `autowyzywienie-rowny-wzrost-test.cjs` — 60/60.
- `auto-wyzywienie-bilans-clamp-test.cjs` — 22/22.
- `default-food-ration-test.cjs` — 26/26.
- `pr141-saveload-mp-f05-g11-behavior-test.cjs` — PASS; ograniczona egzekucja źródłowa, nie pełna gra ani nowe pole Auto-Żywienia.
- Łącznie powyżej: 213 asercji. Chromium test kontrolki 91/91 oraz pozostałe testy 304/304 są udokumentowane jako odtworzone w `20-evaluator-stockpile-choice.md`; w tej kontynuacji nie odpalono nowego Chromium po zakończeniu bieżącego runu.
- `git diff --check` — PASS.

## Werdykt Operatora

**WSTRZYMANY / BLOCKED — kwalifikacja pełnej gry nieukończona.** Bez zmian w logice produktu. Należy wznowić test po zwolnieniu slotu Chromium przez #241, zamknąć panel Spichlerza przed wejściem do menu, zapisać grę przez pauzę, wczytać slot przez tę samą pauzę, sprawdzić, czy checkbox nadal jest włączony oraz porównać preview do rzeczywistego przyrostu zapasu.
