# EVALUATOR, runda 3/5: wspólna gałąź D3 na świeżym wip

```text
STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224
GOAL: Wspólna gałąź D3 na świeżym wip ma zielony komplet bramek, także KOD-EN, i nadaje się do scalenia.
ZMIANY/COMMIT: oceniany 91c88ed787ea7ebb8852cff6432c769e492af04a (kod: 23969a0492), baza rundy cce2ed4ae1; Evaluator nie zmieniał kodu i nie commitował
TESTY: tabela niżej, wszystko zmierzone samodzielnie we własnym świeżym worktree; czerwony tylko tests/bridge_contract.cjs, z powodu dopuszczonego w kryterium 5
BLOKADY: brak
RUNDY: 3/5
NASTĘPNY KROK: Final Control rundy 3 (Obrona niepotrzebna)
DEPLOY/PUSH: NIE WYKONANO
```

## Zakres diffu

Przeczytany cały diff cce2ed4ae1..91c88ed787 (10 plików). Dziewięć plików kodu i dopuszczeń mieści się w allowliście; dziesiąty to raport Operatora. Poza plikami zmienionymi wcześniej (względem e5fad4d3f) są tylko dwa, oba wymienione w allowliście: `view_unit_owners.rs` i `kod-en-dopuszczenia.tsv`. `gra/`, `.github/`, `WERSJE.md`, `playbook.json` i `render_payload.rs` nietknięte. `git diff --check` czysty, stopki commitów zgodne z dispatchem.

Zmiany inne niż komentarze: `zloze_ukryte: None` w jednym teście, dwa komunikaty w `run-mapa-duza.mjs` (warunki asercji bez zmian), jeden wpis dopuszczenia. Sens przetłumaczonych komentarzy porównany z oryginałem: zgodny. Teksty list luk nie były ruszane. Dopuszczenie `("Łatwy", "easy")` jest zasadne: „Łatwy” to wartość czytana przez silnik (`render_frame.rs:802`, `playable.rs:964`).

## Kryteria końca

| # | Wynik | Pomiar Evaluatora |
|---|---|---|
| 1 | PRAWDA | renderer `cargo test`: 853 zielone / 0 czerwonych / 2 pominięte; `--features gpu --no-run` kod 0 |
| 2 | PRAWDA | `node tools/bramki-przed-push.mjs`: kod 0, „Nie sprawdzono: -”. KOD-EN uruchomiony osobno na obu rewizjach: baza rundy 29 trafień (kod 1), oceniany commit 0 trafień (kod 0), 31 ostrzeżeń nieblokujących |
| 3 | PRAWDA | src-tauri `--lib` 90 / 0 / 13 pominiętych; `--lib --features gpu3d` 369 / 0 / 24 pominięte; `payload_limit -- --ignored` 13/13, maksimum 459 000 B (Kontynenty 99 dense wizard late SYNTHETIC), `TOTAL_LIMIT` nadal 500 000 |
| 4 | PRAWDA | engine 5841 / 0 / 8 pominiętych; view-model 162 / 0; client 329 / 0; `node --test`: front 804 testy, 803 zielone, 1 pominięty; pozostałe `*.test.mjs` repo 543 / 543. Żaden test nie został zabity |
| 5 | PRAWDA | `node tests/bridge_contract.cjs`: kod 1, różnica to dokładnie sześć komend `save_slots::*`. Skrypt staje na tej asercji, więc w swoim worktree dopisałem tymczasowo sześć komend: reszta kontraktu z próbą powłoki przeszła, kod 0, „bridge contract tests: PASS” |
| 6 | PRAWDA | patrz „Zakres diffu” |

Różnica 5841 (tu) i 5842 (Operator) w silniku jest wyjaśniona: porównałem listy celów. Operator liczył z `--all-targets` (4 testy z `benches/engine_modules.rs`, bez doctestów), ja bez tej flagi (3 doctesty, bez benches). Pozostałe 52 cele mają te same liczby.

## Pozostałe bramki

- `clippy --all-targets -D warnings` i `fmt --check` (1.100.1) w engine, view-model, client, renderer, src-tauri: kod 0.
- `cargo +1.88.0 check --locked` w engine i view-model: kod 0.
- `tsc --noEmit`, `npm run check`, `npm run harness:mapa-duza`: kod 0 (odpowiedź kompaktowa 82 682 B).
- Nie uruchamiałem: kroków istniejących tylko w CI, clippy z `gpu` / `gpu3d` (dispatch ich nie wymaga).

## Uwagi (bez Obrony)

1. **Scalenie z nowszym wip daje jeden konflikt**, potwierdzony własnym `git merge-tree` na 5e04474e88 i na obecnym aeb0006e22: `rust-port/engine/tests/suites/README.md`, plik z generatora. Dispatch przypiął bazę rundy do e5fad4d3f, więc to nie jest wada rundy. Przy scalaniu trzeba uruchomić `python3 tests/suites/generate.py`, a potem bramki na scalonym drzewie. Próbę scalenia zrobił Operator (jej logi widziałem), ja jej nie powtarzałem; pełnych testów na scalonym drzewie nikt jeszcze nie zrobił.
2. Raport Operatora pisze o „wszystkich `*.test.mjs`”, ale 804 testy to tylko `src-tauri/frontend-v2`. Brakujące pliki spoza frontu (543 testy) uruchomiłem i są zielone, więc kryterium 4 jest spełnione.
3. Na gałęzi są nadal polskie komentarze z innych tematów, wniesione commitami scalającymi (np. podgląd bitwy z D3-46). KOD-EN z założenia ich nie liczy (382 linie, 8 scaleń); Operator to ujawnił.

Własny worktree i katalog cargo usunięte; logi w `/tmp/claude-0/s/895838939024/scratchpad/kontrola/luki-eval-r3/`.
