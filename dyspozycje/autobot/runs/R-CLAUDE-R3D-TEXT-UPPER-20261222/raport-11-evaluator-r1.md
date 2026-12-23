STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TEXT-UPPER-20261222
GOAL: toUpperCase plakietek deterministyczny niezależnie od toolchaina i zgodny z webem (V8).
ZMIANY/COMMIT: oceniany 35de82a27 (baza e3826e39a). Diff: renderer/src/raster/text/{mod.rs,upper_table.rs}, renderer/tests/text_upper.rs — w allowliście; rust-renderer.yml nietknięty. Brak zmian Evaluatora.
TESTY (własny świeży worktree, prywatny CARGO_TARGET_DIR, usunięty):
- text_upper na 1.97 i 1.100.1 (najnowszy w kontenerze): 3/3 ok; test całego Unicode teraz ścisły (0 różnic wymagane).
- renderer bez gpu: 802 pass / 0 fail; --features gpu: 904 pass / 0 fail.
- clippy --all-targets -D warnings (bez i z gpu): czysto; cargo fmt --check ok; git diff --check ok.
- node v22.23.5: 80 różnych znaków z city_names.txt (1665 nazw) — tabela == toUpperCase, 0 niezgodności.
UWAGI (nieblokujące): tabela i oczekiwania testu pochodzą z tego samego upper.tsv (V8 node v22.22) — parytet z webem zależy od wersji V8 użytej do fixture; dla danych gry potwierdzony niezależnie. toUpperCase nie ma mapowań kontekstowych, więc mapowanie per znak jest poprawne.
BLOKADY: brak. Pin toolchaina 1.97.0 w rust-renderer.yml można zdjąć (osobny temat).
RUNDY: 1/5
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
