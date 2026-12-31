# 13-final-control-r1 — R-CLAUDE-D5-CLIPPY-CHUNKS-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D5-CLIPPY-CHUNKS-20261231
GOAL: `as_chunks` zamiast `chunks_exact` o stałym rozmiarze i usunięty wyjątek `[lints]`; obraz i zachowanie bez zmian.
RUNDY: 1/10
STAN OCENIANY: `230107449a921ca2d79b7b123727bc51c4ba9a2b` (świeży worktree, na końcu usunięty)
defenseNeeded: false

## ZARZUTY

Brak zarzutów i odpowiedzi, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## ZMIANY/COMMIT

- `merge-base` z bazą i z wip (w chwili rozpoczęcia kontroli) to `da979c1a43641e9cb07902bf230dced276448bc8`.
- Zakres: 61 plików, czyli 59 plików kodu i 2 pliki w katalogu runu. Wszystkie mieszczą się w allowliście.
- `Cargo.lock` i `gra/` bez zmian.
- W obu `Cargo.toml` usunięto wyłącznie sekcje `[lints.clippy]` i `[lints.rust]`.
- Przejrzałem diff `renderer/src`, `renderer/tests` i `src-tauri/src`:
  - odrzucana reszta (`.0`) odpowiada zachowaniu `chunks_exact`;
  - jedyne użycie `remainder()` (`gpu/draw.rs`, `WordHash::bytes`) zachowuje resztę;
  - pozostałe zmiany to dopasowania typów `&[T; N]`, bez zmiany logiki.
- Nie poprawiałem kodu i nie commitowałem.

## KRYTERIA (K1–K4)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: lista miejsc przed, clippy 1.100.1 bez wyjątku, renderer | Źródła z bazy, `Cargo.toml` bez `[lints]`, `cargo +1.100.1 clippy --locked --message-format=json`. Domyślna `--lib` 23, `--all-targets` 49; `gpu` `--lib` 29, `--all-targets` 95; suma zbiorów 95. Pliki i numery linii zgodne z listą w `10-operator-r1.md`. | spełnione |
| K1: to samo, src-tauri | Jak wyżej. Domyślna 2 i 2; `gpu3d` `--lib` 2, `--all-targets` 45; suma 45. Razem 140. Lista linii zgodna. | spełnione |
| K2: przepisane wszystkie | `grep -rnE 'chunks_exact(_mut)?\('` po `rust-port` i `src-tauri`: 1 trafienie, `tests/jsmath_v8_parity.rs:26 chunks_exact(width)` (rozmiar niestały). | spełnione |
| K2: reszta zachowana tam, gdzie była używana | Przegląd diffu: `draw.rs` `let (chunks, rest) = v.as_chunks::<4>()`, `rest` nadal wchodzi do skrótu. | spełnione |
| K2: wyjątek i `unknown_lints` usunięte | `git grep -nE 'chunks_exact_to_as_chunks\|unknown_lints'` (poza katalogami runów): 0 trafień. | spełnione |
| K3: testy renderera przed i po | `cargo +1.100.1 test --locked --all-targets --features gpu -- --test-threads=1`: przed 1015 passed, 0 failed, 3 ignored; po tak samo; 1018 nazw testów identycznych. 0 linii `SKIPPED`, adapter llvmpipe (lavapipe). | spełnione |
| K3: PNG z testów GPU | SHA-256 wszystkich `gpu_*/**.png` przed i po: 28 i 28, listy identyczne. | spełnione |
| K3: klatki web_compare | Binarka `gpu_web_compare` z bazy i ze stanu ocenianego, test eksportu sceny. `medium`: wszystkie 87 scen. `high` i `low`: 79 scen (bez 8 `battle_*`). 245 renderów na stronę, 828 plików (PNG i JSON) na stronę, SHA-256 identyczne. | spełnione |
| K3: MSRV 1.88 | `cargo +1.88.0 check --locked --all-targets`: renderer (domyślna i `gpu`) oraz src-tauri (domyślna i `gpu3d`), 4 razy `rc=0`. | spełnione |
| K4: testy renderera, obie cechy | Domyślna: 866 passed, 0 failed, 2 ignored. `gpu`: 1015 / 0 / 3. | spełnione |
| K4: testy src-tauri | Domyślna: 85 / 0 / 0. `gpu3d` z `REQUIRE_GPU=1`, `--test-threads=1`: 399 passed, 0 failed, 14 ignored, 0 `SKIPPED`. | spełnione |
| K4: clippy `-D warnings` | 1.100.1, renderer i src-tauri, `--lib` i `--all-targets`, obie cechy: 8 razy `rc=0`, 0 ostrzeżeń. | spełnione |
| K4: fmt | `cargo +1.100.1 fmt --all -- --check` w obu crate'ach: `rc=0`. | spełnione |
| K4: strażniki | `node tools/bramki-przed-push.mjs --base da979c1a43…`: 14 szybkich bramek zielonych, czerwonych 0. Długie i tylko-CI nie są uruchamiane tym trybem. | spełnione |
| K4: KOD-EN | `check-new-code-en.mjs --mode error --base da979c1a43…`: 0 trafień, 297 dodanych linii w 57 plikach. | spełnione |
| K4: `git diff --check` | `da979c1a43..230107449a`: `rc=0`. | spełnione |

Kryteriów niemożliwych do zmierzenia: brak.

## TESTY — ograniczenia kontroli

- Gałęzi z `cfg(windows)` nie kompilowałem. Stałego `chunks_exact` w źródłach nie ma; build Windows sprawdzi CI (`tauri-windows-check.yml`).
- `high` i `low` dla 8 scen `battle_*` nie renderowałem ponownie (w `medium` są identyczne).
- Porównania z klatką webową (Chromium) nie uruchamiałem. Web się nie zmienił, a klatki Rust są identyczne.
- Środowisko: Mesa lavapipe, `CARGO_INCREMENTAL=0`, debuginfo wyłączone, `CARGO_TARGET_DIR` w `wt-chunks/.target`. Katalog i pliki pomocnicze usunięte.

## UWAGI DLA INTEGRATORA (nie wymagają poprawki w tym temacie)

1. Wip przesunął się w trakcie kontroli na `68d0f354f3d3f621e5a2b37c0d7e3ea162c9a923`, ze zmianami kodu w rendererze i `src-tauri` (m.in. `gpu_web_compare.rs`, `gpu3d/runtime.rs`).
   - Próbne scalenie (`git merge-tree`) jest bez konfliktów.
   - W scalonym drzewie zostaje tylko `chunks_exact(width)`.
   - Scalonego drzewa nie budowałem, więc bramki trzeba uruchomić po integracji.
2. Do czasu integracji każde nowe stałe `chunks_exact` na wip zaczerwieni clippy po scaleniu, bo wyjątku już nie będzie.

BLOKADY: brak
NASTĘPNY KROK: integracja przez orkiestratora (z bramkami na scalonym drzewie)
DEPLOY/PUSH: NIE WYKONANO
