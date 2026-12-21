# 00-dispatch — R-CLAUDE-DATA-REPIN-BUDYNKI-B-20261221 (część B)

DOMAIN: GAME · Operator/Obrona/Evaluator/FC: SONNET, effort HIGH (praca nie-3D, zasada 2026-12-21) · BAZA: wip HEAD (po REPIN-BUDYNKI-A)

## GOAL
Domknięcie repinu budynków (uwagi FC A):
1. rust-port/engine/data/miasto-params.json zgodny z pinem 07d2fbd72 (brakuje m.in. bonus_obrona_mur_kamienny_proc, +5 linii) — porównaj cały plik z pinem, nie tylko ten klucz.
2. Silnik liczy obronę miasta z murami kamiennymi jak web (+150% wg pinu — znajdź w gra/src użycie bonus_obrona_mur_kamienny_proc i odwzoruj 1:1 w Rust, łącznie z relacją do palisady/murów); test wektorem z uruchomionego kodu webu.
3. Kosmetyka: komentarz „43 budynki” w rust-port/engine/tests/p6_repin_ekonomia_ceramika_web.rs:5.
4. Front (frontend-v2): sprawdź, czy listy/ikony budynków obsługują mury_kamienne (dane z silnika); jeśli brak — popraw lub zgłoś.

## ZROBIONE
REPIN-BUDYNKI-A: buildings.json = pin (44), tabele pochodne, testy 44, afford 36/36.

## Kryteria końca
Plik miasto-params.json zgodny z pinem (lub udokumentowana normalizacja); test obrony z wektorem web; pełny cargo test engine --locked --no-fail-fast 0 failed (PRZED/PO); clippy -D warnings, fmt, diff --check; front: tsc/testy zielone jeśli zmieniany.

## Allowlista
rust-port/engine/data/miasto-params.json, rust-port/engine/src/** (tylko obrona miasta / parametry miasta), rust-port/engine/tests/**, frontend-v2/src/** (tylko obsługa budynku, jeśli potrzebna), locales/** (nazwa budynku), runs/<ID>/**.
Zakazy: gra/, renderer, src-tauri, mapgen; push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, usunąć po bramce.
