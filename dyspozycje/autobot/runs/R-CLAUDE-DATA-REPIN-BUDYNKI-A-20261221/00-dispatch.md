# 00-dispatch — R-CLAUDE-DATA-REPIN-BUDYNKI-A-20261221 (część A)

DOMAIN: GAME · Operator/Obrona/Evaluator/FC: SONNET · BAZA: wip @ 43e94b86a (po TURA-AI-C)

## GOAL
Dane budynków silnika zgodne z pinem web 07d2fbd72: rust-port/engine/data/buildings.json (dziś z 638e90bea, 43 wpisy)
→ dokładnie jak gra/src/... buildings.json w pinie (44, w tym mury_kamienne; palisada/mury wg pinu). Decyzja techniczna orkiestratora (zasada 9), wynik DECISION_REQUIRED z TURA-AI-C r2.
A = dane + tabele pochodne (derived/generowane z buildings) + testy pinowane do 43 → 44 wg pinu; parytet afford TURA-AI-B (dziś 34/36 przez brak mury_kamienne) ma wzrosnąć — zmierz.

## ZROBIONE
TURA-AI-A/B/C, DATA-ID-A (entity-ids.json — dodaj id nowego budynku wg tej samej konwencji, jeśli wymagane).

## Kryteria końca
Plik danych bajt-w-bajt (lub z udokumentowaną normalizacją jak dotąd) z pinem; pełny cargo test engine --locked --no-fail-fast: jedyny dopuszczalny błąd bridge_contract.rs:1520; parytet afford PRZED/PO; clippy 1.100.1 -D warnings, fmt, diff --check.
B (osobno, później) = front/UI jeśli coś wymaga.

## Allowlista
rust-port/engine/data/buildings.json, rust-port/engine/data/** (tylko pliki pochodne budynków i entity-ids.json), rust-port/engine/src/** tylko tam, gdzie testy/tabele pinują liczbę 43 lub listę budynków, rust-port/engine/tests/**, runs/<ID>/**.
Zakazy: gra/, renderer, src-tauri, mapgen/*; push/merge/PR; git add -A. CARGO_TARGET_DIR prywatny, usunąć po bramce.
