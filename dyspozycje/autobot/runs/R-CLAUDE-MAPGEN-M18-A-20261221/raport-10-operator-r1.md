# 10-operator-r1 — R-CLAUDE-MAPGEN-M18-A-20261221

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-MAPGEN-M18-A-20261221
GOAL: mapgen/generate.rs — orkiestracja generator.ts @07d2fbd72 :150-477 (prep, przebiegi 1..3h-coast), adapter GeneratedMap<->HexRecord, jeden wspólny Mulberry32, terrain_scratch, 4 typy świata; bez przełączenia sesji, bez rzek.
ZMIANY/COMMIT: 19ab1b6fc904fef4f1ede1af00200c0b3351de33 na claude-wip/m18-a (worktree /tmp/claude-0/s/652261097068/op-m18-wt)
- rust-port/engine/src/domain/mapgen/generate.rs (3 -> ~700 linii): `generate_until_coast`, `GenRng` (jeden Mulberry32 + licznik wywołań), `MapGenState` (hexes, land_scores, terrain_scratch, zone_of, perm, rng, tiery — wejście dla M18-B), `hex_record_to_generated_map` / `generated_map_to_hex_record`. Komentarze pin:linia, kod po angielsku.
- rust-port/engine/tests/p6_m18_a_generate.rs (4 testy, po jednym na typ świata, 2 seedy każdy).
- rust-port/engine/tests/p6_m18_a_vectors/gen_m18_a_vectors.mjs + web-m18-a.json: wektory z URUCHOMIONEGO generator.ts (git archive pinu do scratchpadu, kopia generator.m18.ts z dwoma łatkami tekstowymi: licznik rand() i hak przerwania przed generator.ts:478, bundel esbuild). 4 typy × seedy 1234/987654, 76×52, genOpts domyślne.
- types.rs, mod.rs: bez zmian (niepotrzebne). Allowlista dotrzymana; gra/, rivers_e2*, renderer, src-tauri, playable* nietknięte.
TESTY:
- PRZED: generate.rs = szkielet 3 linie, brak testów p6_m18_a* (0 testów).
- PO: `cargo test --test p6_m18_a_generate` — 4 passed, 0 failed (3,3 s). Zgodność z webem: teren i nakładka każdego heksu, kolejność kluczy (Object.keys), liczba heksów, liczba wywołań rand() — identyczne dla 8/8 przypadków (rand: kontynenty 74832/5445, pangea 300580/17730, wyspy 64779/7001, ziemia 43392/2349).
- Czas (debug, 76×52): kontynenty ~0,95 s, wyspy ~0,85 s, ziemia ~1,0 s, pangea 1,4–1,9 s na przypadek. Generacja wektorów web: ~5 s.
- `cargo clippy --lib --test p6_m18_a_generate -- -D warnings`: czysto. `cargo fmt --check` (2 pliki): OK. `git diff --cached --check`: OK.
- NIE_ZMIERZONO: pełne `cargo test` silnika (zmiana dodaje tylko nowy moduł/test, bez zmian istniejących API); czas dla 168×120 i większych.
BLOKADY: brak.
UWAGI:
- Pominięte diagnostyki bez wpływu na hexes: reportMapGenPhase, timery, snapPangeaBagelAudit (no-op bez startPangeaBagelAudit).
- Nakładka po 3h-coast to w webie same `brak` (las dopiero w :628) — test nakładki jest więc słaby do M18-B.
- CARGO_TARGET_DIR wskazany przez zadanie (civ3-target) jest współdzielony — nie usuwałem go; do decyzji orkiestratora.
- `forest_tier` w MapGenState jest przygotowany dla części B (nieużywany w A).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator (Sonnet); potem M18-B (rzeki od :478, po M07E2-B/M08-B).
DEPLOY/PUSH: NIE WYKONANO
