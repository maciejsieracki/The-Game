# DISPATCH RUNDA 4/5 — R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
WYZWALACZ: runda 3 zakończona statusem DECISION_REQUIRED (20-obrona-r3.md). Poniższe rozstrzyga dział D3; nie zgłaszać ponownie jako decyzji.

## Rozstrzygnięcia
- D2 (nazwa i czas zapisu): web rozstrzyga. Czas i etykietę dokłada warstwa gry przy zapisie, nie reguły silnika: gra/src/main.ts:37183 (`const savedAt = new Date().toISOString()`), :37255, :37494 (`persistSaveToSlot(slotId, label)`), game/save.ts:250-258. W porcie robi to front z powłoką: write_save przyjmuje też label i savedAt (ISO z frontu, jak web), powłoka zapisuje je w pliku metadanych, a lista je oddaje. Silnika nie zmieniać. Treść zapisu dalej bajt w bajt bez zmian.
- D1 (kryterium 9, wariant b): zostaje test strukturalny i mutacja R; zależności testowej nie dodajemy.
- D3 (stopka): Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu (ustalenie orkiestratora). Jeśli commit ma inną stopkę, dział D3 zmieni ją przy publikacji; to nie jest decyzja do zgłaszania.

## ZADANIE
1. write_save z label i savedAt: walidacja (label przycięty jak web, rozsądny limit długości, savedAt jako poprawny czas ISO albo nazwany błąd), zapis do metadanych, usługa frontu write(slot, text, label) z czasem podanym przez wstrzykiwany zegar (test bez prawdziwego czasu).
2. Brak lub uszkodzenie pliku metadanych: label i savedAt puste jak web (:250-258), reszta z pełnego zapisu; test.
3. Kolejność zapisu treści i metadanych: awaria między nimi nie zostawia metadanych innego zapisu jako prawdziwych (test).
4. Test od końca do końca: allocate → write z etykietą → list pokazuje etykietę i czas → ponowne otwarcie katalogu → to samo.
5. Dołącz świeży wip i uruchom komplet bramek z 00, także --features gpu3d.
Allowlista bez zmian.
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
