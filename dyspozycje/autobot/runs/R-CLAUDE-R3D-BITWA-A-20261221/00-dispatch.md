# DISPATCH R-CLAUDE-R3D-BITWA-A-20261221 (3D: OPUS low wszystkie etapy)
GOAL (część A): animacje jednostek na mapie 3D jak web (pin 07d2fbd72): ruch jednostki między heksami i animacja ataku (interpolacja pozycji/czasy/krzywe dokładnie jak w webie). Część B (osobny temat) = widok bitwy 3D, jeśli web go ma.
NAJPIERW: rozpoznaj w webie (git grep/git show 07d2fbd72:gra/src/render/**, szukaj anim/tween/moveUnit/attack) co dokładnie jest animowane, czasy, easing; zapisz mapę web→Rust w raporcie. Jeśli web nie ma danej animacji — nie wymyślaj (zasada 11).
ZAKRES A: rust-port/renderer — model stanu animacji (czysta logika czasu, testowalna bez GPU) + zastosowanie do instancji jednostek w batchach. Bez wpięcia w pętlę okna (src-tauri) — to część B.
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, runs/<ID>/. NIE: src-tauri, engine.
ZROBIONE (nie powtarzać): jednostki/obiekty statycznie (MGLA-WOJNY-B objects.rs), cienie A/B/C, kamera A/B/C.
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku.
BRAMKI: cargo test renderer z --features gpu i bez, clippy -D warnings, fmt, diff --check; testy wartości animacji vs web (wektory z uruchomionego kodu web, jeśli wykonalne).
