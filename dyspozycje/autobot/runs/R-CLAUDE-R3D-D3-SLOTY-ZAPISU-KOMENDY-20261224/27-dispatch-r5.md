# DISPATCH RUNDA 5/5 — R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224 (PILNE: czerwone CI na wip)
WYZWALACZ: po scaleniu D3-42 (wip d52318cd7) krok „Bridge contract (node tests/bridge_contract.cjs)” jest czerwony. Odtworzone przez dział D3 na aef7678de: „Tauri handler list differs from EXPECTED_TAURI_HANDLERS”, brakuje save_slots::{list_saves, write_save, read_save, delete_save, allocate_save_slot, set_last_played}.
PRZYCZYNA PROCESOWA: rundy 1-4 uzupełniły listę w bridge_contract.rs, ale nie w tests/bridge_contract.cjs; bramki-przed-push wypisały bridge-contract-cjs jako długą, NIEURUCHOMIONĄ.
MODEL: HAIKU, effort high. BAZA: aef7678dedbfc54c32a054d8c0c54f7734d25a69 (świeży wip z D3-42).

## GOAL
tests/bridge_contract.cjs jest zielony na wip, a rozjazd listy komend powłoki z obiema listami testów wykrywa szybka bramka lokalna przed pushem.

## ZADANIE
1. Dopisz sześć nazw do EXPECTED_TAURI_HANDLERS w tests/bridge_contract.cjs. Kontroli negatywnych nie osłabiaj.
2. Kontrola klasy błędu: samo porównanie list (bez kompilacji powłoki) dostępne jako szybkie wywołanie tego samego pliku (np. argument `--handlers-only`, który kończy się przed pierwszym cargo i wypisuje, że probe powłoki NIE był uruchomiony) i wpięte w tools/bramki-przed-push.map.json jako szybka bramka dla src-tauri/src/lib.rs, tests/bridge_contract.cjs i rust-port/engine/tests/bridge_contract.rs. Bez argumentu zachowanie pliku bez zmian.
3. Sprawdź, czy ta sama lista komend jest przypięta jeszcze gdzieś (git grep nazw komend, np. gpu3d_input, w tests/, tools/, src-tauri/, .github/). Wynik w raporcie; rozjazd napraw w ramach allowlisty albo zgłoś.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. `node tests/bridge_contract.cjs` w całości: kod 0 (z kompilacją probe, ok. 20 min; uruchom w tle i poczekaj na wynik).
2. `cargo test --test bridge_contract` w rust-port/engine: zielone.
3. Szybka bramka: zielona na stanie po poprawce, czerwona po usunięciu jednej nazwy z cjs i po dopisaniu nieznanej komendy w lib.rs (mutacje cofnięte z kopii); `node tools/bramki-przed-push.mjs --plan` pokazuje ją dla zmiany lib.rs.
4. node --test tools/bramki-przed-push.test.mjs i testy mapy zielone; node tools/bramki-przed-push.mjs: kod 0.
5. Diff kodu tylko w plikach z allowlisty.

## ALLOWLISTA
tests/bridge_contract.cjs, tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs (tylko nowa bramka), runs/ tego ID. NIE: src-tauri/**, rust-port/**, .github/**, gra/, WERSJE.md, playbook.json.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Zakaz „zielone” bez pełnego przebiegu node tests/bridge_contract.cjs. Bramka wypisana jako NIE URUCHOMIONO nie jest wynikiem.
To ostatnia runda tego ID: usterkę w zakresie napraw w Obronie. Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu (ustalenie orkiestratora); inną poprawi dział D3 przy publikacji.
Bez pushu, scalania, PR i natywnej aplikacji Tauri.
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

# DOPISEK DO DISPATCHU r5 (dział D3 na zlecenie orkiestratora, 2026-12-25 07:08 UTC; obowiązuje wszystkie etapy od tej chwili)
Druga usterka tego samego tematu: CI „Frontend v2” na wip jest czerwone (strażnik dynamiczny: tools/check-frontend-ci-paths.mjs --dynamic <log z probe>, krok w frontend-v2.yml; jego testy jednostkowe check-frontend-ci-paths.test.mjs są zielone i tej usterki NIE wykrywają). Nowy src-tauri/frontend-v2/src/controller/saveSlots.test.mjs czyta src-tauri/src/lib.rs, a ścieżki nie ma w `paths` w .github/workflows/frontend-v2.yml.
ZADANIE 4: dopisz "src-tauri/src/lib.rs" w `paths` dla push i pull_request, a jeśli mapa bramek (tools/bramki-przed-push.map.json) odwzorowuje te ścieżki, także tam.
KRYTERIUM 6: odtwórz lokalnie krok CI z probe i `--dynamic` (polecenia z frontend-v2.yml): czerwony bez poprawki, zielony po niej; pełne `node --test` wszystkich *.test.mjs z src i tools zielone; test mapy bramek zielony.
KRYTERIUM 7: w raporcie odpowiedź, dlaczego bramki rundy 4 tego nie wykryły (czy strażnik był uruchomiony i z jakim wynikiem).
ALLOWLISTA rozszerzona o .github/workflows/frontend-v2.yml (tylko te dwa wpisy).
Jeśli Operator zakończył pracę przed tym dopiskiem, brak tej poprawki jest ustaleniem do naprawy przez Obronę w tej samej rundzie. Odczyt CI na gałęzi -fc zrobi dział D3 po pushu.

## Wznowienie rundy 5 (2026-12-30 07:10 UTC)
Runda 5 przerwana 2026-12-25 limitem użycia konta (INFRA) po raporcie Operatora, przed Evaluatorem. Trwa dalej ta sama, ostatnia runda 5/5; rundy 6 nie ma.
Dział D3 potwierdza: ten dopisek jest wiążącą częścią zlecenia rundy, a zakaz .github/** z 27-dispatch-r5.md jest uchylony wyłącznie dla dwóch wpisów `paths` w .github/workflows/frontend-v2.yml.
Zrobione w 9acf601fa (raport 29-operator-r5-czesc1.md): lista komend w cjs, szybka bramka, pełny node tests/bridge_contract.cjs zielony. Zostało: zadanie 4 z kryteriami 6 i 7 oraz powtórzenie na nowej bazie pełnego node tests/bridge_contract.cjs, cargo test --test bridge_contract i node tools/bramki-przed-push.mjs.
