# DISPATCH RUNDA 4/10 — R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224 (scalenie z wip i z D3-34)
WYZWALACZ: orkiestrator 2026-12-30: wspólna gałąź 06e2ceaef0 (FC rundy 3: PASS) koliduje po nowych scaleniach w rust-port/engine/src/domain/mod.rs i tests/suites. Konflikt w kodzie idzie rundą, nie ręcznie.
BAZA RUNDY: HEAD tej gałęzi (06e2ceaef0 + ten dispatch).

## ZADANIE
1. `git fetch origin rust-port-wip/civ3-claude-20261220`. Jeśli na wip jest już commit 3f90114a7, scalenie ma go zawierać; scalaj najświeższy wip i zapisz w raporcie jego SHA i czy 3f90114a7 w nim jest.
2. `git merge --no-ff` wip. W domain/mod.rs zachowaj moduły obu stron (m.in. pre_battle_view i player_war_session, kolejność alfabetyczna). Pliki tests/suites/* wyłącznie z `python3 tests/suites/generate.py` (w rust-port/engine), potem `--check`.
3. `git merge --no-ff d8478166f0d912e8929dd13b4efb518894bba199` (D3-34 odświeżanie, FC PASS-WITH-NOTES, -fc rust-port-wip/claude-d3-odswiezanie-super-huge-fc). Te same reguły konfliktów. render_frame.rs i lib.rs: zachowaj obie strony.
4. Po scaleniach sprawdź miejsca scalone automatycznie, a zależne od obu stron (ramka, lista komend powłoki, bridge_contract.rs i tests/bridge_contract.cjs).

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Brak znaczników konfliktu; zmiany obu scalonych stron są w wyniku (tabela plików zmienionych po obu stronach).
2. Bramki zielone bez osłabiania asercji.
3. payload_limit dotrzymany (`cargo test --lib payload_limit -- --ignored` w src-tauri), największa wartość w raporcie.
4. Żadnych poprawek poza rozwiązaniem konfliktów i tym, co wymusza kompilator albo czerwony test; każdą wymień.

## ALLOWLISTA
Commity scalające (treść jednej ze stron albo suma obu); poprawki ręczne: rust-port/engine/src/domain/mod.rs, render_frame.rs, src-tauri/src/lib.rs, listy komend w testach powłoki, tests/suites/* z generatora, runs/ tego ID. NIE: gra/, WERSJE.md, playbook.json.

## BRAMKI
engine `cargo test --no-fail-fast` (całość); view-model, client, renderer `cargo test`; src-tauri `cargo test --lib`, `--features gpu3d`, payload_limit, `node tests/bridge_contract.cjs`; fmt --check i clippy --all-targets -D warnings (cargo +1.100.1); cargo +1.88.0 check --locked w engine; front npm ci, tsc --noEmit, npm run check, node --test wszystkich *.test.mjs z src i tools; node tools/bramki-przed-push.mjs; git diff --check.
Testy długie (powyżej 2 h łącznie) uruchamiaj `setsid nohup` do pliku i czekaj pętlą; przebieg przerwany limitem nie jest wynikiem. Testy node frontu z NODE_OPTIONS=--max-old-space-size=4096 i bez równoległej kompilacji cargo. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach. Zakaz pkill/killall po wzorcu. Nie uruchamiaj natywnej aplikacji. Zakaz push.

## REGUŁY
Zakaz „scalone poprawnie” na podstawie samej kompilacji. Komentarze i nazwy testów w kodzie po angielsku. Raporty po polsku. Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu.
