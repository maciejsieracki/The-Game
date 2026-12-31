# 00-dispatch — R-CLAUDE-D5-CLIPPY-CHUNKS-20261231

TEMAT: R-CLAUDE-D5-CLIPPY-CHUNKS-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: GAME
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5; pliki D1 odblokowane przez orkiestratora po D1 54..58)
MODEL + EFFORT: 3D — sonnet high (zasada właściciela)
BAZA: da979c1a43641e9cb07902bf230dced276448bc8
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-chunks, gałąź claude-wip/d5-chunks

## WYZWALACZ
Rejestr D5 poz. 59: chunks_exact ze stałym rozmiarem w rendererze i src-tauri wyłączone z clippy przez [lints] (poz. 37).

## GOAL
as_chunks zamiast chunks_exact o stałym rozmiarze i usunięty wyjątek [lints]; obraz i zachowanie bez zmian.

## KRYTERIA
- K1: clippy 1.100.1 bez wyjątku, lista miejsc przed (lib i --all-targets, obie cechy gpu/gpu3d).
- K2: przepisane wszystkie; reszta po as_chunks (remainder) zachowana tam, gdzie chunks_exact ją ignorował; [lints] wyjątek i unknown_lints usunięte, jeśli niczego innego nie wymagają.
- K3: obraz piksel w piksel: testy renderera (w tym GPU na lavapipe, tools/web_compare jeśli dotyczy) przed i po identyczne; rust-version 1.88 nadal się buduje (cargo +1.88.0 check, jeśli toolchain dostępny, inaczej opisz).
- K4: cargo +1.100.1 test --locked (renderer obie cechy, src-tauri dotknięte moduły), clippy -D warnings, fmt, strażniki, KOD-EN --base da979c1a43641e9cb07902bf230dced276448bc8, git diff --check zielone.

## ALLOWLISTA
rust-port/renderer/src i tests (tylko te miejsca), rust-port/renderer/Cargo.toml sekcje [lints], src-tauri/src (tylko te miejsca), src-tauri/Cargo.toml [lints], katalog runu. Cargo.lock bez zmian.

## PLAN TESTÓW
K1–K4; CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usuwany; df przed budową (próg 8 GB). Aplikacji Tauri nie uruchamiać.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Test GPU, który się pominął bez adaptera, nie jest dowodem obrazu.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/. Agenci nie pushują. Komentarze po angielsku.
