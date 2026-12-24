# 16-obrona-r2 — R-CLAUDE-D5-MSRV-DEKLARACJA-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-MSRV-DEKLARACJA-20261223
GOAL: Każdy crate deklaruje najniższą wersję Rust, na której naprawdę się buduje, i CI wykrywa, gdy kod zacznie wymagać nowszej.
ZMIANY/COMMIT: `cac4d8e5ba34ab60a9d5066784c2e8c6810cc45b` na gałęzi `claude-wip/d5-msrv` (baza: `ba2da058c`). Pliki: `rust-port/spike-gpu-embed/Cargo.toml` (linia 6: `rust-version = "1.88"`, komentarz 5-6), `tools/msrv-spojnosc.mjs` (CRATE_DIRS + komentarz Scope). Nie dodawano innych plików; `Cargo.lock` bez zmian (`--locked` zielone). Commit wykonany przez `git add` konkretnych plików.
TESTY:
- Pomiar przed zmianą: `cd rust-port/spike-gpu-embed && cargo +1.87.0 check --locked` → exit 101, „darling@0.24.1 / time-core@0.1.9 / time-macros@0.2.32 requires rustc 1.88.0”. Potwierdza ustalenie 1.
- Po zmianie: `cargo +1.88.0 check --locked` (spike, cechy domyślne) → exit 0, „Finished `dev` profile”, log: `/tmp/claude-0/s/978716030049/scratchpad/spike-check-188.log`.
- Po zmianie: `cargo clippy --locked --all-targets -- -D warnings` (spike, stable) → exit 0, log: `/tmp/claude-0/s/978716030049/scratchpad/spike-clippy.log`.
- `node --test tools/msrv-spojnosc.test.mjs` → tests 11, pass 11, fail 0.
- `node tools/msrv-spojnosc.mjs` → exit 0, „OK, 7 crates and 2 workflow files use MSRV 1.88” (przed poprawką w CRATE_DIRS było 6 — spike nie był sprawdzany).
- Mutacja: `rust-version = "1.87"` w spike → `node tools/msrv-spojnosc.mjs` exit 1, „rust-port/spike-gpu-embed/Cargo.toml: rust-version "1.87" differs from common MSRV "1.88"”. Przywrócenie z kopii pliku (scratchpad) → exit 0. Plik po przywróceniu zgodny z commitem (`git diff` pusty dla tej zmiany).
- Pomocnicze: `node --test tools/rust-lint-coverage.test.mjs` → 13 pass, 0 fail; `node tools/rust-lint-coverage.mjs` → exit 0; `node tools/cargo-lock-wersje.mjs` → exit 0; `git diff --check` → czysto.
- Nie uruchamiano ponownie bramek nieobjętych zmianą (engine, src-tauri, client, view-model, i18n, renderer, actionlint) — zmieniony został wyłącznie manifest spike (poza workspace'em i poza CI MSRV) oraz skrypt strażnika; workflowy bez zmian.
- Windows: nie mierzono (brak środowiska), jak w r1/r2.
- Target dir `.target` w worktree usunięty po bramkach (`ls -a` nie pokazuje go).

BLOKADY:
- Trailer commitów `691c4726b` i `ba2da058c` (patrz odpowiedź 2) — decyzja działu/orkiestratora, nie blokuje kodu.
- K7 (przebieg CI na gałęzi) NIE WYKONANO — po pushu przez dział.
- Windows niezmierzony lokalnie.

RUNDY: 2/5 (obrona odpowiedzi na zarzuty Evaluatora r2; ten sam ID, ta sama gałąź)

NASTĘPNY KROK: Evaluator (runda 3) weryfikuje `cac4d8e5b` (ustalenie 1 zamknięte; mutacja i pomiar 1.87/1.88 do powtórzenia niezależnie). Final Control: decyzja działu w sprawie trailera (odpowiedź 2) przed integracją. Plik `15-evaluator-r2.md` pozostaje niezacommitowany w worktree (nie jest częścią tej zmiany); ten raport również nie jest zacommitowany.

DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora (runda 2)

1. PRZYJMUJĘ — `rust-port/spike-gpu-embed/Cargo.toml:6` ustawione na `rust-version = "1.88"` (było `"1.87"`). Dodano `'rust-port/spike-gpu-embed'` do `CRATE_DIRS` w `tools/msrv-spojnosc.mjs:35` i zaktualizowano komentarz Scope (linie 11-14). Dowody: pomiar `cargo +1.87.0 check --locked` exit 101 (darling/time wymagają 1.88.0); `cargo +1.88.0 check --locked` exit 0; clippy `-D warnings` exit 0; strażnik na 7 crate'ach exit 0; mutacja 1.87 → exit 1 z komunikatem o różnicy, przywrócenie → exit 0; testy strażnika 11/11. Fixture testowy obejmuje `CRATE_DIRS`, więc przeszedł bez zmian. Uwaga: dispatch nie wymienia spike w rozstrzygnięciach; decyzja jest zgodna z GOAL („każdy crate”) i z alternatywą, którą Evaluator wskazał jako domyślną (wartość 1.88, nie wyłączenie).

2. DO DECYZJI CZŁOWIEKA — konflikt między dispatchem D5 a systemową wskazówką atrybucji sesji. Fakty z repo: `git show -s --format=%B 691c4726b` i `ba2da058c` zawierają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`; dopisek D5 (`00-dispatch.md`, punkt D5) wymaga dla nowych commitów wyłącznie `Co-Authored-By: Claude <noreply@anthropic.com>`. Nowy commit tej rundy `cac4d8e5b` używa wariantu z dispatchu (sprawdzone `git show -s --format=%B HEAD`), zgodnie z poleceniem tematu, ale wskazówka systemowa tej sesji wymaga wariantu Haiku — to konflikt, którego nie rozstrzygam sam. Nie przepisałem `691c4726b` ani `ba2da058c`: dispatch mówi „istniejących nie przepisujemy”, a nie jest jednoznaczne, czy dotyczy to commitów rundy 2 powstałych już po dopisku. Opcje dla działu: (a) zostawić historię i zaakceptować wariant Haiku w dwóch commitach rundy 2; (b) przed pushem przepisać `691c4726b` i `ba2da058c` (gałąź nie jest wypchnięta; reword przez rebase na `a5956943d`) do wariantu z dispatchu. Decyzja przed integracją; nie wpływa na wynik bramek kodu.
