# DISPATCH RUNDA 2/10 (scalająca) — R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101
WYZWALACZ: FC r1 PASS-WITH-NOTES, ale b151aa1071 koliduje z wip (bridge.rs, bridge_contract.rs, bridgeTypes.typetest.ts); D2-85 czeka.
BAZA RUNDY: HEAD tej gałęzi (b151aa1071 + ten dispatch).

## ZADANIE
git fetch origin; git merge --no-ff 042b459c79 (dokładnie ten SHA wip; późniejszy tip nie jest zarzutem). Konflikty: obie strony; tests/suites/* tylko z python3 tests/suites/generate.py (w rust-port/engine), potem --check.

## KRYTERIA
Brak znaczników konfliktu; engine cargo test tematu, --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy -D warnings; check 1.88.0; front tsc, npm run check, testy kontrolera; node tools/bramki-przed-push.mjs --base 042b459c79 bez czerwonych (czerwień obecna na czystym wip, np. perf-report-pl-en, nie jest wadą tematu); git diff --check. Poprawki tylko z konfliktów, kompilatora lub czerwonego testu.

## ZASADY
Scalanie wip do gałęzi tematu jest dozwolone i wymagane. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usunięty po bramkach; cargo -j2. Zakaz pkill/killall, push, natywnej aplikacji. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>" BEZ nazwy modelu (rozstrzygnięte).
