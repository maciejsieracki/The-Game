# DISPATCH R-CLAUDE-CI-CLIPPY-B-20261221 (jednoczęściowy: naprawa lintów)
ŹRÓDŁO: CI-ODCZYT-4 (run 50778393185 @857f6f168): testy 4656/0 FAILED, Clippy -D warnings czerwony, 6 błędów w civ-engine:
mapgen/cluster_layout.rs:737 needless_bool; mapgen/masks.rs:599 needless_late_init; mapgen/rivers_c/tributary.rs:194 needless_bool; mapgen/terrain_class.rs:609 needless_late_init; production_units.rs:2614 needless_bool; siege_tactics_activate.rs:297 needless_late_init.
GOAL: `cargo clippy --locked --all-targets -- -D warnings` czysty dla rust-port/engine na bieżącym HEAD (sprawdź też, czy nie ma innych). Zmiany semantycznie neutralne; w mapgen zachowaj kolejność operacji zmiennoprzecinkowych bajt w bajt (wektory mapgen p6_m* muszą przejść). Nie wyłączaj lintów (#[allow]) bez uzasadnienia w raporcie.
TESTY: clippy, fmt, testy p6_m* (mapgen), testy modułów production_units i siege_tactics_activate, git diff --check. CARGO_TARGET_DIR=/tmp/claude-0/s/652261097068/clippy-target (usuń po bramce).
ALLOWLISTA: tylko 6 wskazanych plików (+ inne pliki wyłącznie gdy clippy zgłosi tam nowe błędy — wymień). ZAKAZY: push, PR, merge, deploy.
