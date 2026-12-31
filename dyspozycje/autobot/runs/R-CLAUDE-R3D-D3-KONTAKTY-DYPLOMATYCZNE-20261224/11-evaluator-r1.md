STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224 (D3 SILNIK-DTO, pozycja 55)
GOAL: Lista dyplomacji (GetDiploList) pokazuje dokładnie państwa odkryte przez gracza wg stanu sesji, osobno dla każdego fotela człowieka (web getDiplomaticContacts, main.ts:22523, pin 07d2fbd72). W nowej grze po odkryciu sąsiada sąsiad jest na liście.

ZMIANY/COMMIT: oceniany 0a2eb9cff (gałąź claude-wip/d3-kontakty), 5 commitów własnych ponad b400d2e06. Zmiany względem 181a32b9d (24 pliki poza runs/, w tym tools/i18n):
- kod silnika i mostu: rust-port/engine/src/domain/diplo_list_view.rs, rust-port/engine/src/bridge.rs
- view-model: rust-port/view-model/src/diplo_list.rs
- testy: rust-port/engine/tests/diplo_list_view.rs, diplo_list_web_vectors.rs, diplo_list_kontakty_nowa_gra.rs (nowy), rust-port/view-model/tests/diplo_list_dto.rs, rust-port/engine/tests/suites/{README.md,g01..g12.rs} (generator)
- front: src-tauri/frontend-v2/src/controller/diploList.ts, diploList.test.mjs, src/diploList.fixture.mjs
- POZA ALLOWLISTĄ: tools/i18n/kod-en-dopuszczenia.tsv (+3 linie, patrz ustalenie 2)
- gra/, WERSJE.md, playbook.json, ui/, locales: nietknięte. Brak push, merge, PR.
Ocena zakresu diffu: wszystkie zmiany kodu i testów mieszczą się w allowliście, poza wpisami w TSV. Odstępstwo w bridge.rs: zmieniono też dwa testy w city_panel_bridge_tests (bridge.rs ok. 3557-3615), a allowlista mówi „tylko przekazanie błędu”. Zmiany wynikają z nowego kształtu sejwu, więc to uwaga, nie wada.

ZWERYFIKOWANE NIEZALEŻNIE (świeży worktree eval-Y-DYPLOMATYCZNE-20261224-r1 na 0a2eb9cff):
- Kryterium 1: test diplo_list_kontakty_nowa_gra::contact_appears_after_the_unit_sees_the_neighbour_and_survives_losing_sight przechodzi (suite_g01). Kontakty idą z widzenia (refresh_discovered przez move_unit/advance_turn), nie są wpisywane ręcznie w tym teście. Pokrywa: przed odkryciem brak, po odkryciu jest, po utracie widoczności nadal jest, po save/load lista bez zmian.
- Kryterium 2: each_human_seat_lists_only_its_own_discovered_contacts przechodzi.
- Kryterium 3: diplo_list_web_vectors zielone; asercje w partner_lists_match_the_web_on_every_vector bez zmian, zmieniono tylko wejście (merge_discovered zamiast płaskiej tablicy). Porównanie diffu potwierdza.
- Kryterium 4: zły kształt → test malformed_contacts_entry_is_a_named_error_not_an_empty_list (Err zawiera klucz); most zwraca BridgeError::internal „get_diplo_list: …”. Mutacja M1 (stały fotel read_discovered(…, 1) w contacts_of) wykonana przeze mnie: czerwony dokładnie jeden test, each_human_seat_lists_only_its_own_discovered_contacts (seat 2). Plik przywrócony, worktree czysty. M2 i M3 NIE powtórzone (wyniki z 10-operator-r1.md niezweryfikowane).
- Kryterium 5: GAP_BARBARZYNCY i GAP_ELIMINACJA zostają; forget_discovered_owner przy eliminacji (eliminacja.rs:97), refresh pomija wyeliminowanych.
- Luka kontaktyDyplomatyczne: usunięta z KNOWN_DIPLO_LIST_GAPS, z front controller/diploList.ts, z testu frontu i z fixture. grep po src-tauri i rust-port nie znajduje nic poza komentarzami i asercją „brak luki”. Locales nie mają klucza luki.
- Web (pin 07d2fbd72), punkt 3 dispatchu: buildPlayerDiploRelations (main.ts:8321) i getDiplomaticContacts (main.ts:22523-22524) czytają zbiór ODKRYTY (diplomaticallyDiscoveredOwnersSet), nie formalny (diplomaticContactEstablishedSet). Port: diplo_list_view.rs contacts_of → read_discovered, read_established nie wpływa na listę. Zgodne z webem.
- Wyjątek przy wczytaniu: web (main.ts:46858-46862) i port (player_war_session.rs:250 migrate_contacts_on_load) przepisują formalne kontakty do odkrytych, gdy brak klucza sejwu. Konsekwencja: po wczytaniu starego sejwu formalny kontakt może pojawić się na liście. To zgodne z webem.

TESTY (dokładne wyniki, wszystkie kody wyjścia 0):
- engine cargo test --lib: 270 passed, 0 failed.
- engine suite_guard: 7 passed. bridge_contract: 66 passed.
- engine suite_g01: 535 passed (w tym 4 testy diplo_list_kontakty_nowa_gra). suite_g02: 508 passed. suite_g11: 589 passed. suite_g12: 458 passed, 1 ignored.
- generate.py --check: zgodne z generatorem. test_generate.py: 7 OK.
- view-model cargo test: wszystkie passed.
- clippy 1.100.1 --all-targets -D warnings: engine zielony, view-model zielony (0 ostrzeżeń).
- cargo +1.100.1 fmt --check: engine i view-model zielone.
- cargo +1.88.0 check --locked (bez --all-targets): engine i view-model zielone. Operator zgłasza E0716 w tests/p6_forced_war_g2.rs:151 dopiero z --all-targets, to poza tym tematem; nie weryfikowałem.
- Front: npm ci OK; npm run typecheck (tsc --noEmit) OK; npm run check OK; diploList.test.mjs 23/23; wszystkie 79 plików *.test.mjs z src i tools: 0 błędnych plików.
- KOD-EN: node tools/i18n/check-new-code-en.mjs --base b400d2e06 --head 0a2eb9cff --mode error: exit 0, hits=[] (dwie linie fixture dopuszczone z TSV).
- git diff --check b400d2e06 0a2eb9cff: czysto.
- NIE URUCHOMIONO: node tools/bramki-przed-push.mjs w całości (operator: zielone poza bramką i18n-kod-en na liniach D6, która przy zakresie od b400d2e06 daje 0 trafień), engine testy pełne poza g01/g02/g11/g12, lib i guard. Natywne Tauri nie uruchamiano (zgodnie z dispatchem).

USTALENIA DO NAPRAWY PRZED FC (plik:linia, poprawka):
1. [WAŻNE, w zakresie tematu] Fixture nie jest odpowiedzią silnika, za którą się podaje. src-tauri/frontend-v2/src/diploList.fixture.mjs:6-7 (kroki 2–3; entries ownerIds [2,3,4,9,16,23]) ma nagłówek „Do not edit by hand” (linie 1-4), a commit zmienił go ręcznie (usunięto tylko nazwę luki). Generator dyspozycji D2 dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-LISTA-DYPLOMACJI-MONTAZ-20261224/gen-lista-dyplomacji.rs:25 (funkcja contacts) wpisuje płaską tablicę json!(ids) pod diplomaticallyDiscoveredOwners. Po zmianie read_web_rows (player_war_session.rs:90-120) traktuje płaską tablicę jako numerację webową, a rust_owner_id (turn_war_inputs.rs:165-167) dodaje 1. Wejście [2,3,4,9,16,23] daje więc właścicieli [3,4,5,10,17,24], a nie [2,3,4,9,16,23] z fixture. Poprawka: generator zapisuje kontakty kształtem webowym (np. [[0,[1,2,3,8,15,22]]] dla portowych 2,3,4,9,16,23) albo przez merge_discovered; fixture wygenerować ponownie, bez ręcznej edycji. Generator leży w runs/ innego ID, ale dispatch wymienia „jego generator” w allowliście, więc należy go zmienić i wpisać w raporcie.
2. [WAŻNE, allowlista] tools/i18n/kod-en-dopuszczenia.tsv (+3 linie: fixture JSON, linie 5-7) nie jest w allowliście dispatchu. Bramka i18n-kod-en przechodzi tylko dzięki tym wpisom, bo linie 6-7 fixture zawierają polskie znaki (nazwy miast w danych). Poprawka: po naprawie punktu 1 ponownie sprawdzić bramkę. Jeśli wpis zostaje, dopisać go do allowlisty w raporcie z uzasadnieniem albo zastąpić znacznikiem i18n-allow w linii danych, zgodnie z regułą KOD-EN z dispatchu.
3. [WAŻNE, wymóg dispatchu punkt 5] Tabela „miejsca weba → port” w 10-operator-r1.md jest niepełna. Brak wierszy dla zapisów kontaktu w pin 07d2fbd72: main.ts:27698 (wojna żelazna: diplomaticallyDiscoveredOwnersSet().add(attackerId)), main.ts:27829-27830 (wojna brązu: obie strony odkryte), main.ts:41964-41965 (wojna epoki z graczem odkrywa stronę AI), main.ts:42039 (forced epoch war: add(ownerId) i diplomaticContactEstablishedSet(targetId)), main.ts:45872 (preset startowy: add(preset.aiOwnerId)), main.ts:46849-46861 (wczytanie: przepisanie kontaktów, port: migrate_contacts_on_load playable.rs:3579). Poprawka: uzupełnić wiersze i dla każdego podać stan portu. Grep w engine/src znajduje tylko refresh_discovered (player_war_session.rs:300), forget_discovered_owner (eliminacja.rs:97) i migrate_contacts_on_load. Miejsca wojenne to kod D6, więc brakujące wpisy zgłosić jako kandydatów D6 z linią.
4. [NOTA, nit] bridge.rs: odnotować w raporcie, że zmieniono dwa testy city_panel_bridge_tests (ok. 3557-3615) i komentarz „eleven gaps”, poza „tylko przekazanie błędu”. Zmiany są konieczne.

OBSERWACJE (nie blokują, kod D6 lub poza commitem; do przekazania D6):
- A. Odświeżenie odkryć (player_war_session.rs:300-325, refresh_discovered) aktualizuje KAŻDEGO fotela człowieka z jego własnym widzeniem. Web updateDiplomaticDiscovery (main.ts:22528-22533) aktualizuje tylko ME(). To świadome odchylenie od webu dla trybu wielu foteli. Należy je jawnie opisać w raporcie jako odchylenie od pinu.
- B. migrate_contacts_on_load (player_war_session.rs:250-261) przepisuje formalne kontakty tylko przy BRAKU klucza. Web (main.ts:46858-46862) robi to także przy pustej tablicy `[]`. Brzeg, pre-existing.
- C. Łańcuch wojenny D6 (diplomacy_player_war.rs i inne) nie jest objęty tym tematem.

RUNDY: 1/5 (ocena zakończona, bez poprawek kodu przez Evaluatora; worktree tymczasowy usunięty)
NASTĘPNY KROK: Obrona r1 naprawia ustalenia 1-4 na gałęzi claude-wip/d3-kontakty (regeneracja fixture z poprawionego generatora, uzupełniona tabela, decyzja o wpisie TSV), potem Final Control. Bez zmian w gra/, bez pusha.
DEPLOY/PUSH: NIE WYKONANO
