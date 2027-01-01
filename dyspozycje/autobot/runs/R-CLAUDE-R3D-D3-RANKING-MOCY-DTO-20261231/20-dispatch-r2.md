# DISPATCH RUNDA 2/10 (scalająca) — R-CLAUDE-R3D-D3-RANKING-MOCY-DTO-20261231
WYZWALACZ: orkiestrator 2027-01-01: c5363a944e koliduje z D3-75 koniec gry (a834259855), które wchodzi przed nim w partii 14.
BAZA RUNDY: HEAD tej gałęzi (c5363a944e + ten dispatch).

## ZADANIE
1. git fetch origin; git merge --no-ff najnowszy origin/rust-port-wip/civ3-claude-20261220 (zapisz SHA; późniejszy tip nie jest zarzutem), potem git merge --no-ff a834259855 (rust-port-wip/claude-d3-koniec-gry-fc; jeśli już przodek, zapisz i pomiń).
2. Konflikty (m.in. bridge.rs, domain/mod.rs, bridge_contract.rs, bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts): zachowaj obie strony; tests/suites/* tylko z python3 tests/suites/generate.py (w rust-port/engine), potem --check.
3. Sprawdź miejsca scalone automatycznie zależne od obu stron.

## KRYTERIA (PRAWDA/FAŁSZ)
1. Brak znaczników konfliktu; lista plików zmienionych po obu stronach z komendami git.
2. PEŁNE testy silnika: cargo test (całość) ORAZ cargo test --test suite_slow --test p6_d4_relief_seeds (są test=false); view-model, src-tauri testy; fmt i clippy -D warnings (cargo +1.100.1); check 1.88.0; node tests/bridge_contract.cjs; front tsc, npm run check, testy kontrolera; bramki-przed-push bez czerwonych; git diff --check.
3. Poprawki tylko z konfliktów, kompilatora lub czerwonego testu; każdą wymień.

## ZASADY
Allowlista: commity scalające, pliki w konflikcie, runs/ tego ID. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usunięty po bramkach; cargo -j2, SIGKILL nie jest wynikiem. Zakaz pkill/killall, push, natywnej aplikacji. Scalanie wip do gałęzi tematu jest DOZWOLONE i wymagane (to nie integracja). Stopka bez nazwy modelu.
