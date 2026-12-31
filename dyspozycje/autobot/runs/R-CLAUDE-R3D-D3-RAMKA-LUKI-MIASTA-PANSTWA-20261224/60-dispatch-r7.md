# DISPATCH RUNDA 7/10 (scalająca) — R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224
WYZWALACZ: orkiestrator 2026-12-31: partia 5 na wip b1a4d8942; wspólna (a466fc4ba6) i D3-69 lista armii (c12e0e8bfe) kolidują w tests/bridge_contract.rs i bridgeTypes.typetest.ts. Ma powstać JEDNO SHA.
BAZA RUNDY: HEAD tej gałęzi (a466fc4ba6 + ten dispatch).

## ZADANIE
1. git fetch origin rust-port-wip/civ3-claude-20261220; git merge --no-ff b1a4d8942 (dokładnie ten SHA; późniejszy tip nie jest zarzutem, tylko odnotuj merge-tree).
2. git merge --no-ff c12e0e8bfe (rust-port-wip/claude-d3-lista-armii-fc); jeśli już przodek, zapisz i pomiń.
3. Konflikty: zachowaj obie strony (warianty komend, próbki, liczniki, pola odpowiedzi, listy typów). tests/suites/* wyłącznie z python3 tests/suites/generate.py, potem --check.
4. Sprawdź miejsca scalone automatycznie zależne od obu stron (bridge.rs, mock i real adapter, bridgeTypes.ts, commands.ts, tests/bridge_contract.cjs, atrapy w testach frontu, ramka_luki_straz).

## KRYTERIA (PRAWDA/FAŁSZ)
1. Brak znaczników konfliktu; raport ma listę plików zmienionych po obu stronach z komendami git i sposób rozwiązania.
2. Zielone: engine cargo test (całość) ORAZ cargo test --test suite_slow --test p6_d4_relief_seeds (są test=false); view-model, client, renderer, src-tauri --lib i --features gpu3d (szeregowo, jak CI), payload_limit --ignored; fmt i clippy -D warnings (cargo +1.100.1); cargo +1.88.0 check --locked; node tests/bridge_contract.cjs; front tsc, npm run check, node --test; node tools/bramki-przed-push.mjs (nic czerwonego, kod zapisany); git diff --check.
3. Żadnych poprawek poza konfliktami i tym, co wymusza kompilator albo czerwony test; każdą wymień.

## ALLOWLISTA
Commity scalające; ręcznie pliki w konflikcie oraz pliki wymagające poprawki z kompilatora/czerwonego testu; runs/ tego ID. NIE: gra/, WERSJE.md, playbook.json.

## REGUŁY
CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach; kompiluj z -j2 (mało pamięci, SIGKILL nie jest wynikiem); testy długie setsid nohup; testy node bez równoległej kompilacji cargo. Zakaz pkill/killall, push, natywnej aplikacji. Stopka "Co-Authored-By: Claude <noreply@anthropic.com>" BEZ nazwy modelu.
