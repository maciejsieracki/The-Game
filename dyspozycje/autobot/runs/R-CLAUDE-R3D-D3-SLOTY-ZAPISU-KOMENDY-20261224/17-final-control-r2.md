# 17 — Final Control, runda 2/5

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224 (D3 SILNIK-DTO, poz. 42)
GOAL: Powłoka Tauri trzyma zapisy gry w plikach i udostępnia je komendami (lista slotów z metadanymi, zapis, odczyt, usunięcie, nowy identyfikator slotu, ostatnio grany). Reguły jak web `gra/src/game/save.ts` @ 07d2fbd72. Front ma prawdziwą usługę SaveSlotsService zamiast atrapy.
ZMIANY/COMMIT: stan badany 657fa3dac474274fdcd8d1f1a01c64628aae2b1f (gałąź claude-wip/d3-sloty). Merge-base z wip rust-port-wip/civ3-claude-20261220: wip jest przodkiem HEAD (merge b341b921a). Zakres tematu (commity 8dc061b35, 734780a5f, e1962c44e, bb1ec39e3, 657fa3dac, fc0ab6e10, dispatch 0d4dbe887/f90fa3860, scalenie b341b921a): wszystkie pliki w allowliście. Zmiany spoza tematu z wip (D4 GRACZ-BEZ-KLASTRA, ZADANIA-DZIALOW.md, rust-port/engine/tests/suites/*, p6_d4_*) przyszły scaleniem i nie są oceniane. Poza zakresem nie zmieniono: gra/, rust-port/engine/src/**, main.ts, ui/**, gpu3d/**, WERSJE.md, playbook.json. Brak nowych zależności poza icu_normalizer 2.3 (licencja Unicode-3.0, potrzebny do NFD jak web `normalize('NFD')`).

## Zarzuty Evaluatora (numer = numer zarzutu)

1. NAPRAW (wykonane, zweryfikowane). Mutacja no-op LoadGame w rust-port/engine/src/bridge.rs:2137 (`self.game = load_game_text(save)?;` zamienione na `let _loaded = ...`) daje CZERWONY test `engine_save_round_trips_through_the_slot_files`, panic w src-tauri/src/save_slots_tests.rs:518:5. Bez mutacji test zielony (default i gpu3d). Logi: fc-r2-mut-A-engine-noop-load.log, fc-r2-test-default.log.
2. NAPRAW (wykonane, zweryfikowane). Test `permission_denied_on_disk_when_the_saves_directory_is_read_only` uruchomiony jako uid 65534 (nie-root) przechodzi bez komunikatu SKIPPED, czyli kontrola na dysku została wykonana (zapis do katalogu 0o500 zwraca permission_denied). Jako root test drukuje SKIPPED, co jest zgodne z opisem.
3. NAPRAW (zrealizowane). Potwierdzone: .github/workflows/tauri-gpu3d.yml:92 uruchamia `cargo test --locked --features gpu3d -- --test-threads=1`. Pełny przebieg gpu3d: 319 passed, 0 failed, 9 ignored, 0 linii SKIPPED; test `battle_panels_refuses_save_commands_and_map3d_is_refused_by_the_command` ok. Uwaga: ten test sprawdza `call_of`, a nie samą ochronę w `guarded` — patrz ustalenie 2.
4. ODDAL (uzasadnienie przyjęte). 14-operator-r2.md jest w commicie bb1ec39e3 (potwierdzone `git show --stat`: 72 wiersze). 15-evaluator-r2.md nadal nieśledzony w wt-sloty; to artefakt Evaluatora, nie Operatora, więc jego dołączenie jest decyzją orkiestratora i nie wpływa na werdykt.

## Ustalenia FC (do naprawy w rundzie 3)

1. [ważne, kryterium 7 i ZADANIE 2 „zapis atomowy”] Zapis atomowy nie jest chroniony żadnym testem. Mutacja C (w `write_atomic`, src-tauri/src/save_slots.rs:332: `let tmp = PathBuf::from(tmp_name);` zamienione na `let tmp = path.to_path_buf();`, czyli zapis bezpośrednio do pliku zapisu) zostawia 25/25 testów save_slots ZIELONE (fc-r2-mut-C*.log). Kryterium „usunięcie zapisu atomowego czerwieni testy” jest niespełnione. Poprawka: test „nieudany zapis nie rusza poprzedniego zapisu”: zapisać slot, założyć katalog `<slot>.save.tmp`, wywołać `store_save` z nową treścią (ma dać `io`), potem `load_save` musi zwrócić poprzednią treść, a plik `<slot>.save` ma pozostać bajt w bajt. Po wprowadzeniu mutacji C test ma być CZERWONY. Miejsce: src-tauri/src/save_slots_tests.rs, obok `failed_write_leaves_no_temp_file_and_reports_io` (linie 342-353).

2. [ważne, dopisek kryterium 9] Mutacja zdjęcia ochrony okna battle-panels (src-tauri/src/gpu3d/panel_window.rs:603-607, gałąź `Call::Refused` zmieniona na `next(invoke)`) zostawia test `battle_panels_refuses_save_commands_and_map3d_is_refused_by_the_command` ZIELONY (fc-r2-mutG-summary.txt). Test (save_slots_tests.rs:570-588) sprawdza wyłącznie funkcję `call_of`, a nie gałąź odmowy w `guarded`. Dopisek wymaga, by mutacja zdjęcia ochrony czerwieniła test odmowy. Poprawka do wyboru: (a) test strukturalny w save_slots_tests.rs (`include_str!` na panel_window.rs), który wymusza gałąź odmowy `Call::Refused` z `reject` w `guarded`; (b) test wykonujący `guarded` (wymaga testowego runtime Tauri, którego ten crate nie włącza). Uwaga o zakresie: panel_window.rs jest poza allowlistą tematu, więc wariant (a) jest możliwy w obrębie allowlisty, a poprawka w gpu3d/panel_window.rs wymagałaby rozszerzenia allowlisty, czyli decyzji orkiestratora. Wariant (b) wymaga decyzji o zależności testowej (DO DECYZJI CZŁOWIEKA).

3. [nit, kryterium 8] src-tauri/src/lib.rs w `configure()` dopisuje wiersz komentarza („R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224: save slot commands form the last block of the list.”). Kryterium mówi „tylko moduł i rejestracja”. Usunąć albo uznać za dopuszczalne (bez wpływu na werdykt).

4. [uwaga, do decyzji orkiestratora] Metadane: zapis portu nie niesie `label` ani `savedAt`. `SaveMeta` (rust-port/engine/src/domain/save_load.rs:410-437) nie ma tych pól, a silnik ustawia `SaveMeta::default()` (save_load.rs:877). `derive_meta` daje wtedy `""`, więc lista pokaże puste etykiety dla zapisów z portu. Pola `seed`, `mapSize`, `civId`, `worldType` są niesione przez `playable.state.params` i potwierdzone prawdziwym zapisem silnika (test `engine_save_round_trips...`: seed 13732, mapSize „Standardowy”, civId „rzymianie”, worldType „kontynenty”). FC nie czytał katalogu raportów (zakres zadania), więc nie oceniał tabeli pól z raportu Operatora; orkiestrator musi potwierdzić, że `label` i `savedAt` są tam wpisane jako luka. Źródło etykiety (parametr `write_save` czy wstrzyknięcie przez front) to decyzja poza tym tematem: DO DECYZJI CZŁOWIEKA.

5. [uwaga, bez poprawki w tym temacie] Montaż: src-tauri/frontend-v2/src/ui/saveLoadDialog.ts:14 wywołuje `saveSlotsService()`, a nic w HEAD ani w 67e559a14 nie wywołuje `installSaveSlotsService` (ani atrapy, ani prawdziwej usługi). To stan sprzed tematu, nie regresja. Prawdziwa usługa istnieje, lecz aplikacja jej nie montuje; montaż należy do D2 (zgodnie z dispatchem: main.ts i ui/** poza zakresem).

6. [uwaga] Komendy `#[tauri::command]` nie są wywoływane w testach (brak testowego runtime Tauri). Testy obejmują ich logikę (`store_save`, `load_save`, `remove_save`, `allocate_slot_id`, `store_last_played`, `slots_dto`) i kontrolę okna (`ensure_main_window`, test źródłowy `every_save_command_checks_the_calling_window`). Zaakceptowane przez dispatch jako fallback.

7. [uwaga] Test round-trip trwa ok. 120-240 s w buildzie debug (fc-r2-test-default.log: 239 s dla całego `--lib`). Nie blokuje.

## Tabela kryteriów (K1) — pomiar na 657fa3dac

Pomiary wykonane na świeżym worktree `fc--ZAPISU-KOMENDY-20261224-r2` (detached, 657fa3dac). Logi w /tmp/claude-0/s/895838939024/scratchpad/kontrola/fc-r2-*.log.

| # | Kryterium (źródło) | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|---|
| 1 | Każda komenda: test na katalogu tymczasowym, błąd nazwany (brak pliku, zły slot, uszkodzony plik, brak praw) (00 pkt 1) | `cargo test --locked --lib` (CARGO_TARGET_DIR własny): 78 passed, 0 failed; testy save_slots 25 ok. Błędy nazwane: not_found, invalid_slot, corrupt (`read_reports_missing_and_corrupt_slots_by_name`). Brak praw na dysku: `permission_denied_on_disk_when_the_saves_directory_is_read_only` uruchomiony jako uid 65534 przez setpriv → ok, bez SKIPPED. Uwaga: testy wołają logikę, nie wrappery (ustalenie 6). | spełnione |
| 2 | Ucieczka ze ścieżki: `../x`, `a/b`, `a\b`, `C:x`, `CON`, pusty, 300 znaków nie tworzy, nie czyta, nie usuwa (00 pkt 2) | `escape_attempts_touch_nothing_on_disk` ok (sentinel `outside.save` nietknięty, katalog `a` nie powstał, lista pusta); `slot_charset_and_reserved_names` ok | spełnione |
| 3 | Lista: kolejność, pomijanie `_`, stary zapis bez meta, uszkodzony plik (00 pkt 3) | `list_is_sorted_skips_hidden_and_damaged_slots` ok (oczekiwane `[a,b,c,e,f,old]`) | spełnione |
| 4 | Wektory slugów z weba zielone; generator odtwarza plik bajt w bajt (00 pkt 4) | `node src-tauri/src/save_slots_slug_vectors.gen.mjs <save.ts @07d2fbd72>` → `cmp` z save_slots_slug_vectors.json: BYTE-IDENTICAL; 40 wektorów; `slug_matches_the_web_vectors_from_the_pinned_source` ok | spełnione |
| 5 | Zapis → odczyt → load_game daje ten sam stan (00 pkt 5; ZADANIE 3 w 20-dispatch-r2) | `engine_save_round_trips_through_the_slot_files` ok (default i gpu3d); mutacja A (no-op LoadGame) → CZERWONY na save_slots_tests.rs:518 | spełnione |
| 6 | Test usługi frontu: list, delete, allocate, błąd jako LocalizedError; atrapa tylko do podglądu i testów (00 pkt 6) | `node --test src/controller/saveSlots.test.mjs`: 10/10 ok; `npm run typecheck` (tsc --noEmit) exit 0; `npm run check` exit 0; `npm run harness:i18n` WYNIK: PASS. Montaż: ustalenie 5. | spełnione (z uwagą 5) |
| 7 | Mutacje: usunięcie walidacji slotu, zapisu atomowego, filtra `_` czerwienią testy (00 pkt 7) | B (validate_slot zawsze ok): 3 testy CZERWONE. D (`_` dozwolone): 3 testy CZERWONE. C (zapis nieatomowy): 25/25 ZIELONE. | niespełnione (ustalenie 1) |
| 8 | Diff lib.rs: tylko moduł i rejestracja (00 pkt 8) | `git diff 8dc061b35^ HEAD -- src-tauri/src/lib.rs`: `mod save_slots;`, 6 pozycji w `generate_handler!`, plus 1 wiersz komentarza | spełnione z uwagą (ustalenie 3, nit) |
| 9 | guarded_commands: test przepuszczenia i odmowy dla każdej komendy; mutacja zdjęcia ochrony czerwieni test odmowy (dopisek) | `cargo test --locked --features gpu3d -- --test-threads=1`: 319 passed, 0 failed, 9 ignored, 0 SKIPPED; test `battle_panels_refuses...` ok. Mutacje: E (ensure_main_window zawsze ok) → CZERWONY `only_the_main_window_may_use_the_commands`; F (brak wywołania w delete_save) → CZERWONY `every_save_command_checks_the_calling_window`; G (gałąź odmowy battle-panels usunięta) → ZIELONY. | niespełnione dla G (ustalenie 2); E, F spełnione |
| R2-1 | bridge_contract: tylko dopisanie sześciu nazw save_slots::* (20-dispatch-r2 pkt 1) | `git diff 734780a5f^ 734780a5f -- rust-port/engine/tests/bridge_contract.rs`: 6 dopisanych linii; bramka `bridge-contract-engine` (`cargo test --locked --test bridge_contract`) ZIELONA | spełnione |
| R2-2 | Front: `autosaves` (pusta lista z linią pinu), `diskSlotPrefix`, zapis/odczyt/ostatnio grany (20 pkt 2) | Rust: `autosaves: Vec::new()`, `disk_slot_prefix: "fsa:"`; web @07d2fbd72: `fsa-autosave.ts:432` `if (!liveDirHandle || !livePermissionGranted) return [];`, `save.ts:163` `FSA_SLOT_PREFIX = 'fsa:'`. Testy `listing_dto_uses_the_frontend_field_names` ok, front `write`/`read`/`setLastPlayed` testy ok | spełnione |
| R2-3 | Zapis → odczyt → load_game (20 pkt 3) | = kryterium 5 | spełnione |
| R2-4 | Test odmowy na poziomie komend albo wywołania ensure_main_window w każdej z sześciu (20 pkt 4) | `every_save_command_checks_the_calling_window` ok; mutacja F czerwona | spełnione |
| R2-5 | Filtr listy po poprawności slotu: własny test albo usunięta zdublowana walidacja (20 pkt 5) | Zdublowana walidacja usunięta w `list_entries` (komentarz w save_slots.rs:472-473); mutacje B i D czerwienią `list_is_sorted_skips_hidden_and_damaged_slots` | spełnione |
| R2-6 | Seed i pola metadanych: sprawdzić, czy zapis portu niesie ziarno i pola w innym miejscu; luka tylko z dowodem (20 pkt 6) | Kod: `derive_meta` czyta `playable.state.params` (seed, mapSize, civId, typSwiata/worldType). Dowód: prawdziwy zapis silnika daje meta.seed 13732 i mapSize/civId/worldType z params (asercje w `engine_save_round_trips...`). Luka bez dowodu w pliku: `label` i `savedAt` (save_load.rs:410-437, :877), patrz ustalenie 4 | spełnione dla seed i pól params; label/savedAt do decyzji (ustalenie 4) |
| R2-7 | Dołączenie świeżego wip i pełne bramki z 00 (20 pkt 7) | `git merge-base --is-ancestor rust-port-wip/civ3-claude-20261220 HEAD`: tak (b341b921a). Bramki: patrz sekcja „Bramki” | spełnione |

## Bramki (stan 657fa3dac)

- `cargo test --locked --lib` (default): 78 passed, 0 failed, EXIT 0.
- `cargo test --locked --features gpu3d -- --test-threads=1` (lokalnie z REQUIRE_GPU=0; CI ma REQUIRE_GPU=1, tu nieuruchomione): 319 passed, 0 failed, 9 ignored, EXIT 0, 0 linii SKIPPED.
- `cargo +1.100.1 clippy --locked --all-targets -- -D warnings`: EXIT 0.
- `cargo +1.100.1 fmt --manifest-path src-tauri/Cargo.toml -- --check`: EXIT 0.
- `cargo +1.88.0 check --locked` (MSRV): EXIT 0.
- Front: `npm ci` EXIT 0; `npm run typecheck` EXIT 0; `npm run check` EXIT 0; `npm run harness:i18n` WYNIK: PASS; `node --test` wszystkich 81 plików `*.test.mjs` w src i tools: 757 passed, 0 failed, 1 skipped (`measurement: one refresh on the largest map # SKIP on demand`, nie dotyczy tematu).
- `node tools/bramki-przed-push.mjs` (szybkie bramki, bez --pelne): zielone 11 (git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy); czerwone 0; nie sprawdzono 0. Długie: frontend-v2-testy-node (wykonane ręcznie wyżej), src-tauri-clippy (wykonane ręcznie wyżej), msrv (ręcznie wyżej), tauri-gpu3d (ręcznie wyżej), engine-testy, client-clippy, i18n-testy, rust-engine.yml, tauri-windows*.yml: nie uruchomiono (CI lub Windows).
- `git diff --check` (zakres tematu i katalogi tematu): EXIT 0.
- Natywnej aplikacji Tauri nie uruchamiano (zgodnie z dispatchem).

## Zakres i granice

- Allowlista: wszystkie pliki zmienione przez commity tematu mieszczą się w allowliście (save_slots.rs, save_slots_tests.rs, lib.rs, Cargo.toml/Cargo.lock z icu_normalizer, controller/{saveSlots.ts, saveSlots.test.mjs, commands.ts, index.ts}, wektory i generator, locales/{pl,en}/ui-save-slots.ftl, bridge_contract.rs, runs/ tego ID).
- Poza zakresem nietknięte: gra/, rust-port/engine/src/**, main.ts, ui/**, gpu3d/**, render_payload*, WERSJE.md, playbook.json.
- Katalog raportów (poza dispatchami i zarzutami) nie był czytany zgodnie z zakresem FC.

## Podsumowanie

Implementacja jest kompletna i poprawna w zakresie zmierzonych kryteriów 1-6 i 8 oraz dopisku dla mutacji E, F. Trzy zarzuty Evaluatora są rozstrzygnięte poprawnie (1-3 naprawione i zweryfikowane, 4 oddalony). Werdykt FAIL wynika z dwóch niespełnionych kryteriów mierzonych mutacjami: zapis atomowy (ustalenie 1) i ochrona okna battle-panels w `guarded` (ustalenie 2). Obie są naprawialne w allowliście (wariant (a) dla ustalenia 2) i nie wymagają zmian w kodzie produkcyjnym poza testami.

NASTĘPNY KROK: runda 3 Operatora na tym samym ID i tej samej gałęzi: ustalenia 1 i 2 (wariant (a), chyba że orkiestrator rozszerzy allowlistę), ustalenie 3 wedle wyboru; ustalenie 4 i 2b do decyzji człowieka. Następnie Evaluator i Final Control.
RUNDY: 2/5 (FC r2, werdykt FAIL; zużyte rundy: 2)
DEPLOY/PUSH: NIE WYKONANO
