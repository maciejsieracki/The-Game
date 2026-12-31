# DISPATCH RUNDA 2/10 — R-CLAUDE-R3D-D3-PASEK-GORNY-DTO-20261231
WYZWALACZ: runda 1 DECISION_REQUIRED: bramka frontend-v2-szybkie czerwona na bazie (podwójny import showHintMessage w main.ts). ROZSTRZYGNIĘTE: poprawka D6 jest już na wip; nie pytaj ponownie.
BAZA RUNDY: HEAD tej gałęzi (5f7e703620 + ten dispatch).

## ZADANIE
1. git fetch origin rust-port-wip/civ3-claude-20261220; git merge --no-ff 9b951a538d (dokładnie ten SHA; późniejszy tip nie jest zarzutem). Konflikty: zachowaj obie strony; tests/suites/* tylko z python3 tests/suites/generate.py (w rust-port/engine), potem --check.
2. Nie zmieniaj main.ts ręcznie; po scaleniu uruchom bramki.

## KRYTERIA
K1-K3 z 00-dispatch.md pozostają. K4: engine testy tematu, --lib, bridge_contract; view-model i src-tauri testy; fmt i clippy -D warnings (cargo +1.100.1); check 1.88.0; front tsc, npm run check, node --test; node tools/bramki-przed-push.mjs --base 9b951a538d bez czerwonych (kod zapisany); git diff --check.

## ALLOWLISTA i ZASADY
Jak w 00-dispatch.md (plus commit scalający). Stopka bez nazwy modelu.
