STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
GOAL: Runda 4 wg dispatchu 21-dispatch-r4.md: write_save przyjmuje etykietę i czas zapisu z frontu (rozstrzygnięcie D2: web, silnik nietknięty), nagłówek slotu nie pokazuje cudzych metadanych po awarii, test end-to-end allocate → write → list → ponowne otwarcie. Allowlista zachowana, gra/ i silnik nietknięte, bez pusha, merge'a i PR.

ZMIANY/COMMIT:
- Scalenie świeżego wip baa983346 (rust-port-wip/civ3-claude-20261220): merge 39476b29e, merge-tree czysty, bez konfliktów.
- Commit kodu: 95180c012889c21c8935a2524a52bedf7ad0b829. Pliki (git add konkretnych plików): src-tauri/src/save_slots.rs, src-tauri/src/save_slots_tests.rs, src-tauri/frontend-v2/src/controller/saveSlots.ts, src-tauri/frontend-v2/src/controller/saveSlots.test.mjs, locales/pl/ui-save-slots.ftl, locales/en/ui-save-slots.ftl.
- Ten raport: osobny commit (SHA w polu `commit` wyniku).
- Nietknięte: src-tauri/src/lib.rs, Cargo.toml, Cargo.lock, rust-port/engine/src/**, gra/, main.ts, ui/**, gpu3d/**, WERSJE.md, playbook.json.
- Worktree tematu zachowany. Katalog CARGO_TARGET_DIR (.target) usunięty po bramkach.

PUNKTY DISPATCHU:
1. write_save z label i savedAt. Front: write(slot, content, label) (controller/saveSlots.ts:39, :187); savedAt = wstrzyknięty zegar now().toISOString() (domyślnie new Date(); web: main.ts:37183). Komenda write_save (save_slots.rs:684) przyjmuje label i saved_at (w JS: label, savedAt). Walidacja w store_save przed jakimkolwiek zapisem:
   - etykieta: checked_label (save_slots.rs:161) przycina jak web (buildSaveSlotMeta, gra/src/game/save.ts:250-258, label.trim()), limit LABEL_MAX_CHARS = 120 znaków (decyzja Operatora w ramach „rozsądnego limitu”; web nie ma limitu), odrzuca znaki sterujące;
   - czas: checked_saved_at (save_slots.rs:187) akceptuje tylko format toISOString (24 znaki, YYYY-MM-DDTHH:MM:SS.mmmZ), z kalendarzem (dni w miesiącu, rok przestępny);
   - błąd: nowy kod invalid_meta, klucz err-save-slots-invalid-meta w locales/pl i locales/en (ui-save-slots.ftl).
   - Silnik nie zmieniony. Dotyczy D2 z dispatchu r4.
2. Brak lub uszkodzenie nagłówka: label i savedAt puste, reszta z pełnego zapisu. Interpretacja: pełny zapis bierze label i savedAt z meta tylko, gdy je niesie (typeof-warunek jak web, save.ts:250-258 → ''); zapis z portu ich nie niesie, więc dla zapisów portu są zawsze puste. Test missing_or_damaged_header_leaves_label_and_time_empty (brak nagłówka, uszkodzony JSON, nagłówek niepełny).
3. Awaria między zapisem treści a nagłówkiem: nagłówek (MetaFile, save_slots.rs:116) zawiera skrót treści (content_hash, FNV-1a 64 + długość, save_slots.rs:225). Nagłówek o innym skrócie jest pomijany (read_meta, save_slots.rs:535) i lista czyta pełny zapis (entry_for, save_slots.rs:563). Testy: a_header_of_another_save_is_never_shown (zapis treści bez nagłówka; nagłówek, którego zapis się nie udał, bo w miejscu pliku tymczasowego jest katalog). Świadome odchylenie od webu (web listuje z nagłówka bez sprawdzenia, listSaves save.ts:974); opisane w komentarzu store_save.
4. Test end-to-end: end_to_end_allocate_write_list_and_reopen (save_slots_tests.rs:899): allocate_slot_id("Rzym Łódź 1") → store_save z etykietą i czasem → slots_dto dwa razy (drugie czytanie po ponownym otwarciu katalogu ścieżką; proces nie był restartowany) → etykieta, czas, tura, liczba jednostek i load_save bajt w bajt.
5. Komplet bramek z 00 (poniżej), także --features gpu3d.

TABELA SaveSlotMetaDto → skąd (zapis z powłoki / zapis z portu bez nagłówka):
- slotId: nazwa slotu z write_save / nazwa pliku `<slot>.save`. Luka: brak.
- label: write_save, przycięty (save_slots.rs:161, zapis w :494). Zapis portu: meta.label pełnego zapisu, jeśli jest (derive_meta :367), inaczej ''. Luka L9 zamknięta dla nagłówka.
- tura: state.turn (derive_meta :368). Luka: brak.
- savedAt: write_save ← zegar frontu (saveSlots.ts:188; zapis w :495). Zapis portu: meta.savedAt (:372), inaczej ''. Luka L9 zamknięta dla nagłówka.
- mapSize: newGameParams.mapSize / playable.state.params.mapSize / loadMapSize (:373); zastępczo '—'. Luka L4 (tylko gdy brak playable).
- worldType: newGameParams.worldType|typSwiata / params.typSwiata|worldType / loadTypSwiata (:381); zastępczo ''. Luka L4.
- civId: newGameParams.civId / params.civId / loadCivId (:391); zastępczo '—'. Luka L4.
- unitsCount: długość state.units (:399). Luka: brak.
- citiesCount: długość state.cities (:400). Luka: brak.
- seed: top-level seed albo playable.state.params.seed (:401); zastępczo 0. Luka L4 (port zapisuje playable).
- saveOrigin: meta.saveOrigin === 'playtest' (:404); zastępczo ''. Luka: brak.

TESTY (toolchain 1.100.1 chyba że podano; CARGO_TARGET_DIR prywatny w worktree, usunięty):
- cargo +1.100.1 fmt -- --check: exit 0 (po rustfmt na save_slots.rs i save_slots_tests.rs).
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0. Pierwszy przebieg: 3 × manual_is_multiple_of w days_in_month; poprawione przez u32::is_multiple_of (MSRV 1.88 obsługuje).
- cargo +1.100.1 test --locked --lib: 85 passed, 0 failed (w tym save_slots: 32 passed, 0 failed; przed rundą 27).
- cargo +1.100.1 test --locked --lib --features gpu3d: 343 passed, 0 failed, 10 ignored.
- cargo +1.88.0 check --locked: exit 0 (MSRV).
- Mutacje (świeży build, każda cofnięta, cmp potwierdza przywrócenie):
  - H: kontrola skrótu nagłówka wyłączona (read_meta) → CZERWONE a_header_of_another_save_is_never_shown i list_is_sorted_skips_hidden_and_damaged_slots.
  - L: limit długości etykiety wyłączony → CZERWONY invalid_label_or_time_is_refused_and_keeps_the_saved_slot.
- Front: npm run typecheck (tsc --noEmit) exit 0; npm run check exit 0; npm run typecheck:harness exit 0; npm run harness:i18n: WYNIK PASS; npm run harness:i18n:mutate exit 0 (mutanty czerwone zgodnie z oczekiwaniem).
- node --test src/controller/saveSlots.test.mjs: 12/12 (w tym zegar wstrzyknięty, label przekazany bez zmian, invalid_meta jako LocalizedError).
- node --test wszystkich 64 plików *.test.mjs z src: 526 pass, 0 fail, 1 SKIP (measurement on demand, istniejący).
- node --test tools/**/*.test.mjs: 317 pass, 0 fail.
- node tools/i18n/check-new-code-en.mjs --mode error --base baa983346 --head HEAD: 0 trafień, 2139 linii sprawdzonych.
- git diff --check (pliki tematu i locales): exit 0.
- node tools/bramki-przed-push.mjs --base baa983346: exit 0. Zielone szybkie bramki: git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Długie i tylko-CI bramki NIE URUCHOMIONO (bez --pelne): engine-testy, engine-clippy, client-testy, client-clippy, bridge-contract-cjs, frontend-v2-testy-node (testy node uruchomione osobno, pkt powyżej). Domyślna baza bramek (origin/rust-port-wip/...) nie jest pobrana lokalnie; użyto --base baa983346 (świeży wip).

BLOKADY:
- Brak blokad technicznych.
- L3: test brak praw na dysku (permission_denied_on_disk_when_the_saves_directory_is_read_only) nadal NIE SPRAWDZONY jako root: środowisko działa jako root i test wypisuje SKIPPED. Mapowanie kodu permission_denied jest testowane osobno. Kryterium 1 pozostaje CZĘŚCIOWO.

LUKI (jawnie):
- L1 Autosave z dysku (FSA) nie przeniesiony: autosaves zawsze []. Pin: gra/src/game/fsa-autosave.ts:432.
- L2 Kryterium 9 bez testu runtime Tauri; test strukturalny i mutacja R (decyzja D1, bez zmian).
- L3 jak wyżej.
- L4 Seed, mapSize, civId, worldType z zapisu bez playable.state.params: fallbacki weba („0”, „—”, ''). Port zawsze zapisuje params.
- L5 Usługa frontu nie jest zamontowana w main.ts; montaż należy do D2.
- L6 Długie bramki (--pelne, Playwright, Windows, GPU) nie uruchomione lokalnie; zostają dla CI.
- L7 Stopka commitów: użyto stopki z dispatchu (Co-Authored-By: Claude <noreply@anthropic.com>, bez nazwy modelu; decyzja D3 orkiestratora). Wiadomość systemowa o atrybucji żądała nazwy modelu; nie zastosowano, bo dispatch rozstrzyga to dla tego tematu. Do potwierdzenia przez orkiestrator.
- L8 Klucze błędów: zamknięte (dodano err-save-slots-invalid-meta w pl i en).
- L9 Źródło etykiety i czasu zapisu: ZAMKNIĘTE dla zapisów wykonanych przez powłokę (write_save ← front, decyzja D2). Zapisy bez nagłówka mają etykietę tylko wtedy, gdy pełny zapis ją niesie (jak web).
- L10 (nowa) Odchylenie od webu: nagłówek jest sprawdzany skrótem treści; lista czyta bajty każdego zapisu (bez parsowania JSON dla ważnych nagłówków). Koszt I/O przy listowaniu.
- L11 (nowa) Gdy zapis nagłówka się nie uda, store_save zwraca DTO z etykietą, a lista pokazuje etykietę pustą (nagłówek usunięty; etykiety nie ma skąd wziąć). Zapis treści pozostaje nienaruszony.
- L12 (nowa) Limit etykiety 120 znaków (LABEL_MAX_CHARS): decyzja Operatora, web nie ma limitu; zmiana wymaga decyzji.

RUNDY: 4/5. Zużyte: runda 1 (DECISION_REQUIRED), runda 2 (obrona Evaluatora), runda 3 (Operator i obrona), runda 4 (ten raport). Ostatni werdykt: Evaluator r3 PASS-WITH-NOTES (19-evaluator-r3.md); ustalenia Final Control r3 przyjęte w dispatchu r4. Decyzja wymagana: brak (D1, D2, D3 rozstrzygnięte w 21-dispatch-r4.md).

NASTĘPNY KROK: Evaluator na SHA kodu 95180c012889c21c8935a2524a52bedf7ad0b829 (i na SHA tego raportu), potem Final Control. Integracja dopiero po Final Control. READY_FOR_DEPLOY nie wystawiam.

DEPLOY/PUSH: NIE WYKONANO
