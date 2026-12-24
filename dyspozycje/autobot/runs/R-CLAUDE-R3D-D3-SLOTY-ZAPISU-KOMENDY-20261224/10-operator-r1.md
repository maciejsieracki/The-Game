STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
GOAL: Powloka Tauri trzyma zapisy gry w plikach i udostepnia je komendami: lista slotow z metadanymi, zapis, odczyt, usuniecie, nowy identyfikator slotu, ostatnio grany. Reguly jak web gra/src/game/save.ts na pinie 07d2fbd72. Front ma prawdziwa usluge SaveSlotsService zamiast atrapy. Ta runda: poprawka ustalenia 1 Final Control (komendy w osobnym bloku na koncu guarded_commands) oraz czesc backendu wg dispatchu.

ZMIANY/COMMIT: 8dc061b35b4ea3cecc770b74c345f492c16340cc (galaz claude-wip/d3-sloty, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-sloty, baza 0d4dbe887). Commit nie jest pushowany ani scalany.
Allowlista (zgodna z dispatchem): 
- src-tauri/src/save_slots.rs (nowy): logika na katalogu, walidacja slotu, slug 1:1 z web, meta, zapis atomowy, lista, ostatnio grany, nowy identyfikator, komendy Tauri (cienkie) z ensure_main_window.
- src-tauri/src/save_slots_tests.rs (nowy): 20 testow na katalogach tymczasowych.
- src-tauri/src/save_slots_slug_vectors.json (nowy, ASCII-only) + src-tauri/src/save_slots_slug_vectors.gen.mjs (generator: czyta slotSlugFromLabel z pliku save.ts na pinie 07d2fbd72 przez git show, Date.now ustalone na 1700000000000). Wygenerowany plik odtwarza sie bajt w bajt.
- src-tauri/src/lib.rs: `mod save_slots;` oraz blok 6 komend na koncu listy guarded_commands (save_slots::list_saves, write_save, read_save, delete_save, allocate_save_slot, set_last_played). Komentarz z identyfikatorem tematu stoi przed `.invoke_handler`, a nie wewnatrz makra (test bridge_contract dzieli liste po przecinkach). Diff lib.rs: 1 modul + 1 komentarz + 6 rejestracji.
- src-tauri/Cargo.toml: `icu_normalizer = "2.3"` (NFD do slugu 1:1 z web: String.normalize('NFD')). Wersja juz obecna w Cargo.lock przez idna. Cargo.lock: dochodza utf16_iter 1.1.0, utf8_iter (bez zmian), write16 1.0.0, utf_types 1.0.0 (wszystkie z sumami kontrolnymi, licencje Apache-2.0 OR MIT, icu_normalizer Unicode-3.0). Naglowek lock pozostal `version = 3`.
Nie zmieniano: gra/, rust-port/engine/src/**, main.ts, ui/**, gpu3d/**, WERSJE.md, playbook.json.
Nie dodano do commitu (untracked, poza commitem): runs/01-dopisek-dispatchu.md (plik dopisku od D3, nie moj), ten raport.

TESTY:
- Przed zmiana: cargo test --lib: 53 testy zielone (stan bazy).
- cargo test --lib --locked: 73 passed, 0 failed (53 istniejace + 20 nowych save_slots).
- cargo test --lib save_slots --locked: 20 passed.
- cargo clippy --locked --lib --tests -- -D warnings (toolchain 1.100.1, jak CI): 0 ostrzezen, exit 0.
- cargo +1.88.0 check --locked (MSRV): exit 0.
- rustfmt --check (nowe pliki i lib.rs): czysto.
- Mutacje (czy testy gryza):
  * M1 walidacja slotu wylaczona: 3 testy czerwone (escape_attempts_touch_nothing_on_disk, slot_charset_and_reserved_names, list_is_sorted_skips_hidden_and_damaged_slots).
  * M3 filtr listy po poprawnosci slotu usuniety: testy ZIELONE. Przyczyna: entry_for ponownie waliduje id przez save_path/meta_path, wiec zla nazwa i tak jest pomijana. Zachowanie poprawne, ale filtr na poziomie listy nie ma wlasnego testu. Do uwagi Final Control.
  * M4 sprzatanie pliku tymczasowego usuniete: failed_write_leaves_no_temp_file_and_reports_io CZERWONY.
  * M5 ensure_main_window zawsze Ok: only_the_main_window_may_use_the_commands CZERWONY.
  Po mutacjach plik przywrocony bajt w bajt (cmp).
- Wektory slugow: 40 wektorow z weba (pin 07d2fbd72) zielone, w tym: "Łódź" -> "odz", "Zażółć gęślą jaźń" -> "zazo-c-gesla-jazn", pusty/znaki-nie-alfanumeryczne -> "zapis-<ms>", obciecie do 40 znakow.
- KOD-EN (tools/i18n/check-new-code-en.mjs, tryb error): 0 trafien, 0 ostrzezen (po zamianie literalow "brak"/"usun"/"Stary" na angielskie; polskie litery w tekstach testowych i wektorach oznaczone `i18n-allow` albo zapisane jako \u w JSON).
- Bramki przed push (tools/bramki-przed-push.mjs --base HEAD~1, bez --pelne): ZIELONE git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage. CZERWONA bridge-contract-engine (szczegoly w BLOKADACH). NIE URUCHOMIONO (dlugie, bez --pelne): bridge-contract-cjs, src-tauri-clippy (clippy uruchomiono osobno, zielone).
- NIE SPRAWDZONO: bramki frontu (npm ci, tsc, npm run check, node --test, harness:i18n) - front nie zmieniony w tej rundzie, ale nie uruchamiano. Testy usługi frontu (kryterium 6) nie istnieja.
- Kryterium 9 (okno main): sprawdzone funkcja ensure_main_window (main przepuszcza; battle-panels, map3d, pusty, "Main", "main " odrzucane kodem forbidden_window). Test na poziomie wywolania komendy Tauri (invoke z innego okna) NIE istnieje; wymaga runtime testowego Tauri.

BLOKADY:
1. BRAMKA CZERWONA: rust-port/engine/tests/bridge_contract.rs:1711 - test `tauri_shell_wires_the_same_command_and_event_contract` porownuje dokladna liste generate_handler! z lista oczekiwana. Dodanie 6 komend slotow zmienia liste, test pada (left: 14 nazw, right: 8). Zadnych innych roznic nie ma. Plik NIE jest na allowliscie dispatchu, wiec go nie zmienialem.
   DECYZJA WLASCICIELA (wybor): (a) dopisac do listy expected w bridge_contract.rs 6 nazw: "save_slots::list_saves", "save_slots::write_save", "save_slots::read_save", "save_slots::delete_save", "save_slots::allocate_save_slot", "save_slots::set_last_played" (i ewentualnie dopisac plik do allowlisty), albo (b) inaczej zakwalifikowac rejestracje. Bez tego ten temat nie przechodzi bramki.
2. Front nie zrobiony (kryteria 6 i czesc 5): brak controller/saveSlots.ts z implementacja TAURI, brak saveSlots.test.mjs, brak wpisow w controller/commands.ts, brak montazu. Atrapa createMockSaveSlotsService pozostaje. Montaz okna wczytania nalezy do D2 (zgodnie z dispatchem).
3. Kryterium 5 tylko czesciowo: zapis -> odczyt bajt w bajt jest sprawdzony; test "load_game daje ten sam stan silnika" nie istnieje.
4. Luki danych (zapis portu nie niesie pola): seed = 0 zawsze (port nie ma seed na najwyzszym poziomie zapisu); tura z state.turn (Turn serializuje sie jako liczba). Pola z web-fallbackami: mapSize "—", civId "—", worldType "". autosave FSA (fsa-autosave.ts) nie przeniesiony; DTO SaveSlotsDto bez autosaves i diskSlotPrefix (do dopisania przy froncie).
5. Odchylenie od tresci zadania (decyzja orkiestratora do potwierdzenia): stopka commitu. Zadanie wymagalo `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu. Atrybucja z reminderu sesji (zastepuje domyslna) wymaga `Co-Authored-By: Claude <model> <noreply@anthropic.com>` oraz linii Claude-Session. Zastosowano atrybucje z reminderu sesji. Jesli orkiestrator chce wersje bez modelu, trzeba zamienic jedna linie w commicie (git commit --amend).

RUNDY: 1/5. Zuzyte: 1. Ostatni werdykt: brak (runda 1 operatora, bez Evaluatora). Decyzja wymagana: punkt BLOKADY 1 (allowlista bridge_contract.rs / 6 nazw w liscie oczekiwanej). Po decyzji runda 2: front (SaveSlotsService TAURI, testy, komendy), test load_game, test wywolania z innego okna jesli to mozliwe, ponowne bramki.

NASTEPNY KROK: decyzja wlasciciela dla BLOKADY 1; potem runda 2 Operatora na tym samym ID (front + pozostale kryteria), potem Evaluator i Final Control. Bez integracji i bez pushu.

DEPLOY/PUSH: NIE WYKONANO
