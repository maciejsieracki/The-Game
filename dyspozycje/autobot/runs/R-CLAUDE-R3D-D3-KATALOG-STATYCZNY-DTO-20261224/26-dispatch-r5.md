# DISPATCH RUNDA 5/5 — R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224
WYZWALACZ: runda 4 zakończona statusem DECISION_REQUIRED (24-obrona-r4.md). Punkty D1-D6 rozstrzyga dział D3 na podstawie 20-dispatch-r2.md; nie są już pytaniami.

## Rozstrzygnięcia
- D1 (dane silnika różne od pinu): nie blokuje. GOAL z 20-dispatch-r2.md mówi „dane równe danym, na których gra silnik”; pierwotne zdanie z 00 o równości z pinem dla units, counters, tech i terrainImprovements jest nim zastąpione. Synchronizację plików robi D6.
- D2 (osiem plików testów i fixture z +2 −0): zgoda, to skutek odczytu katalogu przy starcie. Allowlista rozszerzona o src/main.*.test.mjs, src/controller/*.test.mjs, src/viewRefresh.fixture.mjs i tools/dom-harness/*.mjs: wyłącznie atrapa get_static_catalog.
- D3 (brak Eq w BridgeResponse i BridgeDispatch, COMMAND_KINDS): przyjęte jako odchylenie wymuszone. Jeśli po scaleniu inne DTO mają `impl Eq` z uzasadnieniem (wzór PreBattleDto), zastosuj ten sam wzór i przywróć Eq.
- D5 (konflikty z wip): zadanie tej rundy.
- D6 (wiki): luka przyjęta i nazwana; portLevel2 zostaje niepodpięty.

## ZADANIE
1. Scal `git merge --no-ff` commit 3985e1714cea81da76067794dad71d1b38991629 (wspólna gałąź D3 po Final Control, z wip c7d29efd3; lokalny w tym repo) (konflikty: zachowaj obie strony; tests/suites wyłącznie `python3 tests/suites/generate.py`).
2. Test engine_data_matches_the_pin_record_by_record_except_the_named_divergences (static_catalog_contract.rs:705-811) wymaga dziś dokładnej równości listy rozbieżności, więc aktualizacja danych w D6 zaczerwieni go wpisem „nieaktualnym”. To łamie kryterium 5 z 20-dispatch-r2.md. Zostaw czerwień dla rozbieżności spoza listy, a zniknięcie znanej rozbieżności ma być zielone. Dowód: symulacja podmiany units.json na wersję pinu (z kopii, cofnięta) nie czerwieni tego testu, a zepsucie jednego rekordu spoza listy czerwieni.
3. Nowe i zmienione linie kodu tego tematu spełniają regułę KOD-EN (komentarze i nazwy testów po angielsku), jeśli scalona baza ją zawiera; sprawdź krokiem i18n-kod-en. Teksty gry i etykiety: `i18n-allow: <powód>` albo wpis w tools/i18n/kod-en-dopuszczenia.tsv.
4. Komplet bramek z 00 i 20 na scalonym drzewie.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Drzewo scalone, bez znaczników konfliktu, wszystkie zmiany obu stron obecne (tabela plików zmienionych po obu stronach).
2. Punkt 2 dowiedziony w obu kierunkach.
3. bridge_contract, suite_g12 static_catalog, suite_guard, clippy, fmt, MSRV 1.88, tsc, npm run check, node --test wszystkich plików, node tools/bramki-przed-push.mjs: zielone.
4. Katalog dalej budowany jednym odczytem przy starcie, rozmiar i czas w raporcie.

## ALLOWLISTA
Jak w 00 i 20, rozszerzona o D2 i o pliki konfliktowe scalenia (tylko treść jednej ze stron). NIE: gra/, pliki danych silnika, WERSJE.md, playbook.json.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz ponownego zgłaszania D1, D2, D3 i D6 jako decyzji. Zakaz „zielone” bez uruchomienia na scalonym drzewie. To ostatnia runda tego ID: usterkę w zakresie napraw w Obronie, nie zostawiaj jako uwagi.
Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu (rozstrzygnięte przez orkiestratora, ważniejsze niż domyślna atrybucja).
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
- Brzmienie ostateczne zasady WEB ROZSTRZYGA (zasada 13, CLAUDE.md na claude/rust-sivvrn 5dcd158c2): najpierw sprawdź kod gry webowej na pinie; jeśli jest tam konkretny sposób działania, przyjmij go bez pytania. Pytanie tylko przy konflikcie, nierozwiązanym problemie albo gdy web tego nie przedstawia.
- REGUŁA KOD-EN (wip od 25752064e): komentarze i nazwy testów w kodzie wyłącznie po angielsku, bez polskich znaków w kodzie; dane gry w kodzie: `i18n-allow: <powód>` albo wpis w tools/i18n/kod-en-dopuszczenia.tsv. Dotyczy linii z commitów tematu. Sprawdzenie: krok i18n-kod-en w node tools/bramki-przed-push.mjs. Raporty w runs/ dalej po polsku.
- Rust 1.100.1 do fmt i clippy (cargo +1.100.1 …), taki sam jak w CI.
- BRAMKI FRONTU (wip od f054416f0, D5-70): node tools/bramki-przed-push.mjs przy zmianie src-tauri/frontend-v2 lub locales uruchamia typecheck, typecheck:harness, check, harness:i18n, mutacje i harness kreatora (ok. 2-3 min); testy node frontu tylko z --pelne. Najpierw npm ci w src-tauri/frontend-v2 i piny weba; NIE SPRAWDZONO oznacza brak tych warunków, nie wynik zielony.
- PINY WEBA (wip od 36fc9e5e6, D5-53): nowy pin weba w teście albo narzędziu frontu wymaga wiersza w .github/scripts/web-pins.tsv (oraz tools/bramki-przed-push.map.json i FRONTEND_CI_PINS dla frontend-v2), inaczej CI jest czerwone. Pin 07d2fbd72 jest używany; sprawdź, czy nowy plik testu trzeba dopisać.
- CI TESTY PO LINT (wip od 3a3faac48, D5-75): nowy krok cargo test po fmt/Clippy w tym samym jobie musi mieć taki sam warunek `if:` jak sąsiednie kroki testów, inaczej tools/rust-testy-po-lint.mjs daje czerwone CI.
- CI CLIENT I VIEW-MODEL (wip od efeaf1f8a, D5-72): zmiana w engine, renderer, view-model albo client uruchamia w CI testy client i view-model. Lokalnie bramki-przed-push robią view-model domyślnie, client tylko z --pelne; przy zmianie DTO dotykającej client uruchom cargo test w rust-port/client albo --pelne i podaj wynik.
- KOD-EN W BRAMKACH (wip od 0d37fee7b, D5-71): płytki klon bez origin/main daje NIE SPRAWDZONO z gotowym poleceniem: uruchom je, to nie jest wynik zielony. Próbne scalenie wip + gałąź liczy też linie gałęzi.

# DOPISEK DO DISPATCHU r5 (dział D3, 2026-12-30 07:10 UTC)
Runda 5 przerwana 2026-12-25 limitem użycia konta (INFRA) w trakcie pracy Operatora. Trwa ta sama, ostatnia runda 5/5.
Stan zastany: 3b30b336e (scalenie z 3985e1714) i niezatwierdzone zmiany poprzednika w static_catalog_view.rs, static_catalog_contract.rs i view-model/src/static_catalog.rs. Przejrzyj je (git diff), zachowaj, jeśli są zgodne z 26-dispatch-r5.md, i zatwierdź przed dalszą pracą.
Potem dołącz świeży wip e5fad4d3f6e205032996e70aab5912ffb47dec35 (git merge --no-ff; units.json jest tam już zgodny z pinem, więc lista znanych rozbieżności ma się skrócić bez czerwieni, dokładnie jak w punkcie 2 dispatchu).
Znane, nie naprawiaj tutaj: rust-port/renderer/tests/view_unit_owners.rs:103 bez pola zloze_ukryte (naprawia wspólna gałąź D3, runda 3) oraz node tests/bridge_contract.cjs bez save_slots::* (D3-42 r5). Nową komendę powłoki dopisuje się w obu listach, ale get_static_catalog jest komendą silnika, więc jej to nie dotyczy; sprawdź.
