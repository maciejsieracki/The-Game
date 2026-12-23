# 20 — Operator r3 (poprawki zarzutów 9 i 10)

STATUS: PASS-WITH-NOTES (etap Operatora: poprawki wykonane; ocenę wydaje Evaluator)
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: zamknąć zarzuty 9 i 10 oceny rundy 2 w `13-plan-zbiorczy.md` z dowodem plik:linia; bez zmian kodu.
Start: HEAD worktree `b2c6e23a`, status czysty (guard OK, zgodnie z dispatchem).

ZMIANY/COMMIT (allowlista: katalog runu):
- `13-plan-zbiorczy.md`: wiersze 10 i 11 §1; legenda „D6” w §0 (wiersz 9); wpis korekty r3b w nagłówku; odczyt w §6.
- `20-operator-r3.md` (ten raport, nowy).
- Commit na `claude-wip/d6-stan-rozgrywka`, bez push.

ZARZUT 9 (K1, wiersz 11): PRZYJMUJĘ.
- Wiersz 11 ma teraz w Luka opis (migracja id bez celu, jak w 10, DEC-8) oraz Dowód Rust `save_load.rs:86` (`CURRENT_SNAPSHOT_VERSION = 2`), `:89` (`LEGACY_SNAPSHOT_VERSION = 1`); Dowód web `game/save.ts:116` (`SAVE_VERSION = 3`), `:119-128`, `:705-706` (`if (ver < 3) throw`).
- Wiersz 10 uzupełniony o `:705-706` i prefiks `game/`. Odczyt sprawdzony: Rust z drzewa bazy `5aa0efdb9`, web przez `git show 07d2fbd72:gra/src/game/save.ts`.

ZARZUT 10 (kolizja numerów): PRZYJMUJĘ, wariant legendy (bez przepisywania plików historycznych).
- §0 (wiersz 10) rozstrzyga: „D6” w 10a–10c i 12 oznacza dział D6, z wyjątkiem odwołań do repinu danych wymienionych w legendzie (DEC-10: `10b-operator-r1.md:133`, `10c-operator-r1.md:11`, `:111`, `:130`, `:207`, `12-obrona-r1.md:11`, `:32`). Korekta r3c: pierwotna lista „czterech odwołań” była niepełna. DEC-6 nie istnieje.
- Czwarte odwołanie (`12-obrona-r1.md:11`, „zakres nieznany: D6”) nie było na liście zarzutu; dopisane, bo ma tę samą kolizję.
- Pozostałe „D6” w 10a–10c i 12 (np. `10a-operator-r1.md:1`, `10b-operator-r1.md:3`, `10c-operator-r1.md:1`) to dział D6 i zostają bez zmian.
- Historyczne „D7”, „D8”, „D9” odpowiadają DEC-7, DEC-8, DEC-9 (zgodnie z §3).

TESTY:
- `git diff --check`: rc=0, czysto.
- `git status --short` przed commitem: tylko `13-plan-zbiorczy.md` (zmieniony) i ten raport (nowy). Zakres diffu względem bazy: katalog runu.
- Cargo: NIE_ZMIERZONO (temat tylko do odczytu, zgodnie z dispatchem).
- Odczyt cytowań: `save_load.rs:86,89` (baza), `save.ts:116,119-128,705-706` (pin 07d2fbd72), `10c-operator-r1.md:11,207`, `12-obrona-r1.md:11,32` (grep -n).

BLOKADY: brak blokad tej poprawki. Otwarta pozostaje DEC-10 (zakres ECHO G3); to decyzja właściciela, nie część zarzutów 9 i 10. Do jej odpowiedzi blokuje 16a, 16b, 17a, 17b i 19g (§2c, §3).

RUNDY: 3/5 (Operator r3). Ostatni werdykt: FAIL (ocena rundy 2, zarzuty 9 i 10).
NASTĘPNY KROK: Evaluator (ten sam ID) sprawdza wiersze 10–11 i legendę §0; potem Final Control wydaje werdykt dla punktów 1–10 i sprawdza co najmniej 15 odwołań plik:linia po obu stronach.
DEPLOY/PUSH: NIE WYKONANO
MODEL: claude-haiku-5-5 (effort: high)
