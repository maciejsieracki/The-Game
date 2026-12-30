STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
GOAL: Ocena rundy 4 (dispatch 21-dispatch-r4.md, raport Operatora 22-operator-r4.md) na commicie 7c36c5b7d5a0b5056a0ebb3a3d985ee99ce96836 (gałąź claude-wip/d3-sloty): zakres diffu względem bazy wip baa983346, kryteria końca 1-8 i dopisek 9, punkty 1-5 rundy 4, pomiary w świeżym worktree.
ZMIANY/COMMIT: ocenione 7c36c5b7d (raport Operatora), 95180c012 (kod rundy 4), 39476b29e (scalenie wip baa983346). Zakres tematu względem baa983346 (`git diff baa983346 HEAD`): allowlista dispatchu plus rozstrzygnięte w rundach 2-3 wyjątki (rust-port/engine/tests/bridge_contract.rs +6 nazw; src-tauri/Cargo.toml +icu_normalizer 2.3 i Cargo.lock; lib.rs tylko `mod save_slots;` i 6 rejestracji). Runda 4 dotknęła wyłącznie: src-tauri/src/save_slots.rs, src-tauri/src/save_slots_tests.rs, src-tauri/frontend-v2/src/controller/saveSlots.ts, src-tauri/frontend-v2/src/controller/saveSlots.test.mjs, locales/{pl,en}/ui-save-slots.ftl (+1 klucz każdy) i runs/ tematu. Poza zakresem nie zmieniono: gra/, rust-port/engine/src/**, main.ts, ui/**, gpu3d/**, WERSJE.md, playbook.json (potwierdzone `git diff --name-only`).
Worktree oceny: /tmp/claude-0/s/895838939024/scratchpad/kontrola/eval--ZAPISU-KOMENDY-20261224-r4 (detached, 7c36c5b7d), usunięty na końcu. Logi: /tmp/claude-0/s/895838939024/scratchpad/kontrola/r4-logs/.

KRYTERIA KOŃCA I DOPISKA (pomiar własny):
1. Komendy na katalogu tymczasowym, błędy nazwane: PASS (testy save_slots: 32/32 ok; permission_denied na dysku jako root nadal SKIPPED, L3 zgłoszone przez Operatora, mapowanie kodu testowane osobno).
2. Ucieczka ze ścieżki, zero skutku na dysku: PASS (test escape_attempts_touch_nothing_on_disk ok; w zakresie rundy 4 bez zmian).
3. Lista: kolejność, pomijanie `_`, stary/uszkodzony nagłówek: PASS (testy ok).
4. Wektory slugów z weba: PASS. Ponownie wygenerowałem plik: `node src-tauri/src/save_slots_slug_vectors.gen.mjs <git show 07d2fbd72:gra/src/game/save.ts>` daje bajt w bajt ten sam save_slots_slug_vectors.json (40 wektorów, pin 07d2fbd72). Funkcja webowa w generatorze jest wyciągana z pliku pinu, nie przepisana ręcznie.
5. Zapis → odczyt → load_game ten sam stan: PASS (engine_save_round_trips_through_the_slot_files ok; LoadGame przywraca stan, ponowny zapis daje ten sam tekst).
6. Usługa frontu (list, delete, allocate, błąd jako LocalizedError): PASS (node --test src/controller/saveSlots.test.mjs: 12/12). Atrapa mockCatalog zostaje.
7. Mutacje: walidacji slotu, zapisu atomowego, filtra `_` oraz nagłówka (H) i limitu etykiety (L) zgłoszone przez Operatora (nie powtarzałem w tej rundzie). Nowa w rundzie 4, walidacja czasu: wykonałem mutację `if valid` → `if true || valid` w worktree oceny; test invalid_label_or_time_is_refused_and_keeps_the_saved_slot ŚWIECIŁ NA CZERWONO (panic w save_slots_tests.rs:45); plik przywrócony (git checkout). PASS.
8. Diff lib.rs tylko moduł i rejestracja: PASS (`git diff baa983346 HEAD -- src-tauri/src/lib.rs`: +1 `mod save_slots;`, +6 nazw w liście generate_handler, bez komentarza wewnątrz makra).
9. (dopisek) Okno main, odmowa z battle-panels i map3d: PASS w praktyce, z odchyleniem od litery dopisku (patrz uwaga N5). Każda z 6 komend wywołuje ensure_main_window(window.label())? (test every_save_command_checks_the_calling_window ok); test battle_panels_refuses_save_commands_and_map3d_is_refused_by_the_command ok przy --features gpu3d (battle-panels: Refused dla wszystkich 6 komend, main/map3d: App; map3d odrzucany przez komendę).
Punkty rundy 4:
P1. write_save z label i savedAt, walidacja przed zapisem: PASS. checked_label (save_slots.rs:161, trim jak web save.ts:250-258, limit 120 znaków, znaki sterujące odrzucane), checked_saved_at (save_slots.rs:187, tylko format toISOString, kalendarz z rokiem przestępnym), błąd invalid_meta z kluczem err-save-slots-invalid-meta w pl i en. Oba sprawdzenia są przed write_atomic (store_save, save_slots.rs:~484-493). Front: write(slot, content, label) i savedAt z wstrzykniętego zegara (saveSlots.ts:187-190); web: main.ts:37183 zgodne.
P2. Brak lub uszkodzenie nagłówka → label i savedAt puste: PASS (missing_or_damaged_header_leaves_label_and_time_empty ok).
P3. Awaria między treścią a nagłówkiem: PASS (a_header_of_another_save_is_never_shown ok, oba warianty: stary nagłówek z innym skrótem i katalog w miejscu pliku tymczasowego nagłówka).
P4. End-to-end allocate → write → list → ponowne otwarcie: PASS (end_to_end_allocate_write_list_and_reopen ok). Uwaga: „ponowne otwarcie” to ponowne listowanie z tego samego katalogu, bez restartu procesu (Operator to podał).
P5. Bramki: zmierzone przeze mnie:
- cargo +1.100.1 fmt -- --check: exit 0.
- cargo +1.100.1 clippy --locked --all-targets -- -D warnings: exit 0.
- cargo +1.100.1 test --locked --lib save_slots: 32 passed, 0 failed (w tym gpu3d nie).
- cargo +1.100.1 test --locked --lib --features gpu3d save_slots: 33 passed, 0 failed (dodatkowo battle_panels...).
- cargo +1.88.0 check --locked (MSRV): exit 0.
- npm ci i npm run typecheck (tsc --noEmit) w src-tauri/frontend-v2 worktree oceny: exit 0.
- node --test src/controller/saveSlots.test.mjs: 12/12.
- node tools/bramki-przed-push.mjs (baza domyślna = merge-base z origin/rust-port-wip/civ3-claude-20261220 = baa983346): exit 0, Czerwone: -, Nie sprawdzono: -. Zielone: git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy. Długie bramki (--pelne) nie uruchamiane.
- Niezmierzone przeze mnie (zostają z raportu Operatora): pełny cargo test --lib (85), pełny node --test src i tools, harness:i18n, --features gpu3d poza save_slots.
- Remote: dispatch wymaga git fetch i merge-tree z origin/rust-port-wip/civ3-claude-20261220. Operator tego nie wykonał (użył lokalnego baa983346). Ja wykonałem git fetch: origin wip przesunął się z a9e147965 na c7d29efd3 (nie jest przodkiem HEAD). `git merge-tree --write-tree 7c36c5b7d origin/rust-port-wip/civ3-claude-20261220`: exit 0, bez konfliktów. Pliki tematu (save_slots*, lib.rs, Cargo.*, controller/saveSlots*, commands.ts, index.ts) nie są zmieniane między baa983346 a origin wip, więc bramki na bazie baa983346 pokrywają ten zakres.
- Kod-EN: w dodanych liniach kodu nie ma polskich znaków (sprawdzone grepem); „—” i „─” występują jako dane/ozdoby zgodnie z webem i istniejącym kodem; dane z i18n-allow oznaczone w generatorze.

TESTY: patrz punkt P5 i kryteria 1-9 powyżej. Wszystkie zmierzone wyniki zielone; jedna mutacja (czas) czerwona zgodnie z oczekiwaniem.

UWAGI (nie blokują, nie wymagają poprawki w tej rundzie):
N1 (nit) save_slots.rs, read_meta/store_save: nagłówek jest rozpoznawany po skrócie samej treści (content_hash). Gdy zapis jest bajt w bajt identyczny z poprzednim w tym samym slocie, a nagłówek nie został zaktualizowany (awaria między zapisami, np. zanik procesu), lista pokaże etykietę poprzedniego zapisu. Komentarz w store_save mówi „a header ... never shows another save's label” — to prawdziwe tylko dla różnej treści. Ewentualna poprawka: dołączyć label i savedAt do skrótu.
N2 (nit) save_slots.rs, remove_save: najpierw usuwany jest zapis, potem nagłówek. Gdy usunięcie nagłówka się nie uda, komenda zwraca io, mimo że zapis już zniknął. Do rozważenia: odwrotna kolejność albo ignorowanie błędu usunięcia nagłówka.
N3 (nit) saveSlots.ts:188: now().toISOString() dla nieprawidłowej daty rzuca RangeError poza mapowaniem LocalizedError. Dotyczy tylko wadliwego zegara, bez wpływu w produkcji.
N4 (wiedza) Operator wpisał limit etykiety 120 znaków jako własną decyzję w ramach „rozsądnego limitu” z dispatchu. Akceptowane; web nie ma limitu (L12 w raporcie).
N5 (odchylenie od litery dopisku) Dopisek 9 wskazuje guarded_commands. W kodzie guarded_commands (gpu3d/mod.rs:361) tylko przepuszcza komendy okna panelu; ochrona okna main jest w każdej z 6 komend (ensure_main_window), a test strukturalny plus test routingu panel_window pokrywają odmowę. Zgodne z rozstrzygnięciem D1 (wariant b) i nie wymaga zmiany.
N6 (znane, bez zmian) Allowlista: bridge_contract.rs, Cargo.toml/Cargo.lock (icu_normalizer 2.3, licencja Unicode-3.0) i lib.rs poza samą rejestracją były poza pierwotną allowlistą. Zaakceptowane w rundach 2-3 (19-evaluator-r3.md). Nie liczę ich jako nowej wady.
N7 (znane, bez zmian) L3: test permission_denied na dysku jako root jest SKIPPED; mapowanie kodu testowane osobno. Dotyczy kryterium 1 w zakresie „brak praw”.

RUNDY: 4/5. Zużyte: runda 1 (DECISION_REQUIRED), runda 2 (obrona Evaluatora), runda 3 (Operator i obrona), runda 4 (Operator, ta ocena). Ostatni werdykt: Evaluator r3 PASS-WITH-NOTES. Ta ocena: PASS-WITH-NOTES. Decyzja wymagana: brak.
NASTĘPNY KROK: Final Control na SHA 7c36c5b7d5a0b5056a0ebb3a3d985ee99ce96836 (kod 95180c012). Przy Final Control warto rozważyć N1 i N2 (drobne poprawki w save_slots.rs), jeśli orkiestrator uzna je za potrzebne przed integracją. Integracja dopiero po Final Control. READY_FOR_DEPLOY nie wystawiam.
DEPLOY/PUSH: NIE WYKONANO
