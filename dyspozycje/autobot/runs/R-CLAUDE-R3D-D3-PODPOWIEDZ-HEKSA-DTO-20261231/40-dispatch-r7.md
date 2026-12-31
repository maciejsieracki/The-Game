# DISPATCH RUNDA 7/10 (scalająca) — R-CLAUDE-R3D-D3-PODPOWIEDZ-HEKSA-DTO-20261231
WYZWALACZ: orkiestrator 2026-12-31: partia 3 na wip@e42bc9cf78; scalić claude-d3-podpowiedz-heksa-fc z tym SHA. D2-12 czeka na wynik.
BAZA RUNDY: HEAD tej gałęzi (c1fe6a1f0d + ten dispatch).

## ZADANIE
1. git fetch origin rust-port-wip/civ3-claude-20261220; git merge --no-ff e42bc9cf78 (dokładnie ten SHA; późniejszy tip wip nie jest zarzutem).
2. Konflikty: zachowaj obie strony (bridge.rs, bridge_contract.rs: warianty, pola odpowiedzi, próbki i liczniki obu stron). tests/suites/* wyłącznie z python3 tests/suites/generate.py (w rust-port/engine), potem --check.
3. Sprawdź miejsca scalone automatycznie zależne od obu stron (mock i real adapter, bridgeTypes.ts, commands.ts, typetest, tools/i18n/kod-en-dopuszczenia.tsv).

## KRYTERIA (PRAWDA/FAŁSZ)
1. Brak znaczników konfliktu; raport ma listę plików zmienionych po obu stronach z komendami git i sposób rozwiązania konfliktów.
2. Zielone: engine cargo test (całość), view-model, client, renderer, src-tauri testy; fmt i clippy -D warnings (cargo +1.100.1); cargo +1.88.0 check --locked (engine); node tests/bridge_contract.cjs; front tsc, npm run check, node --test; node tools/bramki-przed-push.mjs (nic czerwonego; kod zapisany); git diff --check.
3. Żadnych poprawek poza rozwiązaniem konfliktów i tym, co wymusza kompilator albo czerwony test; każdą wymień.

## ALLOWLISTA
Commit scalający; ręcznie tylko pliki w konflikcie, listy komend w testach, runs/ tego ID. NIE: gra/, WERSJE.md, playbook.json.

## REGUŁY
CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach; testy >2 h setsid nohup; testy node bez równoległej kompilacji cargo. Zakaz pkill/killall, push, natywnej aplikacji. Komentarze i nazwy testów po angielsku. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>" BEZ nazwy modelu.
