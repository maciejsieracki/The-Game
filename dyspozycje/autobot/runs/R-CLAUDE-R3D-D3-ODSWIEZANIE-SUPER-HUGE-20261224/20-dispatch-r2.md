# DISPATCH RUNDA 2/5 — R-CLAUDE-R3D-D3-ODSWIEZANIE-SUPER-HUGE-20261224 (scalenie)
WYZWALACZ: Final Control r1 PASS-WITH-NOTES, uwaga 3: gałąź koliduje z nowszym kodem w render_frame.rs, lib.rs i tests/suites. Wspólna gałąź D3 (36/37/53 + 24 + 46/47) jest po Final Control i ma dołączony wip c7d29efd3.
MODEL: OPUS/low na wszystkich etapach. 00-dispatch.md obowiązuje dalej (granice, reguły, kryteria 2, 3, 4, 6, 7, 8).
DO DOŁĄCZENIA: 3985e1714 (wspólna gałąź D3 z wip c7d29efd3; pełny SHA w operatorBrief).

## ZADANIE
1. `git merge --no-ff` tej gałęzi w worktree. Konflikty w kodzie rozwiąż z zachowaniem OBU stron:
   - render_frame.rs: szybkie liczenie po indeksie heksa (ten temat) razem z turn_keys, city_states, build_render_frame_with, worker_fields, faktami złóż i listami luk ze wspólnej gałęzi. Nowe ścieżki, które doszły po obu stronach (np. pola robotników liczone po całej mapie), sprawdź pod kątem kosztu kwadratowego na 672x476.
   - src-tauri/src/lib.rs: wątek silnika i pamięć mapy razem z guarded_commands, layoutem 4 i komendami wip.
   - tests/suites wyłącznie `python3 tests/suites/generate.py`.
2. Nowa ramka ma być tą samą ramką: porównanie bajt w bajt odpowiedzi render_session (format kompaktowy i pełny) oraz get_state PRZED (3985e1714) i PO (scalenie) dla czterech typów świata na 168x120 i dla 672x476: start, gra, późna gra z ulepszeniami, drogami i miastami, z mgłą i bez; do tego tryb budowy i trwająca wycinka.
3. Pomiar czasu PRZED i PO na zmianę jak w rundzie 1. PRZED to wspólna gałąź, nie stary wip.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Scalone drzewo ma wszystkie zmiany obu stron (tabela plików zmienionych po obu stronach), bez znaczników konfliktu.
2. Odpowiedzi równe bajt w bajt we wszystkich stanach z punktu 2.
3. render_session na 672x476 co najmniej 3 razy szybciej niż PRZED w stanach start i gra; na 168x120 żaden stan nie jest wolniejszy o ponad 5 %.
4. Mutacje z rundy 1 (podwójna ramka, podwójna mapa, zgubiona droga, rozkazy poza wątkiem) dalej czerwienią testy.
5. payload_limit 13/13, limit bez zmian; gpu3d w całości zielone (`cargo test --lib --features gpu3d`).
6. Linie dodane przez ten temat spełniają KOD-EN: 15 trafień z rundy 1 (nazwy testów i literały) poprawione.

## ALLOWLISTA
Jak w 00, plus pliki konfliktowe scalenia i wymuszone przez kompilator literały (wymienione w raporcie). NIE: gra/, render_payload.rs (koder), reguły D6, WERSJE.md, playbook.json.

## BRAMKI
engine: pełny cargo test, clippy --all-targets -D warnings, fmt; view-model i client cargo test; renderer cargo test; src-tauri: --lib, --lib --features gpu3d, payload_limit -- --ignored, clippy z gpu3d i bez, fmt; cargo +1.88.0 check --locked (engine, src-tauri); front: npm ci, tsc --noEmit, npm run check, node --test wszystkich *.test.mjs; node tools/bramki-przed-push.mjs. cargo +1.100.1 dla fmt i clippy.
Stany i binarki pomiaru z rundy 1: odsw-* w scratchpadzie (mogły zostać po starym układzie 3; w razie potrzeby zbuduj od nowa).

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz „scalone poprawnie” na podstawie samej kompilacji i zakaz porównywania z binarką sprzed wspólnej gałęzi. Rozbieżność bajtów wyjaśnij i napraw, nie opisuj jako „oczekiwana”, chyba że ma dowód z weba.
Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu (ustalenie orkiestratora). Inną stopkę dział D3 poprawi przy publikacji; to nie jest decyzja do zgłaszania.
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
