# DISPATCH RUNDA 6/10 — R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224 (świeży wip + D3-2 + D3-38 + D3-19)
WYZWALACZ: runda 5 (tylko raport) zakończona DECISION_REQUIRED: scalać tip wip czy nie. ROZSTRZYGNIĘTE przez D3 (rzecz inżynierska, nie gameplay): wariant (a), scalamy świeży tip wip z pełnymi bramkami. Nie zadawaj tego pytania ponownie.
BAZA RUNDY: HEAD tej gałęzi (7d7fc832f7 + ten dispatch).

## ZADANIE
0. Zacommituj niezacommitowane raporty 22/23/25/27 w runs/ tego ID.
1. `git fetch origin rust-port-wip/civ3-claude-20261220`. Zapisz SHA tipu pobranego TERAZ (W) i `git merge --no-ff` W. **Kryterium świeżości odnosi się wyłącznie do W**: wip jest ruchomy, późniejszy tip NIE jest zarzutem ani powodem FAIL (ewentualny konflikt z późniejszym tipem tylko odnotuj wynikiem merge-tree).
2. `git merge --no-ff` kolejno: 9600c4140 (D3-2, -fc rust-port-wip/claude-d3-ulepszenia-budowa-fc), a2b1ee7a6 (D3-38, -fc ...katalog-statyczny-dto-fc), 120e9dd67f (D3-19, -fc ...dto-bench-fc). Który już jest przodkiem HEAD: zapisz i pomiń.
3. Konflikty: zachowaj obie strony; tests/suites/* wyłącznie z `python3 tests/suites/generate.py` (w rust-port/engine), potem `--check`. Listy modułów i komend: suma obu stron.
4. Po scaleniach sprawdź miejsca scalone automatycznie zależne od obu stron (ramka, lista komend powłoki, bridge_contract.rs, tests/bridge_contract.cjs).
5. Po D3-19 uruchom benchmark z render_payload_bench_tests.rs i podaj wynik (rozmiar mógł się zmienić).

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Brak znaczników konfliktu; dla KAŻDEGO scalenia raport ma tabelę (albo załączony plik obok raportu) plików zmienionych po obu stronach, wygenerowaną komendami git, z komendami w raporcie.
2. Bramki zielone bez osłabiania asercji.
3. payload_limit dotrzymany, największa wartość w raporcie.
4. Żadnych poprawek poza rozwiązaniem konfliktów i tym, co wymusza kompilator albo czerwony test; każdą wymień.
5. Każde twierdzenie w raporcie (obecność commitu, przodkostwo) poparte wynikiem komendy.

## ALLOWLISTA
Commity scalające (treść jednej ze stron albo suma obu); poprawki ręczne: rust-port/engine/src/domain/mod.rs, render_frame.rs, src-tauri/src/lib.rs, listy komend w testach powłoki, tests/suites/* z generatora, runs/ tego ID. NIE: gra/, WERSJE.md, playbook.json.

## BRAMKI
engine `cargo test --no-fail-fast` (całość); view-model, client, renderer `cargo test`; src-tauri `cargo test --lib`, `--features gpu3d`, payload_limit, `node tests/bridge_contract.cjs`; fmt --check i clippy --all-targets -D warnings (cargo +1.100.1); cargo +1.88.0 check --locked w engine; front npm ci, tsc --noEmit, npm run check, node --test wszystkich *.test.mjs z src i tools; node tools/bramki-przed-push.mjs; git diff --check.
Testy długie (powyżej 2 h łącznie) uruchamiaj `setsid nohup` do pliku i czekaj pętlą; przebieg przerwany limitem nie jest wynikiem. Testy node frontu z NODE_OPTIONS=--max-old-space-size=4096 i bez równoległej kompilacji cargo. CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach. Zakaz pkill/killall po wzorcu. Nie uruchamiaj natywnej aplikacji. Zakaz push.

## REGUŁY
Zakaz „scalone poprawnie” na podstawie samej kompilacji. Komentarze i nazwy testów w kodzie po angielsku. Raporty po polsku. Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu.
