STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TEXT-UPPER-20261222
GOAL: toUpperCase plakietek deterministyczny niezależnie od toolchaina i zgodny z webem (V8).
ZMIANY/COMMIT: 35de82a27 (claude-wip/r3d-upper); merge-base: baza e3826e39a jest przodkiem. Diff: renderer/src/raster/text/{mod.rs,upper_table.rs}, renderer/tests/text_upper.rs — w allowliście; rust-renderer.yml nietknięty. Tabela (char,&str) obsługuje mapowania wieloznakowe (ß→SS obecne).
TESTY (świeży worktree FC, prywatny CARGO_TARGET_DIR usunięty, worktree usunięty):
- text_upper: 1.97.0 3/3 ok; 1.100.1 (najnowszy w kontenerze) 3/3 ok.
- renderer bez gpu 802/0 fail; --features gpu 904/0 fail (zgodne z Evaluatorem).
- clippy --all-targets -D warnings (z gpu i bez): czysto; fmt --check ok; diff --check ok.
- Tezy Operatora/Evaluatora potwierdzone; parytetu z node dla danych gry nie mierzyłem ponownie (dwa niezależne pomiary wcześniej, 0 niezgodności).
BLOKADY: brak. Pin 1.97.0 w rust-renderer.yml można zdjąć (osobny temat).
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
