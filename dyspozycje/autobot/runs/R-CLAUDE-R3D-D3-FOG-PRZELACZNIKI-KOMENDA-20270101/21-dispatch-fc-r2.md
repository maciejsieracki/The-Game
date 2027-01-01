# DISPATCH RUNDA 2/10 (scalająca) — R-CLAUDE-R3D-D3-FOG-PRZELACZNIKI-KOMENDA-20270101
WYZWALACZ: FC r1 PASS-WITH-NOTES, ale b151aa1071 koliduje z wip (bridge.rs, bridge_contract.rs, bridgeTypes.typetest.ts); D2-85 czeka.
BAZA RUNDY: HEAD tej gałęzi (b151aa1071 + ten dispatch).

## ZADANIE
git fetch origin; git merge --no-ff 042b459c79 (dokładnie ten SHA wip; późniejszy tip nie jest zarzutem). Konflikty: obie strony; tests/suites/* tylko z python3 tests/suites/generate.py (w rust-port/engine), potem --check.

## KRYTERIA
Brak znaczników konfliktu; engine cargo test tematu, --lib, bridge_contract; view-model i src-tauri testy; cargo +1.100.1 fmt --check i clippy -D warnings; check 1.88.0; front tsc, npm run check, testy kontrolera; node tools/bramki-przed-push.mjs --base 042b459c79 bez czerwonych (czerwień obecna na czystym wip, np. perf-report-pl-en, nie jest wadą tematu); git diff --check. Poprawki tylko z konfliktów, kompilatora lub czerwonego testu.

## ZASADY
Scalanie wip do gałęzi tematu jest dozwolone i wymagane. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR usunięty po bramkach; cargo -j2. Zakaz pkill/killall, push, natywnej aplikacji. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>" BEZ nazwy modelu (rozstrzygnięte).

## Orchestrator decisions (after defence r2, binding for Final Control)

1. Trailing whitespace in another topic's report comes from wip unchanged: accepted, not a finding against this topic.
2. Model name in commit trailers is removed by the publish step, which rewrites this topic's commit messages: not a finding.
3. The full `--pelne` run is not required if the long gates it covers were run separately with rc=0; run engine tests again if you need them.
