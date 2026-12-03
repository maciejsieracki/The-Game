# R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1 — raport Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-SAVE-BLOCKED-BATTLE-ON-SCREEN-DIAG-Q1
GOAL: rozstrzygnąć na żywo, czy flaga „bitwa na ekranie” wraca do stanu wolnego (artefakt harnessu czy błąd gry).
ZMIANY/COMMIT: kandydat b588ecb0d79f6fc521b6fdd82c06f778976730ea. `git merge-base --is-ancestor 63eb95cce910b7fe304a3b366c0d98d4d0d3a789 b588ecb0d` = tak. `git diff --stat` baza..kandydat: 14 plików, +2620; zero zmian w gra/src i gra/data. Poza runs/<ID>/ jedyny plik to gra/tools/battle-save-flag-live.cjs (nowy plik `battle-save-flag-*.cjs`, w allowliście). Brak naruszeń zakazów (gra/data, WERSJE.md, gra-robocza, rust-port).

## WERDYKT: PASS-WITH-NOTES — artefakt harnessu, zamierzone zachowanie gry, bez zmian w grze

## Własne bramki (kandydat b588ecb0d, `npm ci --ignore-scripts`, surowe wyjście)

| Bramka | Wynik |
|---|---|
| tsc --noEmit | exit 0 |
| logic-test | 213/213 |
| tech-tree-test | 20 pass, 0 fail |
| research-test | 33/33 |
| unit-replace-test | 21/21 |
| combat-test | 6/6 |
| unit-power-test | 6 pass, 0 fail |
| battle-save-disabled-test | 8 PASS / 0 FAIL |
| pre-battle-save-test | OK |
| save-block-pre-capital-test | PASS=26 FAIL=0 |
| save-block-ai-attack-window-test | REAL_FAIL=0 MUTANT_FAIL=0 |

## Dowody żywe (przegląd evidence/*.json, pole turns[].logs [Autosave])

- Wariant B (auto, podsumowanie niezamykane), ziarna 4242 i 777: T2 zapis, T3–T6 „pomijam -- bitwa na ekranie” (odtwarza r2).
- Wariant C (auto-kontynuuj) i A (manual, UI do końca), ziarna 4242 i 777: zapis rotacyjny w każdej turze T2–T5/T6; `errors` puste.
- Sondy obrony (obrona-probe-*): zapis w turach po zamknięciu podsumowania nadal działa; Ctrl+S przy otwartym podsumowaniu nie zapisuje.
Wniosek: flaga schodzi do zera po zamknięciu podsumowania; „utknięcie” z r2 wynikało z niezamykanego podsumowania bitwy (isPostBattleSummaryOpen), co jest zamierzone.

## Ocena zarzutów Evaluatora i odpowiedzi obrony

1. Bramki nieuruchomione przez Operatora — ZAMKNIĘTY (uruchomiłem własne, tabela wyżej).
2. Ręczny zapis przy otwartym podsumowaniu — ZAMKNIĘTY w zakresie Ctrl+S (sonda obrony); ścieżka Menu->Zapisz NIE ZMIERZONA (Escape zamyka podsumowanie); pokrywa ją częściowo battle-save-disabled-test 8/0. Do uwag.
3. Suwak puli Pracy — ODDAL (uwaga): nie wpływa na diagnozę flagi bitwy; zasada maksimum dla diagnozy flagi zachowana w ustawieniach istotnych (Trudny, koszty Wysoki, 14 typów, battleAlwaysManual). Argument obrony o zakresie 50–100 nie weryfikowany przeze mnie niezależnie.
4. Ziarno 777 — ZAMKNIĘTY (dowody live-*-777 i obrona-probe-*-777 sprawdzone).
5. Komunikat „Zapis niedostępny w trakcie bitwy” przy otwartym podsumowaniu — ODDAL (nie błąd flagi; decyzja treści należy do właściciela).

## BLOKADY
Brak blokujących. Niezmierzone: Menu->Zapisz przy otwartym podsumowaniu; pozostałe suwaki w maksimum.

## UWAGI-DLA-ORKIESTRATORA
1. Zamknąć r2 (AUTOSAVERETRY) wniosek jako „artefakt harnessu, brak błędu gry”; wpis rejestru: BATTLEFLAG = zamierzone.
2. Kandydat pytania ABC (po turnieju C-018): treść/timing komunikatu, gdy zapis jest zablokowany otwartym podsumowaniem bitwy (komunikat mówi „w trakcie bitwy”, choć bitwa się skończyła; hint odkładany do końca tury AI).
3. Harness autosave-retry-ai-window-live.cjs nie obsługuje przycisku KONTYNUUJ — poprawić przy następnym użyciu.
4. Znaleziska pochodne: brak.

RUNDY: 2/5 (FC)
NASTĘPNY KROK: orkiestrator — integracja dokumentacji/evidence (bez kodu gry), wpis w rejestrze, zamknięcie tematu; opcjonalnie pytanie ABC o komunikat.
DEPLOY/PUSH: NIE WYKONANO
