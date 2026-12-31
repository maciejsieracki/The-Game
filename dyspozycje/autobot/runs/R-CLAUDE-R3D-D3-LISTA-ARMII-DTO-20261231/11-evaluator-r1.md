STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-LISTA-ARMII-DTO-20261231 (D3-69)
GOAL: Most udostępnia zapytanie o listę armii gracza (stos, ruch, HP, garnizon, czuwanie, auto-eksploracja) liczoną przez silnik, zgodnie z webem (pin 07d2fbd72: main.ts ok. 8218, ui/armyListHud.ts ok. 24). Tylko dane i komenda; bez UI i rysowania (D2).

ZMIANY/COMMIT: oceniany commit 26a539d0d0188e36b9c5bc4cad89f4c7b7e93ad0 (gałąź claude-wip/d3-lista-armii). Implementacja: 1fda3547715 (w 26a539d tylko raport operatora 10-operator-r1.md). Baza a8df7c34d4.
- Diff względem bazy: 16 plików, +1017 / -4. Wszystkie w allowliście dispatchu: rust-port/engine/src/bridge.rs, rust-port/engine/src/domain/army_list_view.rs (nowy), rust-port/engine/src/domain/mod.rs, rust-port/engine/tests/army_list_view.rs (nowy), rust-port/engine/tests/bridge_contract.rs, rust-port/engine/tests/suites/g11.rs, rust-port/view-model/src/army_list.rs (nowy), rust-port/view-model/src/lib.rs, rust-port/view-model/tests/army_list_dto.rs (nowy), src-tauri/frontend-v2/src/controller/{armyList.ts, armyList.test.mjs (nowe), bridgeTypes.ts, bridgeTypes.typetest.ts, commands.ts}, runs/.../00-dispatch.md i 10-operator-r1.md.
- Brak zmian w gra/, WERSJE.md, playbook.json, render_frame.rs, render_payload.rs, src-tauri/src/ (rejestracja Tauri niepotrzebna: EXPECTED_TAURI_HANDLERS dotyczy komendy engine_command, nie wariantów EngineCommand).
- git diff --check a8df7c34d4..26a539d0: czysto.
- Zgodność z webem (pin 07d2fbd72) sprawdzona na źródle: filtr isMe (main.ts:8219), grupowanie stackRenderKey (8226-8232), group[0] jako lead, ruchLeft = min z planningUnitRuchLeft (armyMerge.ts:918-921, port nie ma fortifyRuchSnapshot, luka opisana), ruchMax = max z ruch, hp/inGarnizon/sentry/autoExplore/isGeneral obecne w webie i brakujące w porcie (nazwane w KNOWN_ARMY_LIST_GAPS). Tabela K1 w operatorze zgodna z kodem.

K1 (tabela pól): zgodna z kodem i źródłem webowym. Porównanie wykonane: pola JEST (id, unitCount, hexX/hexY, ruchLeft, ruchMax, unitTypeIds) odpowiadają implementacji w army_list_view.rs; pola BRAK są w KNOWN_ARMY_LIST_GAPS (9 luk) i nie są wypełniane zerami (test bridge_contract potwierdza brak pola hp w JSON).

K2 (zapytanie przez most, test kontraktu): ZIELONE. cargo +1.88.0 test --locked --test bridge_contract: 67 passed, 0 failed (w tym get_army_list_wire_shape_and_read_only_answer, przeszedł).

K3 (testy z kroku 3 zielone, mutacja czerwona):
- cargo +1.88.0 test --locked --test suite_g11 army_list_view:: (świeży worktree, 26a539d): 5 passed, 0 failed.
- Mutacja: w rust-port/engine/src/domain/army_list_view.rs filtr właściciela zamieniony na filter(|_u| true): test only_the_viewer_units_are_listed_and_foreign_units_never_appear CZERWONY (left [12, 13, 10], right [10, 13]); 4 passed, 1 failed. Plik przywrócony (git checkout), git status czysty.
- cargo +1.88.0 test --locked --test army_list_dto (view-model): 6 passed, 0 failed.
- Front: node --test src/controller/armyList.test.mjs: 10 pass, 0 fail.

K4 (bramki):
- cargo +1.88.0 check --locked (rust-port/engine): OK.
- cargo +1.100.1 fmt --check (engine i view-model): OK.
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings (engine): OK; (view-model): OK.
- cargo +1.88.0 test --locked --test bridge_contract: 67 passed.
- npx tsc --noEmit (frontend-v2): OK (bez wyjścia). tsc -p tools/dom-harness/tsconfig.json: OK.
- git diff --check: OK.
- node tools/bramki-przed-push.mjs --base a8df7c34d4 (kod 0): NIE powtórzone przez ewaluatora (zgłoszone przez operatora jako zielone; wynik nie zweryfikowany niezależnie).

TESTY: wyniki jak wyżej. Ewaluator uruchomił: g11 army_list_view (5/5), bridge_contract (67/67), view-model army_list_dto (6/6), node armyList.test.mjs (10/10), tsc (czysto), fmt engine+view-model (czysto), clippy --all-targets -D warnings engine+view-model (czysto), cargo check 1.88 engine (czysto), mutacja owner-filter (czerwona, przywrócona). cargo --lib filtrem army_list: 0 testów (brak testów lib o tej nazwie; pełny --lib 277 zgłoszony przez operatora, nie powtórzony).

BLOKADY:
- Nie powtórzono: pełny zestaw testów silnika (tests/ poza g11 i bridge_contract), pełny node frontend-v2, bridge-contract-cjs (pełny), gpu3d/renderer/client/src-tauri clippy i testy, node tools/bramki-przed-push.mjs. Operator zgłosił je jako niewykonane lokalnie (długie) lub zielone; przed integracją wymagany pełny przebieg bramek (--pelne albo CI).
- Nie zweryfikowano, że rust-port/engine/tests/suites/g11.rs powstał przez tests/suites/generate.py (zmiana to 2 linie #[path]/mod; wygląda na wynik generatora).
- Konwencja atrybucji: dispatch wymagał stopki "Co-Authored-By: Claude <noreply@anthropic.com>" bez nazwy modelu; instrukcja sesji wymaga nazwy modelu. Decyzja orkiestratora (niebloker dla kodu).

NASTĘPNY KROK: Operator (ten sam ID) poprawia ustalenia 1-2 poniżej (nie wpływają na zachowanie), następnie ponowna ocena Evaluatorem i Final Control. Po poprawkach: pełne bramki z dispatchu przed integracją.

Ustalenia do naprawy (defenseNeeded=true):
1. rust-port/engine/src/bridge.rs:4014-4019 (blok dokumentacji testu diplo_list_follows_the_active_seat, w tym "/// The list is built for the ACTIVE seat ... So the war partners of owner 3 differ per seat...") został wstawiony tuż nad nowy test get_army_list_wire_shape_and_read_only_answer (4020-4023), przez co dokumentacja diplo wisi nad testem armii, a test diplo_list_follows_the_active_seat (4084) nie ma swojej dokumentacji. Poprawka: przenieść blok 4020-4021 (opis GetArmyList, fn get_army_list_wire_shape_and_read_only_answer z adnotacją #[test] i ciałem) tak, aby stał PRZED blokiem dokumentacji diplo (przed 4015), a blok diplo 4015-4019 wrócił bezpośrednio nad #[test] fn diplo_list_follows_the_active_seat. Zmiana czysto dokumentacyjna/układowa; sprawdzić cargo test --test bridge_contract oraz fmt.
2. src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts: stała _TwentySixKinds (linia ok. 120) asertuje teraz długość 27; nazwa jest myląca. Poprawka: zmienić nazwę na _TwentySevenKinds (typ i wartość liczby 27 bez zmian). tsc musi pozostać zielony.
3. (nit, bez wymogu przed FC) src-tauri/frontend-v2/src/controller/armyList.ts: lista KNOWN_ARMY_LIST_GAPS jest kopią listy z rust-port/view-model/src/army_list.rs i żaden test nie porównuje obu. Operator to zadeklarował w komentarzu. Rozważyć test/fixture łączący obie listy w kolejnym temacie; w tym temacie tylko odnotować.

DEPLOY/PUSH: NIE WYKONANO (brak push, merge, PR; worktree tematu zachowany). Worktree ewaluatora usunięty (git worktree prune), katalog target ewaluatora usunięty. Brak zmian w kodzie tematu przez ewaluatora.
