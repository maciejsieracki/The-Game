STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-KONTAKTY-DYPLOMATYCZNE-20261224
GOAL: Ocena commita 15f4cd241 (runda 3/5, gałąź claude-wip/d3-kontakty) względem kryteriów końca 1-5 dispatchu (e53852abf), dopisków 1-2 i zarzutów FC r2 (3 i 5). Pomiary własne w świeżym worktree detached 15f4cd241, usuniętym po ocenie (wraz z .target). Nic nie poprawiono i nie commitowano.

ZMIANY/COMMIT: Zakres rundy 3 względem 2312e6441: 6 plików. diplo_list_view.rs (komunikat błędu "out of range", logika bez zmian), diplo_list_view.rs i diplo_list_web_vectors.rs (expect("diplo list")), opakuj-fixture-kontakty.py (komentarz), manifest-fixture-kontakty.txt (nowy), 18-operator-r3.md. Zakres tematu względem bazy dispatchu b400d2e06 (23 pliki poza runs/, cały diff przeczytany): diplo_list_view.rs, bridge.rs, diplo_list_kontakty_nowa_gra.rs (nowy), diplo_list_view.rs/web_vectors.rs, suites/g01-g12 i README (generator), view-model diplo_list.rs i tests/diplo_list_dto.rs, front diploList.ts, diploList.test.mjs, diploList.fixture.mjs. Wszystko w allowliście albo objęte dopiskiem 2 (bridge.rs city_panel_bridge_tests; generator gen-lista-dyplomacji.rs w runs D2, zmiana 4+/1-). Wejścia nie ruszają gra/ (0 plików), WERSJE.md, playbook.json. git diff --check czysto. Przeniesienia modułów w suitach zgodne z generatorem: p4_1i5b_siege_actions g01 do g02, p6_zapis_migracje_generals_vectors g11 do g12; generate.py --check nie zapisał żadnego pliku. Raport nie zapisany jako plik .md (zakaz systemowy), treść tutaj.

TESTY (pomiary Evaluatora r3, commit 15f4cd241):
- cargo test --locked --test suite_g01 diplo_list: 27 passed, rc 0.
- cargo test --locked --test suite_g01 kontakty_nowa_gra: 4 passed, rc 0.
- cargo test --locked --lib: 270 passed, rc 0.
- cargo test --locked --test bridge_contract --test suite_guard: 66 i 7 passed, rc 0.
- cargo test --locked w rust-port/view-model: wszystkie passed, rc 0.
- suite_g11 p6_wojna_gracza: 68 passed, rc 0. suite_g12 p6_zapis_migracje_generals: 1 passed. suite_g02 p4_1i5b_siege_actions: 5 passed.
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings (engine): rc 0.
- cargo +1.88.0 check --locked (engine, bez --all-targets): rc 0.
- rustfmt +1.100.1 --edition 2021 --check (19 plików Rust poza runs): rc 0.
- npm ci w src-tauri/frontend-v2 rc 0; node --test diploList.test.mjs 23/23; main.diploList.test.mjs 15/15; npm run typecheck rc 0; npm run check rc 0.
- node tools/i18n/check-new-code-en.mjs --base b400d2e06 --head HEAD --mode error: 0 blokujących, 4 ostrzeżeń (nieblokujące), rc 0.
- Mutacja K1.4 (powrót do odczytu płaskiego), zmierzona po raz pierwszy: 15 failed, 12 passed. Czerwone m.in. each_human_seat_lists_only_its_own_discovered_contacts, malformed_contacts_entry_is_a_named_error_not_an_empty_list, contact_appears_after_the_unit_sees_the_neighbour_and_survives_losing_sight, partner_lists_match_the_web_on_every_vector, 11 testów diplo_list_view, diplo_list_follows_the_active_seat. Pliki przywrócone (git checkout), worktree usunięty.
- Mutacje M1 (read_established), M2 (stały fotel), M3 (unwrap_or_default) zmierzone przez FC r2 na e53852abf, wszystkie czerwone. Diff 2312e6441..15f4cd241 zmienia wyłącznie komunikat i komentarze, więc wyniki dalej obowiązują. Nie powtarzano.
- Zarzut 5 (odtwarzalność): zgodne skróty SHA-256 generatora (0b1da8e586...), opakuj-fixture-kontakty.py (e237c31a75...), fixture (591006b1e1...) i Cargo.lock (25f902951..., kopia rundy 2 w scratchpad/gen-kontakty-r2). Ponownie nie wygenerowano steps.json (017abc21...) przez cargo; opieram się na pomiarze operatora r3 i na zgodności skrótów.
- Podczas clippy system zgłosił zabicie procesu z powodu pamięci. Polecenie zakończyło się rc 0, nie ponawiano.

OCENA KRYTERIÓW KOŃCA:
1. SPEŁNIONE. Test contact_appears_after_the_unit_sees_the_neighbour_and_survives_losing_sight idzie wyłącznie przez publiczne komendy (PlayableGame::new, found_first_city, select_unit, move_unit, advance_turn, save_json/load_json). Odkrycie przez widzenie: refresh_discovered jest wołany z move_unit (playable.rs:2351), advance_turn (playable.rs:2978) i first_city (first_city.rs:152). Asercje: przed odkryciem brak sąsiada, po wejściu w zasięg obecny, po powrocie do stolicy poza zasięgiem i nadal na liście przez 3 tury, po save/load lista bez zmian. Asercje `let _ =` z poprzedniej rundy zamienione na expect.
2. SPEŁNIONE. each_human_seat_lists_only_its_own_discovered_contacts: dwa fotele, stan przygotowany przez merge_discovered (dopuszczone przez dispatch).
3. SPEŁNIONE. diplo_list_web_vectors.rs i diplo_list_view.rs: zmienione wyłącznie wejścia (zapis przez merge_discovered zamiast JSON) i literały expect. Asercje bez zmian. Zmiana liczby luk 12 na 11 jest zamierzona (kryterium 5) i wymieniona w raporcie.
4. SPEŁNIONE. Zły kształt daje Err z kluczem (read_web_rows/read_fotel, player_war_session.rs), diplo_list_dto zwraca Result, most mapuje na BridgeError::internal("get_diplo_list: ..."). Mutacje czerwone (patrz wyżej).
5. SPEŁNIONE jako jawna luka. KNOWN_DIPLO_LIST_GAPS ma 11 pozycji, w tym GAP_BARBARZYNCY i GAP_ELIMINACJA. kontaktyDyplomatyczne usunięte z KNOWN, dekodera frontu, fixture i testów pozytywnych. Brak wpisu w locales i w diploListHud.ts (grep pusty poza testami negatywnymi).

WERYFIKACJA ODNIESIEŃ WEBOWYCH: zacytowane linie na pinie 07d2fbd72 zgodne: getDiplomaticContacts main.ts:22523-22524, updateDiplomaticDiscovery 22528-22533, wczytanie 46843-46852 (brak filtra barbarzyńców i wyeliminowanych, gałąź pustej tablicy), buildPlayerDiploRelations 8321 i contactEstablished 8354.

ZARZUTY FC r2:
- 3 (polskie literały) NAPRAWIONE: 13 expect("diplo list"), komunikat "id {id} out of range" w diplo_list_view.rs:103. Brak blokujących trafień KOD-EN.
- 5 (manifest odtwarzania) NAPRAWIONE: manifest-fixture-kontakty.txt z łańcuchem generator, Cargo.toml, SHA-256 locka, poleceniami i skrótami.
- 1, 2, 4, 6 oddalone w FC r2 (zgodnie z ich werdyktami); w r3 nie zmieniano.

DOPISKI: Dopisek 1: KOD-EN 0 blokujących; MSRV sprawdzony bez --all-targets. Dopisek 2: zakres rozszerzony zgodnie z dopiskiem; stopki zostają do decyzji D3 przy publikacji.

BLOKADY: brak blokad technicznych. Nie uruchomiono: pełnego tools/bramki-przed-push.mjs, pełnego suite_g01 (535; zmierzone przez FC r2, r3 zmienia wyłącznie komunikaty w testach diplo, które przeszły), dom-harness, merge-tree z wip, git fetch. Brak pushu, PR i natywnego Tauri. Worktree tematu nieruszany.

NOTATKI NIEBLOKUJĄCE: patrz pole findings (pozycje 1-4). Poza tematem (już przekazane przez FC r2 do D6): refresh_discovered (player_war_session.rs:305-310) odświeża wszystkich ludzkich fotela, web tylko ME() (main.ts:22528-22533).

RUNDY: 3/5. Ostatni werdykt: FC r2 FAIL (zarzuty 3 i 5 do naprawy). Decyzja wymagana: brak.
NASTĘPNY KROK: Final Control r3 z tym samym ID (bez integracji, bez pusha, bez zmian w gra/).
DEPLOY/PUSH: NIE WYKONANO
