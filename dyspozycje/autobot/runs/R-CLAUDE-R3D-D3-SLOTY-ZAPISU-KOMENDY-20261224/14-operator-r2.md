STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
GOAL: Powłoka Tauri trzyma zapisy gry w plikach i udostępnia je komendami: lista slotów z metadanymi, zapis, odczyt, usunięcie, nowy identyfikator slotu, ostatnio grany. Reguły jak web gra/src/game/save.ts na pinie 07d2fbd72. Front ma prawdziwą usługę SaveSlotsService zamiast atrapy. Runda 2: punkty 1-7 z 20-dispatch-r2.md (allowlista bridge_contract, usługa frontu, test round-trip, test odmowy okna, filtr listy, seed z zapisu portu, bramki po scaleniu wip).

ZMIANY/COMMIT:
Gałąź claude-wip/d3-sloty, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-sloty. HEAD = e1962c44e441d4bfed0905c1be18c0b9f0e1aad4. Nie wypchnięto, nie utworzono PR, nie scalono z main. Scalono lokalnie świeży wip (punkt 7 dispatchu).
Commity rundy 2 (od 8dc061b35, runda 1):
- 734780a5f: punkty 1-7 (pliki niżej).
- b341b921a: scalenie origin/rust-port-wip/civ3-claude-20261220 (7497dc421, 16 commitów wip); konflikty: brak (git merge-tree czysty).
- fc0ab6e10: usunięcie końcowych spacji w runs/.../10-operator-r1.md (jedyna czerwona bramka po scaleniu: git diff --check).
- e1962c44e: test mapowania braku praw na permission_denied (kryterium 1).
Pliki rundy 2: rust-port/engine/tests/bridge_contract.rs (+6 nazw, wyłącznie lista generate_handler!); src-tauri/src/save_slots.rs; src-tauri/src/save_slots_tests.rs; src-tauri/frontend-v2/src/controller/saveSlots.ts; src-tauri/frontend-v2/src/controller/saveSlots.test.mjs (nowy); src-tauri/frontend-v2/src/controller/commands.ts; src-tauri/frontend-v2/src/controller/index.ts; locales/pl/ui-save-slots.ftl (nowy); locales/en/ui-save-slots.ftl (nowy).
Pliki rundy 1, bez zmian w rundzie 2: src-tauri/src/save_slots_slug_vectors.json, save_slots_slug_vectors.gen.mjs, src-tauri/src/lib.rs (mod + blok 6 rejestracji; w rundzie 2 lib.rs nietknięty), src-tauri/Cargo.toml i Cargo.lock (icu_normalizer 2.3; już w Cargo.lock przez idna; licencje Apache-2.0 OR MIT, icu_normalizer Unicode-3.0).
Nietknięte: gra/, rust-port/engine/src/**, main.ts, ui/**, gpu3d/**, render_payload*, WERSJE.md, playbook.json, controller/mockCatalog.ts (atrapa zostaje do podglądu i testów).
Untracked: ten raport (runs/.../14-operator-r2.md), nie w commicie, jak w rundzie 1. Katalog cargo przeniesiony poza worktree i usunięty po bramkach. node_modules frontu w worktree (ignorowane przez git).

PUNKTY ROZSTRZYGNIĘĆ 20-dispatch-r2.md:
1. Allowlista bridge_contract.rs: zrobione. Dopisano sześć nazw save_slots::* na końcu listy oczekiwanej w tauri_shell_wires_the_same_command_and_event_contract (asercja handlers, wiersz ~1721). Lista shell_commands (wiersz ~1649) nietknięta, bo dotyczy komend z lib.rs. Test: 66 passed.
2. Front: zrobione. controller/saveSlots.ts: createTauriSaveSlotsService(transport) zwraca SaveSlotsStorage (list, delete, allocateSlotId, write, read, setLastPlayed). Odpowiedzi walidowane (kształt, typy, liczby >= 0), pola DTO kopiowane wyłącznie z listy. Błąd komendy (serializowany SaveSlotError {code,message}) → LocalizedError: tekst gracza wg kodu (invalid_slot, not_found, corrupt, invalid_content, forbidden_window, permission_denied, io; inne → unknown). Tekst zapisu przechodzi bez zmiany bajtów (test z polskimi znakami i CRLF). SaveSlotsDto w całości: autosaves = [] i diskSlotPrefix = "fsa:". Pin: game/fsa-autosave.ts:432 (listFsaAutosaveFiles zwraca [] bez liveDirHandle), game/save.ts:163 (FSA_SLOT_PREFIX), saveLoadDialog.ts:237-239 (web sumuje autosaves z listy FSA).
3. Kryterium 5: zrobione. Test engine_save_round_trips_through_the_slot_files: prawdziwa sesja (create_session, seed 13732) → SaveGame → store_save → load_save (bajt w bajt) → LoadGame z odczytanym tekstem → ponowny SaveGame daje identyczny tekst. Test sprawdza też meta z zapisu portu (seed, mapSize, civId, worldType).
4. Kryterium 9: zrobione w wariancie zastępczym, bo runtime Tauri jest niedostępny (Cargo.toml: tauri features = []; brak featury test, nie ma mock runtime). Trzy elementy: (a) every_save_command_checks_the_calling_window: źródłowo sześć komend `#[tauri::command]` każda wywołuje ensure_main_window(window.label())?; (b) battle_panels_refuses_save_commands_and_map3d_is_refused_by_the_command (cfg feature gpu3d, PASS): panel_window::call_of("battle-panels", komenda) == Refused dla wszystkich sześciu, call_of("main"/"map3d") == App, a ensure_main_window("map3d") == forbidden_window; (c) mutacja (usunięcie wywołania w read_save) czerwieni test (a).
5. Filtr listy: wybrano usunięcie zdublowanej walidacji w list_entries. Każda ścieżka dyskowa idzie przez entry_for, która waliduje id przez save_path/meta_path przed odczytem, więc nazwy spoza charsetu są pomijane z logiem, bez dostępu do dysku. Mutacja usunięcia tego filtra daje ten sam wynik (testy zielone), co wynika z tego, że walidacja zostaje w entry_for.
6. Seed i parametry: zapis portu nie niesie seed na najwyższym poziomie. Ziarno jest w playable.state.params.seed: rust-port/engine/src/domain/save_load.rs:209-214 (SavedPlayableSession, komentarz: seed w state.params) oraz rust-port/engine/src/domain/playable.rs:361-377 (StartGameParams: civ_id, map_size, world_type, typSwiata, seed u32). derive_meta czyta seed z top-level (web) albo z playable.state.params.seed; mapSize, civId, worldType/typSwiata z meta.newGameParams, potem z params sesji, potem z kluczy load* (kolejność jak web extractSaveContextFields, save.ts:230). start_plan nie jest źródłem seed (nie został użyty). Luka: zapis bez klucza playable (port go nie produkuje w sesji) → seed 0, mapSize i civId "—", worldType "" (fallbacki weba).
7. Bramki po scaleniu: wykonane, patrz TESTY. Pierwsza bramka: czerwona tylko na git diff --check (końcowe spacje w 10-operator-r1.md) → fc0ab6e10; druga bramka: zielona.

KRYTERIA KOŃCA (rozdzielone):
1. TAK dla ścieżki poprawnej i nazwanych błędów (testy rundy 1: not_found, corrupt, invalid_slot, io, invalid_content, forbidden_window). Dodany test mapowania PermissionDenied → permission_denied oraz Other → io (e1962c44e). Brak praw na dysku NIE SPRAWDZONO na dysku: środowisko testowe działa jako root, który omija bity uprawnień; to luka.
2. TAK (escape_attempts_touch_nothing_on_disk, bez zmian): "../x" (outside), "a/b", "a\\b", "C:x", "CON", "", "..", "_hidden", 300 znaków (repeat 300), 65 i 64 znaki na granicy. Każdy przypadek sprawdzony jako brak skutku na dysku (plik SENTINEL nietknięty, brak pliku), nie tylko kod błędu.
3. TAK: list_is_sorted_skips_hidden_and_damaged_slots (kolejność, pomijanie _hidden i Upper, uszkodzony zapis d.save, stary zapis bez meta old.save, uszkodzone meta e.meta.json, poprawne meta nad uszkodzonym zapisem f.save); list_of_missing_directory_is_empty. Filtr: patrz punkt 5.
4. TAK: slug_matches_the_web_vectors_from_the_pinned_source (40 wektorów z weba, pin 07d2fbd72). Generator save_slots_slug_vectors.gen.mjs bez zmian w rundzie 2.
5. TAK: engine_save_round_trips_through_the_slot_files (patrz punkt 3).
6. TAK: saveSlots.test.mjs, 10 testów: list (dekodowanie, odrzucenie złych kształtów), delete (błąd not_found jako LocalizedError), wszystkie kody błędów i nieznane kody (w tym "constructor"), allocate, write/read (bajty bez zmian), błędy kształtu, setLastPlayed, zgodność kluczy błędów z katalogami pl/en, zgodność nazw komend z lib.rs. Atrapa mockCatalog.ts zostaje.
7. TAK. Mutacje (każda przywrócona i sprawdzona cmp):
   - M9 usunięcie ensure_main_window z read_save: czerwony every_save_command_checks_the_calling_window.
   - M-seed usunięcie odczytu seed z playable.state.params: czerwone derive_meta_reads_the_port_session_parameters_and_seed i engine_save_round_trips_through_the_slot_files.
   - M1 wyłączenie walidacji slotu (if true): czerwone escape_attempts_touch_nothing_on_disk, slot_charset_and_reserved_names, list_is_sorted_skips_hidden_and_damaged_slots.
   - M3 (usunięcie filtra listy): zielone, mutacja równoważna (patrz punkt 5 rozstrzygnięć).
   - Mutacje rundy 1 (M4 sprzątanie pliku tymczasowego, M5 ensure_main_window zawsze Ok) nie były powtarzane; te funkcje nie zmieniły się.
8. TAK: lib.rs w rundzie 1 = 1 moduł + 1 komentarz + 6 rejestracji; w rundzie 2 lib.rs nie zmieniony (git diff 8dc061b35..e1962c44e bez lib.rs).
9. CZĘŚCIOWO, zgodnie z zastępczym wariantem punktu 4: patrz punkt 4 rozstrzygnięć. Test wywołania komendy z innego okna przez Tauri NIE istnieje (brak runtime testowego).

TESTY (dokładne wyniki na e1962c44e):
- cargo test --lib --locked (src-tauri): 77 passed, 0 failed (53 bazowych + 24 save_slots).
- cargo test --locked --test bridge_contract (rust-port/engine): 66 passed, 0 failed (w tym tauri_shell_wires_the_same_command_and_event_contract; w rundzie 1 czerwony: 14 vs 8).
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0 (src-tauri).
- cargo +1.100.1 fmt -- --check: exit 0 (naprawiono 3 różnice w save_slots_tests.rs; komponent rustfmt doinstalowany dla toolchaina 1.100.1 w tym środowisku).
- cargo +1.88.0 check --locked: exit 0 (MSRV).
- cargo test --lib --locked --features gpu3d save_slots: 24 passed przed dodaniem testu permission (nowy test nie ma featury, więc działa w obu buildach); test routingu PASS.
- Front (src-tauri/frontend-v2, npm ci exit 0): npm run typecheck (tsc --noEmit) exit 0; npm run check exit 0; npm run typecheck:harness exit 0; npm run harness:i18n: WYNIK PASS.
- node --test wszystkich 81 plików *.test.mjs z src i tools: 758 testów, 757 pass, 0 fail, 1 skipped (istniejący "measurement: one refresh on the largest map # SKIP on demand", poza plikami tematu). saveSlots.test.mjs 10/10; localizedError.test.mjs 12/12 po przeniesieniu kluczy (patrz luka L8).
- tools/bramki-przed-push.mjs (bez --pelne) na e1962c44e: exit 0, "szybkie bramki zielone". Zielone (11): git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-szybkie (typecheck, typecheck:harness, check, harness:i18n, harness:i18n:mutate), frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy.
- NIE URUCHOMIONO przez bramkę (długie lub tylko CI): frontend-v2-testy-node (uruchomiono ręcznie, zielone, patrz wyżej), bridge-contract-cjs, engine-clippy, engine-testy, client-clippy, i18n-testy, src-tauri-clippy (ręcznie clippy 1.100.1 zielony), frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml (ręcznie cargo +1.88.0 check zielony), tauri-windows-check.yml. Harness mapa-duża i harness:newgame wymagają Chromium/Playwright: NIE SPRAWDZONO lokalnie. Skrypt sam pisze: to nie jest zielony zestaw pełny.

LUKI (jawnie):
- L1 Autosave z dysku (FSA) nie przeniesione: autosaves zawsze []. Web bez wybranego katalogu zwraca [] (pin: fsa-autosave.ts:432). Zakres D2 lub kolejnego tematu.
- L2 Kryterium 9 bez testu runtime Tauri (featura test nieaktywna w Cargo.toml). Zastąpione źródłowo, routingiem i mutacją.
- L3 Brak prawdziwej odmowy „brak praw” na dysku (root). Zastąpione testem mapowania kodu.
- L4 Seed/mapSize/civId/worldType z zapisu bez klucza playable: fallbacki weba (seed 0, "—", ''). Port w sesji zawsze zapisuje playable.
- L5 Usługa frontu nie jest zainstalowana w main.ts i nie jest podpięta do okna wczytania: montaż należy do D2 (dispatch). Atrapa nadal obsługuje UI.
- L6 Długie bramki z listy NIE URUCHOMIONO przez bramkę (patrz TESTY), w tym Playwright i Windows; zostają dla CI.
- L7 Stopka commitów: Co-Authored-By: Claude <noreply@anthropic.com> oraz Claude-Session (rozstrzygnięte, bez nazwy modelu). Commit fc0ab6e10 i merge b341b921a: ta sama stopka.
- L8 Przeniesienie kluczy błędów: pierwotnie dopisane do ui-errors.ftl, co wymagało wpisu w teście localizedError (poza allowlistą). Klucze przeniesione do osobnego pliku locales/{pl,en}/ui-save-slots.ftl; test localizedError.test.mjs nietknięty.

BLOKADY:
Brak blokad technicznych. Zastrzeżenia do decyzji w Evaluatorze i Final Control: (a) czy wariant zastępczy kryterium 9 (źródło, routing, mutacja zamiast testu runtime) jest wystarczający; (b) długie bramki z listy wykonać w CI przed READY_FOR_DEPLOY.

RUNDY: 2/5. Zużyte: 2 (runda 1: DECISION_REQUIRED; runda 2: ten raport). Ostatni werdykt: brak (Evaluator nie był uruchomiony w tej rundzie). Decyzja wymagana: brak.

NASTĘPNY KROK: Evaluator na HEAD e1962c44e (ten sam TEMAT), potem Final Control. Integracja dopiero po Final Control. Bez pushu i bez scalania z main.

DEPLOY/PUSH: NIE WYKONANO
