# 25 — FINAL CONTROL, runda 4/5

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
GOAL: Niezależna ocena stanu 7c36c5b7d5a0b5056a0ebb3a3d985ee99ce96836 (gałąź claude-wip/d3-sloty): zarzuty (brak), pomiar każdego kryterium końca z dispatchu r1, dopisku D1 (kryterium 9), dispatchu r2 i dispatchu r4, zakres allowlisty, bramki.
ZMIANY/COMMIT: Kod rundy 4 = 95180c012 (write_save z etykietą i czasem, nagłówek ze skrótem treści, usługa frontu write(slot, content, label), testy). Raport operatora = 7c36c5b7d. Final Control nie zmienił kodu i niczego nie commitował. Worktree FC: detached 7c36c5b7d, usunięty na końcu. Merge-base z bazą: baa983346 (świeży wip scalony w 39476b29e). Zakres: allowlista r1 + dopisek r2 (bridge_contract.rs, sześć nazw); poza nią nic. Obszary zakazane (gra/, rust-port/engine/src, main.ts, ui/, gpu3d/, render_payload*, WERSJE.md, playbook.json) bez zmian względem baa983346 (pusty diff).
TESTY: patrz sekcja "Bramki i pomiary" niżej. Wszystkie wymagane bramki szybkie zielone; testy save_slots 32/32; gpu3d 343 passed, 0 failed; mutacje M1–M4 czerwienią testy.
BLOKADY: Brak blokad do integracji. Nie da się zmierzyć: (a) kontroli praw zapisu na dysku (test pomijany jako root), (b) bramek długich i tylko-CI (wymienione niżej). Brak wpływu na werdykt, bo oba obszary nie są zmieniane tą rundą poza wymienionymi plikami.
RUNDY: 4/5 (FC rundy 4). Zarzuty: 0. Odpowiedzi obrony: 0.
NASTĘPNY KROK: Integracja orkiestratora po dołączeniu aktualnego origin/rust-port-wip (patrz uwaga N1) i ponownym przebiegu node tools/bramki-przed-push.mjs. READY_FOR_DEPLOY wystawia wyłącznie orkiestrator po integracji.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Zarzuty i odpowiedzi

Lista zarzutów: pusta. Lista odpowiedzi: pusta. Nie ma pozycji do orzekania (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA).

## 2. Kryteria końca (K1), pomiar na 7c36c5b7d

Źródła kryteriów: dispatch r1 (00-dispatch.md, kryteria 1–8 i allowlista), dopisek D3 (01-dopisek-dispatchu.md, kryterium 9), dispatch r2 (20-dispatch-r2.md, rozstrzygnięcia 1–2 i zadanie 1–7), dispatch r4 (21-dispatch-r4.md, zadanie 1–5 i allowlista bez zmian). Bramki: R-PROC-AUTOBOT.md §6 oraz lista w 00-dispatch.md.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| r1-1. Każda komenda: test na katalogu tymczasowym, błąd nazwany (brak pliku, zły slot, uszkodzony plik) | `cargo test --lib save_slots`: 32 passed, 0 failed. Testy: read_reports_missing_and_corrupt_slots_by_name, invalid_content_is_refused_and_keeps_the_previous_save, store_returns_the_meta_header, delete_removes_save_and_meta_then_reports_not_found, allocated_slot_id_is_unique_and_never_overwrites, last_played_points_only_at_an_existing_save, list_is_sorted_skips_hidden_and_damaged_slots, end_to_end_allocate_write_list_and_reopen (wszystkie sześć komend) | spełnione (część "brak praw na dysku": patrz sekcja 3) |
| r1-2. Ucieczka ze ścieżki: `../x`, `a/b`, `a\b`, `C:x`, `CON`, pusty, 300 znaków, bez skutku na dysku | escape_attempts_touch_nothing_on_disk: ok. Przypadki w kodzie: "../outside", "a/b", "a\\b", "C:x", "CON", "", "..", "_hidden", 300 znaków; sentinel `<root>/outside.save` nietknięty | spełnione |
| r1-3. Lista: kolejność, pomijanie `_`, stary zapis bez meta, uszkodzony plik | list_is_sorted_skips_hidden_and_damaged_slots: ok (oczekiwane ["a","b","c","e","old"]) | spełnione |
| r1-4. Wektory slugów z weba zielone; generator odtwarza plik bajt w bajt | slug_matches_the_web_vectors_from_the_pinned_source ok; every_web_slug_is_a_valid_slot_id ok. Regeneracja: `git show 07d2fbd72:gra/src/game/save.ts > <scratch>/save-pin.ts; node src-tauri/src/save_slots_slug_vectors.gen.mjs <scratch>/save-pin.ts` → `cmp` z plikiem w repo: BYTE-IDENTICAL, 40 wektorów | spełnione |
| r1-5. Zapis → odczyt → load_game, ten sam stan | engine_save_round_trips_through_the_slot_files: ok (seed 13732, Standardowy, rzymianie, kontynenty; odczyt bajt w bajt; load przez silnik) | spełnione |
| r1-6. Test usługi frontu: list, delete, allocate, błąd jako LocalizedError; atrapa zostaje | `node --test src-tauri/frontend-v2/src/controller/saveSlots.test.mjs`: 12/12 pass. createMockSaveSlotsService obecna (mockCatalog.ts:139) | spełnione |
| r1-7. Mutacje: walidacja slotu, zapis atomowy, filtr `_` czerwienią testy | M4 (usunięte validate_slot w save_path): FAIL escape_attempts_touch_nothing_on_disk, list_is_sorted_skips_hidden_and_damaged_slots. M2 (`_` dopuszczone w zestawie znaków): FAIL escape_attempts..., list_is_sorted..., slot_charset_and_reserved_names. M3 (save zapisany przez fs::write zamiast write_atomic): FAIL m.in. failed_write_keeps_the_previous_save_byte_for_byte (uwaga N7) | spełnione |
| r1-8. lib.rs: tylko moduł i rejestracja | `git diff 67e559a14 HEAD -- src-tauri/src/lib.rs`: +1 `mod save_slots;`, +6 nazw w guarded_commands (list_saves, write_save, read_save, delete_save, allocate_save_slot, set_last_played). Nic więcej | spełnione |
| D3-kr.9 (dopisek). guarded_commands: przepuszcza tylko okno main; test przepuszczenia i odmowy dla każdej komendy; mutacja zdjęcia ochrony czerwieni test odmowy | every_save_command_checks_the_calling_window: ok. M1 (usunięte `ensure_main_window(window.label())?;` w write_save): FAIL every_save_command_checks_the_calling_window. Gpu3d (`--features gpu3d`): battle_panels_refuses_save_commands_and_map3d_is_refused_by_the_command ok, guard_rejects_the_panel_page_on_any_command_but_its_own ok, only_the_main_window_may_use_the_commands ok | spełnione (test odmowy strukturalny, zob. N5 o mutacji arm guarded) |
| r2-1. bridge_contract: wyłącznie dopisanie sześciu nazw na końcu listy | diff: 6 dodanych linii w tauri_shell_wires_the_same_command_and_event_contract, nic innego. `cargo test --locked --test bridge_contract`: 66 passed, 0 failed. `--test suite_guard`: 7 passed | spełnione |
| r2-2. Front: SaveSlotsDto w całości (autosaves, diskSlotPrefix); write, read, setLastPlayed | Struktura SaveSlotsDto (save_slots.rs:132): slots, last_played, autosaves, storage_available, disk_slot_prefix. Testy: list decodes the shell reply and keeps the disk prefix and empty autosaves; write and read move the save text unchanged; setLastPlayed sends the slot id: wszystkie ok | spełnione |
| r2-3. Kryterium 5 w src-tauri: save_game → write → read → load_game daje ten sam stan | engine_save_round_trips_through_the_slot_files: ok (patrz r1-5) | spełnione |
| r2-4. Kryterium 9 na poziomie komendy albo: każda z sześciu komend woła ensure_main_window (mutacja usunięcia czerwieni) | every_save_command_checks_the_calling_window: ok; M1: FAIL | spełnione (wariant źródłowy, dozwolony przez r2 pkt 4) |
| r2-5. Filtr listy po poprawności slotu: własny test albo usunięcie zdublowanej walidacji | list_is_sorted_skips_hidden_and_damaged_slots ok; M2 i M4 czerwienią testy | spełnione |
| r2-6. Ziarno, mapSize, civId, worldType z zapisu portu (luka tylko z dowodem) | derive_meta_reads_the_port_session_parameters_and_seed: ok (asercje seed, map_size, civ_id, world_type, tura); engine_save_round_trips ok | spełnione |
| r2-7. Świeży wip scalony; komplet bramek z 00 | merge-base HEAD z wip = baa983346 (scalony w 39476b29e). Bramki: sekcja 3 | spełnione z uwagą N1 |
| r4-1. write_save: etykieta przycięta jak web, limit długości, savedAt ISO albo nazwany błąd; front write(slot, content, label) z wstrzykiwanym zegarem | label_is_trimmed_and_kept_in_the_header ok; invalid_label_or_time_is_refused_and_keeps_the_saved_slot ok (błąd invalid_meta przed zapisem, stary zapis nietknięty); front: "the save time is read from the injected clock at each write" ok, "write refuses a label or time the shell rejects" ok | spełnione |
| r4-2. Brak lub uszkodzenie nagłówka: etykieta i savedAt puste jak web (save.ts:250-258), reszta z pełnego zapisu | missing_or_damaged_header_leaves_label_and_time_empty ok (brak pliku, "{ broken", nagłówek bez pól skrótu). Web: save.ts:253 `label: meta.label.trim()`, save.ts:255 `savedAt` | spełnione |
| r4-3. Kolejność zapisu treści i nagłówka: awaria między nimi nie pokazuje cudzej etykiety | a_header_of_another_save_is_never_shown ok (scenariusz: treść zapisana, nagłówek stary → etykieta ""; awaria zapisu nagłówka → etykieta "" i zapis treści zachowany) | spełnione |
| r4-4. Test end-to-end: allocate → write z etykietą → list pokazuje etykietę i czas → ponowne otwarcie katalogu → to samo | end_to_end_allocate_write_list_and_reopen ok (lista i ponowne listowanie tego samego katalogu: label, savedAt, tura, units_count, load_save). Zastrzeżenie N6 | spełnione z zastrzeżeniem |
| r4-5. Świeży wip + komplet bramek z 00, także `--features gpu3d` | `cargo test --locked --lib --features gpu3d`: 343 passed, 0 failed, 10 ignored | spełnione |
| Allowlista (r1 + r2 pkt 1, r4 "bez zmian") | Zmienione pliki poza runs/: sekcja 4 | spełnione z uwagą N2 (Cargo) |

## 3. Kryteria niezmierzalne lub mierzone częściowo (osobno)

1. r1-1, część "brak praw": test permission_denied_on_disk_when_the_saves_directory_is_read_only wykonuje kontrolę na dysku tylko, gdy katalog jest nie do zapisu. Jako root (uid 0, to środowisko FC) zapis przechodzi i test wypisuje "SKIPPED on-disk permission check", po czym kończy się sukcesem bez sprawdzenia. Próba uruchomienia binarki testowej jako użytkownik nobody nie powiodła się (katalog roboczy w /tmp/claude-0 ma tryb 700, dostęp tylko root). Zmierzone jest wyłącznie mapowanie kodu: permission_errors_are_named_permission_denied: ok. Wynik "brak praw na dysku" wymaga uruchomienia testu jako użytkownik nieuprzywilejowany (CI lub ręcznie). Raport operatora nie może twierdzić, że ten test przeszedł w sensie kontroli dysku.
2. Bramki długie i tylko-CI, nieuruchomione przez bramki-przed-push (bez --pelne): frontend-v2-testy-node (uruchomione przeze mnie, sekcja 3), bridge-contract-cjs, engine-testy, engine-clippy, client-testy, client-clippy, i18n-testy, src-tauri-clippy (uruchomione przeze mnie, sekcja 3), oraz workflowy tylko-CI (frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml). Tematu nie zmieniają engine/src, klienta, renderera, view-modelu ani i18n. Jedyna zmiana w crate engine to bridge_contract.rs (uruchomiony, sekcja 3). Ryzyko residualne: bridge-contract-cjs nie uruchomiony lokalnie, zmieniony został kontrakt komend.

## 4. Allowlista i zakres

Zmienione pliki tematu poza runs/ tego ID (diff względem bazy r1, wykluczone pliki wniesione przez świeży wip baa983346):
- src-tauri/src/save_slots.rs, save_slots_tests.rs: allowlista (moduł).
- src-tauri/src/save_slots_slug_vectors.json, save_slots_slug_vectors.gen.mjs: allowlista (pliki wektorów i generator obok testów).
- src-tauri/src/lib.rs: allowlista, tylko kryterium 8 (sprawdzone).
- src-tauri/Cargo.toml: +1 linia `icu_normalizer = "2.3"`. Cargo.lock: +4 pakiety (icu_normalizer, utf16_iter, utf_types, write16). Allowlista warunkowa: "tylko gdy zależność jest niezbędna (uzasadnij, licencja)". Zob. N2.
- src-tauri/frontend-v2/src/controller/saveSlots.ts, saveSlots.test.mjs, commands.ts, index.ts: allowlista.
- locales/en/ui-save-slots.ftl, locales/pl/ui-save-slots.ftl: allowlista (klucz err-save-slots-invalid-meta dla LocalizedError).
- rust-port/engine/tests/bridge_contract.rs: allowlista z dopiskiem r2 pkt 1 (sześć nazw, nic więcej).
Nie zmieniono: gra/, rust-port/engine/src/**, main.ts, ui/**, gpu3d/**, render_payload*, WERSJE.md, playbook.json, .github/workflows, tools/bramki-przed-push.map.json.

## 5. Bramki i pomiary

| Bramka | Komenda | Wynik |
|---|---|---|
| Rust domyślne | `cargo test --lib` (CARGO_TARGET_DIR prywatny, stable 1.97) | 85 passed, 0 failed |
| Rust gpu3d | `cargo test --locked --lib --features gpu3d` | 343 passed, 0 failed, 10 ignored |
| Kontrakt mostu | `cargo test --locked --test bridge_contract` / `--test suite_guard` | 66 passed / 7 passed |
| Format | `cargo +1.100.1 fmt -- --check` | exit 0 |
| Clippy | `cargo +1.100.1 clippy --locked --all-targets -- -D warnings` (src-tauri) | exit 0 |
| MSRV | `cargo +1.88.0 check --locked` (src-tauri) | exit 0 |
| Front, zależności | `npm ci` (src-tauri/frontend-v2) | exit 0 (ostrzeżenia audytu, nieblokujące) |
| Front, typy | `npx tsc --noEmit` | exit 0 |
| Front, check | `npm run check` | exit 0 |
| Front, testy node | `node --test` na 83 plikach *.test.mjs z src i tools | 771 pass, 1 skipped (on demand), 1 plik zakończony SIGKILL przez brak pamięci w środowisku (nie wynik testów). Ten plik osobno (`src/main.newgame-error.test.mjs`): 21/21 pass |
| Front, saveSlots | `node --test src/controller/saveSlots.test.mjs` | 12/12 pass |
| Front, i18n | `npm run harness:i18n` | WYNIK: PASS |
| Bramki przed pushem | `node tools/bramki-przed-push.mjs` (baza: merge-base z origin/rust-port-wip = baa983346) | exit 0; zielone 11/11 szybkich, czerwone 0, nie sprawdzono 0; długie i tylko-CI jak w sekcji 3 |
| Whitespace | `git diff --check` (baza 67e559a14 i baa983346) | exit 0 |
| Merge | `git merge-tree --write-tree HEAD <wip>` dla lokalnego i origin/rust-port-wip | exit 0 (bez konfliktów) |
| Kod-EN | znaki polskie w dodanych liniach kodu | jedna linia (test save_slots_tests.rs z `i18n-allow`), zgodnie z regułą |
| Mutacje | M1, M2, M3, M4 (sekcja 2) | każda czerwieni testy; tree przywrócony (git status czysty) |

Wszystkie pliki tymczasowe FC (CARGO_TARGET_DIR kontroli, worktree kontroli) usunięte na końcu.

## 6. Uwagi (bez wymogu poprawki przed integracją)

N1. Świeży wip. HEAD zawiera wip do baa983346. origin/rust-port-wip jest 47 commitów dalej (lokalne refs, bez fetch przez FC). merge-tree z origin czysty, ale bramki i testy były na HEAD z baa983346. Przed integracją orkiestrator dołącza aktualny origin i powtarza co najmniej bramki-przed-push, cargo test --lib save_slots, node test saveSlots.test.mjs i tsc.

N2. Zależność. Nowa bezpośrednia zależność icu_normalizer 2.3 (licencja Unicode-3.0) i trzy nowe pakiety pośrednie (utf16_iter, utf_types, write16: Apache-2.0 OR MIT). Potrzeba realna: slug z weba używa NFD (`normalize('NFD')`), a std Rust tego nie ma. Uzasadnienia nie ma w kodzie (jest tylko `use icu_normalizer::DecomposingNormalizer;`). Zalecenie: zapisać uzasadnienie i licencję w raporcie operatora, co dispatch r1 wymaga ("uzasadnij, licencja"). Nie blokuje.

N3. Walidacja etykiety poza webem. Web tylko przycina etykietę (save.ts:253). Port dodaje limit 120 znaków (dozwolony przez dispatch r4 jako "rozsądny limit") oraz odrzuca znaki sterujące (dispatch tego nie wymienia). Praktyczny skutek ograniczony: pole etykiety w UI nie wprowadza znaków sterujących. Zalecenie: odnotować to jako świadome odstępstwo albo usunąć regułę znaków sterujących przy okazji następnej zmiany. Nie blokuje.

N4. Test praw na dysku pomijany jako root (sekcja 3, pkt 1). Raport nie może mówić o tym jako o zaliczonym pomiarze.

N5. Mutacja strażnika okna (arm Call::Refused w gpu3d/panel_window.rs) nie została powtórzona przez FC. Test guard_rejects_the_panel_page... jest strukturalny i zielony z gpu3d; sam test w komentarzu przyznaje ograniczenie (zmiana nazwy/przeniesienie ramienia przeszłoby test). Mutacja zdjęcia ochrony komendy (M1) jest zmierzona.

N6. Test end-to-end r4-4 woła store_save, a nie komendę Tauri. "Ponowne otwarcie" to ponowne listowanie tego samego katalogu, nie restart aplikacji. Komenda write_save ma jedną linię logiki poza store_save (ensure_main_window i przekazanie argumentów), sprawdzoną przez test źródłowy.

N7. M3 (zapis przez fs::write) usunęło też create_dir_all z write_atomic, więc czerwień testów nie wynika wyłącznie z utraty atomowości. Test failed_write_keeps_the_previous_save_byte_for_byte jest właściwym testem atomowości i w tej mutacji czerwieni się, ale mutacja nie jest izolowana.

N8. Koszt listy: entry_for czyta i haszuje (FNV-1a + długość) każdy plik zapisu przy każdym listowaniu, bez parsowania JSON. Hash jest tani względem parsowania, ale lista nie korzysta już z oszczędności nagłówka dla każdego zapisu. Do pomiaru przy D3-19 (DTO-BENCH), bez wpływu na werdykt.

N9. Commity tematu niosą stopkę `Co-Authored-By: Claude <noreply@anthropic.com>` bez nazwy modelu, zgodnie z rozstrzygnięciem D3 w dispatchu r2. Final Control nie commitował.

## 7. Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Brak zarzutów, brak wad blokujących integrację. Kryteria końca 1–8, dopisku 9, dispatchu r2 (1–7) i dispatchu r4 (1–5) zmierzone na 7c36c5b7d; jedyne niezmierzone punkty są wymienione w sekcji 3 z przyczyną.
