STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TEXT-UPPER-20261222
GOAL: toUpperCase plakietek deterministyczny niezależnie od toolchaina i zgodny z webem.
ZMIANY/COMMIT: 35de82a277942b6abeaa91687264036433e1e555 (claude-wip/r3d-upper, baza e3826e39a)
- rust-port/renderer/src/raster/text/upper_table.rs (nowy): zamrożona tabela V8 (node v22.22.0) z tests/fixtures/text/upper.tsv, 1552 wpisy, posortowana.
- rust-port/renderer/src/raster/text/mod.rs: js_to_upper_case = mapowanie per znak przez binary_search w tabeli (zamiast str::to_uppercase).
- rust-port/renderer/tests/text_upper.rs: test całego Unicode teraz ścisły także poza blokami europejskimi (0 różnic wymagane, chyba że TEXT_UPPER_TSV).
WEB (pin 07d2fbd72): plakietki używają JS toUpperCase (np. render/cityMapStatChip.ts:401) — wynik wg Unicode silnika V8; port odwzorowuje konkretną wersję (tabela V8), nie std. Test nie był nadmiernie sztywny: std rzeczywiście zmienił wynik.
TESTY:
- PRZED: text_upper na 1.97.0: 3/3 ok; na 1.100.1: FAIL whole_unicode_table_agrees_on_european_scripts, różnice ["U+0277","U+027C"].
- PO: text_upper 1.97.0 i 1.100.1 (najnowszy w kontenerze): 3/3 ok, 0 różnic w całym U+0000–U+10FFFF.
- Znaki z danych gry (city_names.txt, 1665 nazw): 52 różne litery, w tym nie-ASCII „żńáñúéüříøößåäşığÇçłóąśźŁę” — node v22.23.5 toUpperCase = tabela: 0 niezgodności.
- cargo test renderer bez gpu i --features gpu (1.97): wszystkie ok, 0 failed.
- clippy --all-targets -D warnings (bez gpu i z gpu, stable=1.97.0): ok. (toolchain 1.97 bez komponentu clippy; stable to 1.97.0.)
- cargo fmt --check ok; git diff --check ok. CARGO_TARGET_DIR usunięty.
BLOKADY: brak. rust-renderer.yml nie zmieniany — pin toolchaina 1.97.0 można zdjąć (osobny temat / CI-SCENY-HIGH).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
