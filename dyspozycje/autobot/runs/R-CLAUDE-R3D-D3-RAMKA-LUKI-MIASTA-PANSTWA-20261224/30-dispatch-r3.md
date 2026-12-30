# DISPATCH RUNDA 3/5 — R-CLAUDE-R3D-D3-RAMKA-LUKI-MIASTA-PANSTWA-20261224 (wspólna gałąź D3 na świeżym wip)
WYZWALACZ: Final Control r2 PASS-WITH-NOTES na bazie 7ba1ad185; po dołączeniu świeżego wip przez dział D3 bramki pokazały dwie czerwone rzeczy (przebieg 2026-12-25).
MODEL: OPUS/low na wszystkich etapach. BAZA RUNDY: HEAD worktree (wspólna gałąź 36/37/53 + 24 + 46/47 z wip e5fad4d3f).

## GOAL
Wspólna gałąź D3 na świeżym wip ma zielony komplet bramek, także KOD-EN, i nadaje się do scalenia.

## ZADANIE
1. rust-port/renderer/tests/view_unit_owners.rs:103 nie kompiluje się: brak pola zloze_ukryte w literale HexDynDto (test przyszedł z wip, pole z D3-8). Dopisz wartość jak w pozostałych literałach. Sprawdź wszystkie crate'y i testy, czy nie ma innych takich miejsc (--all-targets, renderer także --features gpu --no-run).
2. KOD-EN: krok i18n-kod-en w tools/bramki-przed-push.mjs dał 29 trafień blokujących na liniach tych gałęzi. Przetłumacz komentarze, nazwy testów i komunikaty na angielski; dane gry i klucze: `i18n-allow: <powód>` albo wpis w tools/i18n/kod-en-dopuszczenia.tsv. Opisy luk w listach nie zmieniają sensu; testy, które na nie patrzą, dostosuj bez osłabiania.
3. Komplet bramek na drzewie rundy.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. renderer: cargo test zielone, --features gpu --no-run kompiluje się.
2. node tools/bramki-przed-push.mjs: kod 0, i18n-kod-en 0 trafień blokujących.
3. src-tauri: cargo test --lib --features gpu3d w całości zielone, --lib zielone, payload_limit -- --ignored 13/13 bez zmiany limitu.
4. Pełny cargo test silnika, view-model i client zielone; node --test wszystkich *.test.mjs zielone (main.newgame-error.test.mjs był 25.12 zabity SIGKILL przy braku pamięci: uruchom bez równoległej kompilacji).
5. node tests/bridge_contract.cjs: jedyną dopuszczalną czerwienią jest brak sześciu komend save_slots::* (naprawia to D3-42 r5, nie poprawiaj tutaj). Wynik zapisz.
6. Zachowanie kodu bez zmian: diff rundy to komentarze, nazwy testów, komunikaty, jedno pole w teście i dopuszczenia.

## ALLOWLISTA
Pliki zmienione już przez te trzy gałęzie (git diff względem wip), rust-port/renderer/tests/view_unit_owners.rs, tools/i18n/kod-en-dopuszczenia.tsv, tests/suites z generatora, runs/ tego ID. NIE: gra/, reguły gry, koder render_payload.rs poza komentarzami, .github/**, WERSJE.md, playbook.json.

## BRAMKI
Jak w kryteriach oraz clippy --all-targets -D warnings i fmt --check (1.100.1) w engine, view-model, client, renderer, src-tauri; cargo +1.88.0 check --locked w engine i view-model; tsc --noEmit, npm run check. Długie w tle z czekaniem na wynik.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Przebieg przerwany, zabity albo nieuruchomiony nie jest zielony. Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu (ustalenie orkiestratora); inną poprawi dział D3 przy publikacji, nie zgłaszać jako decyzji. Bez pushu, scalania, PR i natywnej aplikacji Tauri.
# Stałe zapisy do każdego nowego dispatchu / operatorBrief
- WEB ROZSTRZYGA (dyspozycja właściciela 2026-12-24): zanim zadasz pytanie, sprawdź web na pinie 07d2fbd72 (git show / git grep gra/src). Jeśli web rozstrzyga, rób dokładnie jak web, bez pytania, i zapisz w raporcie plik:linia. DECISION_REQUIRED / „DO DECYZJI CZŁOWIEKA" tylko, gdy web sprawy nie rozstrzyga albo dotyczy rzeczy spoza gry. Pytanie „czy zrobić jak w webie" jest zakazane. Obowiązuje też Final Control.
- Nowy plik w engine/tests: python3 tests/suites/generate.py + suite_guard. Testy w grupie: cargo test --test suite_gNN.
- MSRV: cargo +1.88.0 check --locked.
- Przed końcem: git fetch, merge-tree z origin/rust-port-wip/civ3-claude-20261220, node tools/bramki-przed-push.mjs (1 = czerwone, 2 = niesprawdzone).
- Nowy krok/ścieżka CI: tools/bramki-przed-push.map.json. Nowy tools/dom-harness/run-*.mjs: do CI albo tools/dom-harness-ci-exceptions.json z powodem.
- Zakaz pkill/killall po wzorcu. Stopka: Co-Authored-By: Claude <noreply@anthropic.com>, bez modelu, rozstrzygnięte.
- Nowe literały MeshBatch: pole sort_point; HexDynDto: zloze_ukryte.
- Brzmienie ostateczne zasady WEB ROZSTRZYGA (zasada 13, CLAUDE.md na claude/rust-sivvrn 5dcd158c2): najpierw sprawdź kod gry webowej na pinie; jeśli jest tam konkretny sposób działania, przyjmij go bez pytania. Pytanie tylko przy konflikcie, nierozwiązanym problemie albo gdy web tego nie przedstawia.
- REGUŁA KOD-EN (wip od 25752064e): komentarze i nazwy testów w kodzie wyłącznie po angielsku, bez polskich znaków w kodzie; dane gry w kodzie: `i18n-allow: <powód>` albo wpis w tools/i18n/kod-en-dopuszczenia.tsv. Dotyczy linii z commitów tematu. Sprawdzenie: krok i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty w runs/ dalej po polsku.
- Rust 1.100.1 do fmt i clippy (cargo +1.100.1 …), taki sam jak w CI.
- BRAMKI FRONTU (wip od f054416f0, D5-70): node tools/bramki-przed-push.mjs przy zmianie src-tauri/frontend-v2 lub locales uruchamia typecheck, typecheck:harness, check, harness:i18n, mutacje i harness kreatora (ok. 2-3 min); testy node frontu tylko z --pelne. Najpierw npm ci w src-tauri/frontend-v2 i piny weba; NIE SPRAWDZONO oznacza brak tych warunków, nie wynik zielony.
- PINY WEBA (wip od 36fc9e5e6, D5-53): nowy pin weba w teście albo narzędziu frontu wymaga wiersza w .github/scripts/web-pins.tsv (oraz tools/bramki-przed-push.map.json i FRONTEND_CI_PINS dla frontend-v2), inaczej CI jest czerwone. Pin 07d2fbd72 jest używany; sprawdź, czy nowy plik testu trzeba dopisać.
- CI TESTY PO LINT (wip od 3a3faac48, D5-75): nowy krok cargo test po fmt/Clippy w tym samym jobie musi mieć taki sam warunek `if:` jak sąsiednie kroki testów, inaczej tools/rust-testy-po-lint.mjs daje czerwone CI.
- CI CLIENT I VIEW-MODEL (wip od efeaf1f8a, D5-72): zmiana w engine, renderer, view-model albo client uruchamia w CI testy client i view-model. Lokalnie bramki-przed-push robią view-model domyślnie, client tylko z --pelne; przy zmianie DTO dotykającej client uruchom cargo test w rust-port/client albo --pelne i podaj wynik.
- KOD-EN W BRAMKACH (wip od 0d37fee7b, D5-71): płytki klon bez origin/main daje NIE SPRAWDZONO z gotowym poleceniem: uruchom je, to nie jest wynik zielony. Próbne scalenie wip + gałąź liczy też linie gałęzi.
- NOWA KOMENDA POWŁOKI TAURI: lista komend jest przypięta w dwóch miejscach: rust-port/engine/tests/bridge_contract.rs i tests/bridge_contract.cjs (EXPECTED_TAURI_HANDLERS). Uzupełnij oba i uruchom node tests/bridge_contract.cjs. Długa bramka dotycząca zmienionego pliku ma być uruchomiona, nie tylko wymieniona jako NIE URUCHOMIONO.
- PAMIĘĆ: maszyna ma 15 GB i 4 rdzenie, równolegle biegną trzy tematy. Testy node frontu uruchamiaj bez równoległej kompilacji cargo; test zabity sygnałem SIGKILL nie jest wynikiem, powtórz go osobno. Katalogi cargo usuwaj po bramkach.
