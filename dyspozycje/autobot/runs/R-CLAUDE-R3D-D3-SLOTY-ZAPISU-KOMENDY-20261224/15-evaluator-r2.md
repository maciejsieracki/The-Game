STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
GOAL: Powloka Tauri trzyma zapisy gry w plikach i udostepnia je komendami: lista slotow z metadanymi, zapis, odczyt, usuniecie, nowy identyfikator slotu, ostatnio grany. Reguly jak web gra/src/game/save.ts na pinie 07d2fbd72. Front ma prawdziwa usluge SaveSlotsService zamiast atrapy. Ocena: runda 2 Operatora, commit e1962c44e (galaz claude-wip/d3-sloty), baza do zakresu tematu: 8dc061b35 (rodzic dispatchu f90fa3860), dispatch 00 + dopisek 01 + 20-dispatch-r2.

ZMIANY/COMMIT: e1962c44e441d4bfed0905c1be18c0b9f0e1aad4. Commity tematu (bez merge): 734780a5f (runda 2: front, pola DTO, round-trip, bridge_contract), fc0ab6e10 (tylko spacje w 10-operator-r1.md), e1962c44e (+13 linii testu mapowania PermissionDenied). Merge b341b921a scala wip 7497dc421 (bez konfliktow w src-tauri). Zakres tematu wzgledem 8dc061b35: src-tauri/src/save_slots.rs, save_slots_tests.rs, controller/{saveSlots.ts, saveSlots.test.mjs, commands.ts, index.ts}, locales/{pl,en}/ui-save-slots.ftl, rust-port/engine/tests/bridge_contract.rs (wylacznie 6 nazw, dozwolone 20-dispatch-r2 pkt 1), runs/ tematu. Poza allowlista tematu, ale wniesione przez scalenie swiezego wip (pkt 7), nie przez commity tematu: rust-port/engine/tests/p6_d4_player_cluster.rs, suites/g04-g12.rs, suites/README.md, dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md. lib.rs, Cargo.toml, Cargo.lock, save_slots_slug_vectors.* nie zmienione w zakresie tematu (sa w bazie 8dc061b35). Nic w gra/, rust-port/engine/src/**, main.ts, ui/**, gpu3d/**.

TESTY (worktree swiezy, detached e1962c44e, usuniety po ocenie; CARGO_TARGET_DIR prywatny, usuniety):
- cargo +1.100.1 test --lib --locked (src-tauri): 77 passed, 0 failed (53 bazowych + 24 save_slots).
- cargo +1.100.1 test --lib --locked --features gpu3d save_slots: 25 passed, 0 failed (w tym battle_panels_refuses_save_commands_and_map3d_is_refused_by_the_command).
- cargo +1.100.1 clippy --locked --lib --tests -- -D warnings: exit 0.
- cargo +1.100.1 fmt --check: exit 0.
- cargo +1.88.0 check --locked (MSRV): exit 0.
- rust-port/engine: cargo +1.100.1 test --locked --test bridge_contract: 66 passed, 0 failed (w tym tauri_shell_wires_the_same_command_and_event_contract).
- Front (src-tauri/frontend-v2, npm ci exit 0): tsc --noEmit exit 0; npm run check exit 0; node --test controller/saveSlots.test.mjs: 10/10; node --test wszystkich 81 plikow *.test.mjs z src i tools: 758 testow, 757 pass, 0 fail, 1 skipped (istniejacy measurement SKIP on demand, poza tematem); harness:i18n: WYNIK PASS.
- tools/i18n/check-new-code-en.mjs --base 8dc061b35 --head e1962c44e --mode error: 0 trafien, 0 ostrzezen.
- git diff --check na plikach tematu (zakres 8dc061b35..e1962c44e): czysto.
- Wektory slugow: git show 07d2fbd72:gra/src/game/save.ts -> node src-tauri/src/save_slots_slug_vectors.gen.mjs: wynik BAJT W BAJT zgodny z save_slots_slug_vectors.json (pin 07d2fbd72, 40 wektorow). Kryterium 4 spelnione.
- Mutacja M9 (usuniete ensure_main_window z read_save): every_save_command_checks_the_calling_window CZERWONY (oczekiwane).
- Mutacja M-LOAD (rust-port/engine/src/bridge.rs:2136-2139, CivEngineAdapter::load_game nie podmienia self.game, tylko sprawdza zapis): engine_save_round_trips_through_the_slot_files ZIELONY. Test NIE wykrywa, ze LoadGame nie przywraca stanu. Patrz ustalenie 1.
- Obie mutacje cofniete przez git checkout, git status czysty.

KRYTERIA KONCA (ocena Evaluatora):
1. CZESCIOWO. Sciezka poprawna i nazwane bledy (not_found, invalid_slot, corrupt, invalid_content, forbidden_window, io) testowane na katalogu tymczasowym. Brak praw: tylko mapowanie kodu (ustalenie 2).
2. TAK. escape_attempts_touch_nothing_on_disk (save_slots_tests.rs:225): ../x, a/b, a\b, C:x, CON, pusty, .., _hidden, 300 znakow; sprawdzony brak skutku na dysku (SENTINEL, brak katalogu a).
3. TAK. list_is_sorted_skips_hidden_and_damaged_slots (save_slots_tests.rs:282): kolejnosc, _hidden, Upper, uszkodzony zapis, stary zapis bez meta, uszkodzone meta, meta nad uszkodzonym zapisem. Usuniecie zdublowanej walidacji w list_entries (save_slots.rs:474-476) jest poprawne: entry_for -> save_path/meta_path waliduje id przed odczytem.
4. TAK. Patrz wektory wyzej.
5. NIE. Test round-trip nie dowodzi przywrocenia stanu (ustalenie 1).
6. TAK. saveSlots.ts: list, delete, allocateSlotId, write, read, setLastPlayed; decodowanie i walidacja odpowiedzi; bledy jako LocalizedError wg kodu; autosaves=[] i diskSlotPrefix='fsa:' w DTO. Atrapa mockCatalog.ts zostaje.
7. CZESCIOWO. Mutacje M9 i M-LOAD przeprowadzone przez Evaluatora; M-LOAD ujawnia luke w kryterium 5.
8. TAK. Zakres lib.rs w tematu: brak zmian wzgledem bazy 8dc061b35 (modul i 6 rejestracji juz sa).

DOPISEK (kryterium 9 okna): TAK w czesci kodowej. Komendy zapisu maja ensure_main_window (save_slots.rs:555-611); guard gpu3d (panel_window::call_of) odrzuca battle-panels dla kazdej z szesciu komend; map3d i inne okna dochodza do komendy i sa odrzucane kodem forbidden_window. Test runtime Tauri nie istnieje (zastepczo: test zrodlowy + test routingu, patrz ustalenie 3).

DECYZJE OPERATORA 20-dispatch-r2 (punkty 1-7): 1 TAK (bridge_contract.rs: tylko 6 nazw, wynik 66 passed). 2 TAK. 3 NIE (ustalenie 1). 4 TAK (zastepczo, wg dispatchu). 5 TAK (filtr usuniety, lista zachowuje pominiecie Upper i _hidden przez entry_for). 6 TAK: web trzyma seed na najwyzszym poziomie zapisu (save.ts:244, 296; main.ts:37236 wg komentarza portu), port trzyma ziarno w playable.state.params.seed (rust-port/engine/src/domain/save_load.rs:209-214, playable.rs:361); derive_meta czyta oba; round-trip na prawdziwym zapisie daje seed 13732, mapSize, civId, worldType. 7 TAK: merge czysty; git merge-tree swiezego wip (origin/rust-port-wip/civ3-claude-20261220, 7820ae10c) z e1962c44e: exit 0, bez konfliktow.

USTALENIA (numerowane, plik:linia, oczekiwana poprawka):
1. [WAGA: wysoka, blokuje PASS] src-tauri/src/save_slots_tests.rs:470-526, test engine_save_round_trips_through_the_slot_files. Test zapisuje sesje (SaveGame), zapisuje na dysk, odczytuje, wykonuje LoadGame na TYM SAMYM silniku, ktory juz jest w stanie zapisanym, i porownuje ponowny SaveGame z oryginalem. Dowod: M-LOAD (bridge.rs:2136-2139 nie podmienia stanu) przechodzi. Oczekiwana poprawka: miedzy SaveGame a LoadGame zmienic stan sesji (np. drugi CreateSession z innym seedem albo komenda zmieniajaca stan, np. zakonczenie tury), asercja, ze stan przed LoadGame rozni sie od zapisu, a po LoadGame SaveGame daje dokladnie `text` (i ewentualnie stan JSON po LoadGame rowny stanowi z zapisu). Nastepnie powtorzyc M-LOAD: test ma byc CZERWONY. Dopiero wtedy kryterium 5 jest spelnione.
2. [nit, kryterium 1] src-tauri/src/save_slots_tests.rs:579-592, permission_errors_are_named_permission_denied: test sprawdza tylko mapowanie kodu, nie skutek na dysku. Srodowisko jest rootem, wiec EACCES nie da sie wywolac wprost. Oczekiwana poprawka: albo test warunkowy (na nie-rootcie: katalog saves chmod 0o500 i store_save -> permission_denied; na rootcie pominiecie z komunikatem), albo jawna adnotacja w raporcie FC, ze kryterium „brak praw na dysku” nie jest sprawdzone.
3. [nit, kryterium 9] src-tauri/src/save_slots_tests.rs:548-549, battle_panels_refuses_save_commands_and_map3d_is_refused_by_the_command jest pod #[cfg(feature = "gpu3d")]. Zwykly `cargo test --lib` tego testu nie uruchamia (potwierdzone: 77 w domyslnym buildzie, 25 z --features gpu3d). Oczekiwana poprawka: upewnic sie, ze bramka tauri-gpu3d.yml (lub odpowiednik) uruchamia ten test; w raporcie FC wpisac to jawnie.
4. [nit, proces] dyspozycje/autobot/runs/R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224/14-operator-r2.md jest nieSledzony (untracked) w worktree wt-sloty i nie wchodzi do e1962c44e; raport rundy 1 (10-operator-r1.md) jest scommitowany. Oczekiwana poprawka: dodac 14-operator-r2.md do commita rundy 3 (albo uzasadnic brak).

INFORMACJA (nie wada tematu):
- Lokalny origin/rust-port-wip/civ3-claude-20261220 (7820ae10c) nie jest przodkiem e1962c44e, czyli wip poszedl dalej niz scalone 7497dc421. Merge-tree jest czysty, ale przed READY_FOR_DEPLOY trzeba powtorzyc git fetch + merge-tree + bramki.
- Plik localizedError.ts w naglowku wspomina ui-errors.ftl; nowe klucze sa w ui-save-slots.ftl. Ladowanie dziala (frontend laduje locales/*/*.ftl przez import.meta.glob, harness:i18n PASS), wiec to tylko nieaktualny komentarz.
- Krok merge-tree/bramki po scaleniu: wykonany przez Operatora, potwierdzony przez Evaluatora na biezacym wip.

BLOKADY: Ustalenie 1 (test round-trip nie dowodzi kryterium 5). Pozostale ustalenia: nity. Bez decyzji wlasciciela.

RUNDY: 2/5 (ocena Evaluatora rundy 2). Kolejna runda Operatora: 3/5, ten sam ID i ta sama galaz.

NASTEPNY KROK: Operator, runda 3/5: poprawic test z ustalenia 1 (z powtorzeniem mutacji M-LOAD), dopisac ewentualnie ustalenia 2-4; potem Evaluator i Final Control. Bez pushu, bez scalania, bez PR, bez zmian w gra/.

DEPLOY/PUSH: NIE WYKONANO
