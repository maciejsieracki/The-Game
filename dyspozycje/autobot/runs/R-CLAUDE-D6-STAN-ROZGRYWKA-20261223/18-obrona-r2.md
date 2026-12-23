# 18 — Obrona r2 (zarzuty 12, 13, 14)

STATUS: PASS-WITH-NOTES
DOMAIN: INFORMATIONAL
TEMAT: R-CLAUDE-D6-STAN-ROZGRYWKA-20261223
GOAL: zamknąć zarzuty 12–14 Evaluatora r2 w `13-plan-zbiorczy.md` z dowodem plik:linia, bez zmian kodu.
Start: baza `5aa0efdb9`, HEAD worktree `79ce4b10`, status czysty (guard OK).

## Odpowiedzi

**Zarzut 12 (K1, brakujące plik:linia): PRZYJMUJĘ, poprawiono.** Wiersze 2, 5, 7, 8, 9, 12, 13, 14, 15, 18, 20 w §1 mają plik:linia po obu stronach. Każde miejsce odczytane w tej rundzie. Rust: `rust-port/engine/src/…` (np. `domain/ai_auto_siege.rs:603`, `domain/barbarians.rs:424,523,601`, `tests/playable_mapgen_d1b.rs:171,229`). Web: `git show 07d2fbd72:gra/src/…` (np. `main.ts:42772-42781`, `types/unit.ts:52-57`, `map/generator.ts:186-187`). Korekty wobec 10a–10c: `scan_auto_sieges_after_ai_turn` jest w `ai_auto_siege.rs:603` (wołane z `ai_turn_exec.rs:748`), nie w `ai_turn_exec.rs`; `generator.ts` leży w `gra/src/map/`; `BARBARIAN_OWNER_ID = -1` to `game/barbarians.ts:51`. Legenda ścieżek dopisana w nagłówku §1.

**Zarzut 13 (VIS-1): PRZYJMUJĘ, poprawiono.** Odpowiednikiem `currentVisible()` (`main.ts:13007-13039`) jest `current_visible` (`domain/state.rs:1378`), z gałęzią sojuszy `state.rs:1384-1391`. `own_player_visible_hexes` (`state.rs:1353`) odpowiada tylko `ownPlayerVisibleHexes()` (`main.ts:12968-12985`). Dopisano: w `rust-port/engine/src` jedynym wołającym `current_visible` jest `refresh_fog` (`state.rs:1451`), który nie ma kroku odkrywania kontaktów. Web robi go w `main.ts:13479` i `:22528-22529`. Producenta brak: `domain/ai_turn_core/overlays.rs:27`, `domain/brake_inputs.rs:173`. Zasięg sojuszniczy wchodzi do zakresu B4-E (§2a, wiersz 9).

**Zarzut 14 (G3): PRZYJMUJĘ, poprawiono.** Tekst ECHO G3 (`REJESTR-RUST.md:4196`) i punkt 5 w `runs/R-CLAUDE-DATA-ID-ROZPOZNANIE-20261221/raport-10-operator-r1.md:61` („Wektory: BEZ regeneracji”) nie zawężają tego do nazw. Odczyt „tylko nazwy” to interpretacja Operatora. Usunięto zdanie „nie jest decyzją właściciela”. Dodano DEC-10 w §3 (skutek dla gry: blokada 16a, 16b, 17a, 17b, 19g). Tematy oznaczono w §2b/§2c jako CZEKA na DEC-10. Argumenty za i przeciw są w §3 i §5. Precedens: `bac05bbd` (przodek bazy TAK) zrobił repin do `07d2fbd72` razem z `gen-budynki-b-vectors.mjs`.

## Testy i bramki
- `git diff --check`: czysto.
- Zakres diffu: tylko `13-plan-zbiorczy.md` (zmieniony) i ten raport (nowy). Kod nieruszony: `git diff --stat` dla `rust-port` i `gra` względem bazy jest pusty.
- Cargo: NIE_ZMIERZONO (temat tylko do odczytu).
- Cytowania Rust odczytane z drzewa worktree (= baza dla `rust-port`); web przez `git show 07d2fbd72`.

## Pozostałe
BLOKADY: DEC-10 (zakres G3) czeka na właściciela. Do jego odpowiedzi blokuje 16a, 16b, 17a, 17b, 19g.
RUNDY: 2/5 (Obrona r2).
NASTĘPNY KROK: Evaluator r2 sprawdza zarzuty 12–14 i ich dowody; potem Final Control.
ZMIANY/COMMIT: `dyspozycje/autobot/runs/R-CLAUDE-D6-STAN-ROZGRYWKA-20261223/13-plan-zbiorczy.md`, `18-obrona-r2.md`; commit na `claude-wip/d6-stan-rozgrywka`, bez push.
DEPLOY/PUSH: NIE WYKONANO
MODEL: claude-haiku-5-5, effort: high
