STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-BITWA-A-20261221
GOAL: animacja ruchu jednostek na mapie 3D jak web (pin 07d2fbd72), czysta logika czasu w rust-port/renderer (część A).
ZMIANY/COMMIT: 43cf7bf8e6a846f2b1daa8814da204335fe0b46e; merge-base: baza 3bd410fcb jest przodkiem (OK). Diff vs baza: 3 pliki, +318 (map_units/mod.rs, map_units/move_anim.rs, tests/map_units_move_anim.rs) — w allowliście; brak src-tauri/engine/gra.
TESTY (świeży worktree FC, własny CARGO_TARGET_DIR, usunięty):
- cargo test renderer bez gpu: 782 passed / 0 failed; --features gpu: 848 / 0 (zgodne z raportami).
- clippy --all-targets -D warnings (z gpu i bez): czysto. cargo fmt --check: OK. git diff --check: OK.
- Porównanie z web (git show 07d2fbd72:gra/src/main.ts): ANIM_SEG_DUR=0.14 (:31001), dt=min(.,0.1), t+=dt/SEG, pętla pomijania segmentów, warunek końca seg>=len-2 && t>=1, lerp z clamp(t,0,1), kolejność id -> reszta stosu z pominięciem id — zgodne 1:1. Przypadek <2 punktów: web czytałby undefined, Rust zwraca bezpiecznie pierwszy punkt (udokumentowane, nie zmienia ścieżki normalnej).
- Teza "web nie ma animacji ataku na mapie" potwierdzona przez Evaluatora i spójna z kodem pętli (brak gałęzi ataku w bloku anim).
BLOKADY: brak. Wpięcie w pętlę okna i skutki końca animacji w stanie gry = część B.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
