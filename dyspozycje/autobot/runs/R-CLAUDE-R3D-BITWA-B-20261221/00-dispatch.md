# DISPATCH R-CLAUDE-R3D-BITWA-B-20261221 (3D: OPUS low wszystkie etapy)
GOAL (część B): scena bitwy 3D jak web (pin 07d2fbd72): atak na mapie otwiera scenę bitwy (wg raportu BITWA-A). Port renderowania sceny bitwy w rust-port/renderer: rozstawienie jednostek, kamera sceny, animacje walki — WYŁĄCZNIE to, co ma web.
NAJPIERW: rozpoznaj w webie (git grep 07d2fbd72 -- gra/src: battle scene/bitwa/battleView/tactical) strukturę sceny, czasy, easing; mapa web→Rust w raporcie. Jeżeli scena bitwy jest za duża na jeden temat — zrób B1 (model sceny + statyczny render rozstawienia z testem wektorowym) i opisz B2 w raporcie.
ALLOWLISTA: rust-port/renderer/src/**, rust-port/renderer/tests/**, runs/<ID>/. NIE: src-tauri (trwa SURFACE-B), engine.
ZROBIONE (nie powtarzać): BITWA-A move_anim.rs (ruch po mapie), obiekty/mgła/cienie A-C.
CARGO_TARGET_DIR prywatny w worktree, usuwany po bramce. Nowy kod po angielsku.
BRAMKI: cargo test renderer z --features gpu i bez, clippy -D warnings, fmt, diff --check; wektory z uruchomionego kodu web jeśli wykonalne.
