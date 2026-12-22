# DISPATCH R-CLAUDE-TURA-AI-D-B3-20261222 (nie-3D: SONNET high wszystkie etapy)
GOAL: B2b z raportu TURA-AI-D-B2 (dyspozycje/autobot/runs/R-CLAUDE-TURA-AI-D-B2-20261222/raport-1*.md), część 1: (a) pole foundedBy w stanie miasta + zapis przy założeniu/zdobyciu (city_capture_apply.rs:1559/:1899) i klasyfikacja S1 odbitych miast jak web; (b) bramka hasContactWith i at_war tylko właściciele miast (main.ts:35014); (c) oblężenie i szturm AI — egzekutor przyjmuje ruchy na obce miasta jak web; (d) decideAIDiplomacy + forcedWar + decideDefensiveCopyTurn. 1:1 wg pinu 07d2fbd72 z wektorami generowanymi z webu. Jeśli zakres za duży — zrób (a)(b)(c), resztę wypisz jako B4.
ALLOWLISTA: rust-port/engine/src/**, rust-port/engine/tests/**, runs/<ID>/. Sejw: migracja serde default dla foundedBy.
ZROBIONE: TURA-AI-A..D-A, D-B1, D-B2a (498d6473a).
CARGO_TARGET_DIR prywatny, usuwany po bramce. Nowy kod po angielsku.
BRAMKI: cargo test engine (porównaj z bazą; bridge_contract to stan zastany), clippy -D warnings, fmt, diff --check, wektory web bajt w bajt.
