# R-WEB-SAVESTATEFIX-AI-RESUME-RECOVERY-Q1 — odzyskanie i diagnoza

## Werdykt

**NIEPOTWIERDZONE / blokada testu live.** Odzyskane SAVESTATEFIX i obecny kod dowodzą ciągłości zapisu/odczytu istniejących danych oraz wymuszonego round-trip flag sesji; nie dowodzą naturalnej ścieżki z niepustym `aiCmdResume`. Chromium nie uruchomiono zgodnie z dyspozycją (#241 / zajęte zapasy). Nie zmieniono produktu, nie zbudowano aplikacji, nie pushowano.

## Identyfikatory i odzyskane materiały

- Dispatch: commit `435131764a3f28ca3c3d464ca4407a2336969171`, ścieżka `dyspozycje/autobot/runs/R-WEB-SAVESTATEFIX-AI-RESUME-RECOVERY-Q1/00-dispatch.md`.
- Zdalny main po odświeżeniu: `0cdf93d0f0d5e9495ad39152ad150ab79c100ff4` (ROBOCZA FALA 950).
- Dawne próby: `5870af93fd0d70a364c051b16b4f4bd480c88957`; raporty Evaluatora/FC: `3e99b98ca44f6896f57b3da61568b96ad8a33b6a`.
- Wcześniejszy stan odzyskiwania: `/dev/shm/recover-civ-report.md`, SHA-256 `ac9bab8ec9d9a239abd61a4fea3f5b4d8bff5dfc58b2978c27a287f3a349a265`.
- Raport tej rundy: `/dev/shm/recover-civ-resume-report.md`.

Nie znaleziono późniejszego patcha/testu z naturalnym `aiCmdResume` na aktualnych refach po fetchu `main` i `codex/auto-infra-roads-frontier-intake`. Odzyskana runda SAVESTATEFIX pozostaje ograniczona do forced-state probe; brakuje surowego logu naturalnego starcia. Historyczne raporty nie są przodkami obecnego main, ale zapisują wcześniejszy probe na bazie FALA 948.

## Ustalenia z kodu FALA 950

- Naturalny kandydat istnieje: w `gra/src/main.ts` obsłużenie komendy AI `attack`, gdy roster obrońcy zawiera ownera `0`, tworzy `aiCmdResume={ownerList, ownerIdx, commands, cmdIdx: ci+1}`, ustawia `aiTurnAwaitingBattle=true` i wywołuje `launchIncomingMapFieldBattle()` (okolice linii 48902).
- Przy domknięciu realnej bitwy `finishIncomingBattleUi()` ustawia `battleUiResolving=true`, odświeża UI, wywołuje `onResolved()`, a następnie zdejmuje flagę w `finally` (okolice 39448–39500). Komentarz w kodzie wyjaśnia, że to synchroniczne okno chroni `aiCmdResume` przed uznaniem za osierocone.
- Callback `onResolved` uruchamia `runAiPhaseThenFlush(runAiPhase,...)`. `runAiPhase` odczytuje owner listę/indeksy/komendy do lokalnych zmiennych i zeruje `aiCmdResume` przed dalszym asynchronicznym AI (okolice 46374–46385). Zatem obserwator przeglądarkowy nie może wstrzyknąć się pomiędzy UI refresh a callback; próba naturalna wymaga synchronicznego, testowego zaczepu w tej granicy.
- `persistSaveToSlot()` odrzuca zapis wyłącznie przy widocznej scenie bitwy lub podsumowaniu (`isSaveBlockedByBattle()`), oraz przed stolicą. Flagi `aiTurnAwaitingBattle`, `battleUiResolving` i obiekt `aiCmdResume` są stanem sesji, nie polami snapshotu `buildSaveGameSnapshot()`. `loadGameFromSlot()` zaczyna od `prepareSessionForLoad()`, który woła `resetEndTurnBlockers()` i zeruje `aiCmdResume` oraz blokery. To wyjaśnia zakres dawnego wymuszonego round-trip; nie stanowi dowodu, że komenda wznowienia przeżywa reload.

## Dowody testowe odzyskane (bez rerun)

- Raporty Evaluatora/FC: `PASS-WITH-NOTES`; test pól save/load `29 PASS / 0 FAIL`, `node --check` obu runnerów PASS, zgodność A/B tury 4–9 `6/6`, mapa licznika wonder dokładnie odtworzona.
- Forced probe: save accepted, production load returned, `canEnd=true`, zero page errors. Ograniczenie jawne: ustawiono flagi testowym hookiem; nie było realnej bitwy ani niepustego `aiCmdResume`.
- W tej rundzie nie odpalono testów ani Chromium. Powyższe statusy pochodzą z odzyskanych raportów, nie są świeżym rerunem.

## Następny krok po zwolnieniu slotu

Przygotować wyłącznie testowy zaczep (poza produkcyjnym diffem) w `finishIncomingBattleUi` przed `onResolved`: wymusić prawdziwy AI attack na jednostkę gracza, asercjami zalogować `aiCmdResume`/flag w stanie rzeczywistym, wykonać synchroniczne wejście w produkcyjne `persistSaveToSlot`, potem produkcyjny load i odnotować, czy zapisany stan pozwala kontynuować komendę. Należy odróżnić world-state save od odtworzenia komendy AI: obecny snapshot/reset wygląda na nietrwałość komendy; jeśli wymóg to resume po reload, będzie potrzebna odrębna kwalifikacja produktu i bramek. Dotychczasowy browser slot i test nie zostały uruchomione.
