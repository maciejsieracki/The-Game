# Dispatch — R-CLAUDE-CI-CLIPPY-A-20261220 (porządek, jednoczęściowy) · runda 1/5
Źródło: FC CI-FMT-A (runs/R-CLAUDE-CI-FMT-A-20261220/raport-12-final-control-r1.md): po fmt krok clippy z rust-engine.yml (-D warnings) pada: too_many_arguments barbarians.rs:580, clone_on_copy start_diplomacy.rs:70. Modele: SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = SHA commitu tego dispatchu.
GOAL: krok clippy z rust-engine.yml (dokładnie te flagi, wszystkie crate'y z tego workflowu) zielony bez zmiany zachowania; too_many_arguments — preferuj `#[allow(clippy::too_many_arguments)]` z komentarzem (port 1:1 sygnatury weba), chyba że refaktor jest trywialny; następnie sprawdź kolejne kroki CI (testy, benchmarki — jeśli lokalnie możliwe) i zapisz wynik.
ALLOWLISTA: barbarians.rs, start_diplomacy.rs i inne pliki tylko jeśli clippy CI je wskazuje (minimalnie). Zakaz: bridge.rs, playable.rs (równoległe tematy), gra/, frontend.
Kryteria końca: clippy z flagami CI rc=0; `cargo fmt --all -- --check` rc=0; testy dotkniętych modułów zielone; `git diff --check`. Env: `CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/civ3-target CARGO_INCREMENTAL=0 CARGO_PROFILE_DEV_DEBUG=0 CARGO_PROFILE_TEST_DEBUG=0`; nie commituj zmian Cargo.lock.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
