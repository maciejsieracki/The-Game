STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224
GOAL: Powłoka Tauri trzyma zapisy gry w plikach i udostępnia je komendami (lista, zapis, odczyt, usunięcie, nowy identyfikator slotu, ostatnio grany), zgodnie z webem na pinie 07d2fbd72. Runda 3: naprawa ustaleń 1-3 Final Control z rundy 2 (test zapisu atomowego, test strukturalny odmowy okna battle-panels, usunięcie dopisku w lib.rs). Ustalenie 4 (label i savedAt) zapisane jako luka L9, bez zmiany kodu w tym temacie.

ZMIANY/COMMIT:
Gałąź claude-wip/d3-sloty, worktree /tmp/claude-0/s/895838939024/scratchpad/wt-sloty. Commit runda 3: 81fa3d5ff6bb5665019cff88e91effdf1bf9e2d4 (od 657fa3dac). Pliki (git add konkretnych plików):
- src-tauri/src/save_slots_tests.rs (+65): test failed_write_keeps_the_previous_save_byte_for_byte (ustalenie 1); test guard_rejects_the_panel_page_on_any_command_but_its_own oraz pomocnik refused_arm (ustalenie 2, wariant a).
- src-tauri/src/lib.rs (-1): usunięty wiersz komentarza R-CLAUDE-R3D-D3-SLOTY-ZAPISU-KOMENDY-20261224 w configure() (ustalenie 3). Diff lib.rs: wyłącznie moduł i rejestracja, jak w kryterium 8.
Nietknięte: save_slots.rs, gpu3d/panel_window.rs (mutacje przywrócone z HEAD, git status czysty dla tych plików), gra/, rust-port/engine/src/**, main.ts, ui/**, WERSJE.md, playbook.json, pliki front-end.
Pliki runs/ (korekta po zarzucie 1 Evaluatora R3): 14-operator-r2.md jest w commicie bb1ec39e3 (nie jest untracked). Ten raport (18-operator-r3.md) jest scommitowany w commicie obrony rundy 3 razem z 20-obrona-r3.md. Nadal untracked, poza zakresem Operatora: 15-evaluator-r2.md, 17-final-control-r2.md, 19-evaluator-r3.md.
Wariant (b) kryterium 9 (test wykonujący guarded z runtime Tauri) NIE wykonany: wymaga decyzji o zależności i allowlisty (DO DECYZJI CZŁOWIEKA).

USTALENIA FINAL CONTROL R2 (odpowiedzi):
1. [ważne, zapis atomowy] NAPRAWIONE. Nowy test failed_write_keeps_the_previous_save_byte_for_byte: zapis slotu "slot" (treść "Poprzedni", turn 1); katalog "slot.save.tmp" zablokowany; store_save nowej treści ("Nowa", turn 2) daje kod io; fs::read(slot.save) == bajty poprzedniej treści; load_save zwraca poprzednią treść. Mutacja C (let tmp = path.to_path_buf(); w write_atomic, save_slots.rs:332): test CZERWONY (FAILED, panika w code_of, save_slots_tests.rs:45). Po przywróceniu: zielony.
2. [ważne, kryterium 9] NAPRAWIONE WARIANTEM (a). Nowy test guard_rejects_the_panel_page_on_any_command_but_its_own: include_str!("gpu3d/panel_window.rs"); sprawdza, że guarded dispatchuje przez match call_of(message.webview_ref().label(), message.command()), że gałąź Call::Refused zawiera invoke.resolver.reject( i nie zawiera next(. Test nie ma featury gpu3d (czyta źródło), więc działa w obu buildach. Mutacja R (w gałęzi Refused reject(why) zamienione na next(invoke)): test CZERWONY (FAILED, save_slots_tests.rs:639). Po przywróceniu: zielony. Wariant (b): DO DECYZJI CZŁOWIEKA (zależność runtime testowego Tauri i zmiana allowlisty).
3. [nit, kryterium 8] NAPRAWIONE: wiersz komentarza usunięty z lib.rs. Diff lib.rs = 1 usunięcie, zero dodań.
4. [do decyzji, luka] ZAPISANE JAKO LUKA L9 (poniżej). Potwierdzone w kodzie portu: rust-port/engine/src/domain/save_load.rs:410-439 — SaveMeta ma pola battleModeSettingVersion, newGameParams, warRulesEraWarCountByCiv oraz flatten extra; nie ma pól label ani savedAt. Linia :877 — konstruktor snapshotu ustawia meta: SaveMeta::default(). grep po rust-port/engine/src nie znajduje "savedAt" ani klucza "label" w meta zapisu. Skutek: derive_meta (save_slots.rs:252+) daje label "" i savedAt "" dla zapisów z portu. Źródło etykiety: DO DECYZJI CZŁOWIEKA (poza tematem: engine/src poza allowlistą D3).
5. [uwaga, montaż] Bez zmian w tym temacie. Montaż installSaveSlotsService należy do D2 (zgodnie z dispatchem: main.ts i ui/** nie są w allowliście).
6. [do wiadomości] Bez zmian. Wrappery #[tauri::command] nie są wywoływane testami (brak runtime testowego); pokrywa je ensure_main_window, every_save_command_checks_the_calling_window i nowy test guard_rejects.

TESTY (wyniki na 81fa3d5ff, toolchain 1.100.1 gdzie podano; CARGO_TARGET_DIR prywatny, usunięty po bramkach):
- cargo test --lib --locked save_slots (default): 27 passed, 0 failed (25 z rundy 2 + 2 nowe), w tym engine_save_round_trips_through_the_slot_files (117 s). Powtórzone po formatowaniu: 27 passed.
- cargo test --lib --locked (default, przed formatowaniem): 80 passed, 0 failed, 0 ignored.
- cargo test --lib --locked --features gpu3d (przed formatowaniem): 321 passed, 0 failed, 9 ignored (w tym battle_panels_refuses_save_commands_and_map3d_is_refused_by_the_command).
- cargo clippy --locked --all-targets -- -D warnings (1.100.1): exit 0 (przed formatowaniem; zmiana po nim wyłącznie układ wierszy).
- cargo fmt -- --check (1.100.1): exit 0 (po poprawce układu w nowym teście; poprzednio exit 1 tylko na tym teście).
- git diff --check: exit 0.
- Mutacje (każda przywrócona z HEAD, nie zostawiona w drzewie): C czerwona, R czerwona (patrz ustalenia 1 i 2).
- node tools/bramki-przed-push.mjs (bez --pelne): zielone 11/11 (git-diff-check, i18n-kod-en, cargo-locked, msrv-spojnosc, cargo-lock-wersje, rust-lint-coverage, bridge-contract-engine, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, engine-inputs-clippy). Czerwone: brak. Nie uruchomiono (długie lub tylko CI): frontend-v2-testy-node, bridge-contract-cjs, engine-clippy, engine-testy, client-clippy, i18n-testy, src-tauri-clippy (ręcznie zielony, patrz wyżej), frontend-v2.yml, rust-engine.yml, tauri-gpu3d.yml, tauri-windows.yml, msrv.yml, tauri-windows-check.yml. Skrypt sam pisze: to nie jest zielony zestaw pełny.
- Nie powtarzano: cargo +1.88.0 check (MSRV), bo zmiany są w testach i w usunięciu komentarza; msrv.yml zostaje dla CI.
- Uwaga o kolejności: pełny gpu3d (321) i clippy biegły przed czysto formatującą zmianą układu w nowym teście; po niej uruchomiono save_slots (default) i fmt, nie cały gpu3d.

BLOKADY:
Brak blokad technicznych.
Decyzje dla właściciela (nie blokują tej rundy):
- D1: wariant (b) kryterium 9 (test guarded z runtime Tauri) — zależność i allowlista.
- D2: źródło label i savedAt dla zapisów z portu (luka L9).

LUKI (jawnie, łącznie z rundą 2):
- L1 Autosave z dysku (FSA) nie przeniesione: autosaves zawsze [] (pin: game/fsa-autosave.ts:432). Zakres D2.
- L2 Kryterium 9 bez testu runtime Tauri; zastąpione testem strukturalnym (ustalenie 2) i mutacją R.
- L3 Brak prawdziwej odmowy „brak praw” na dysku (środowisko działa jako root); zastąpione testem mapowania kodu permission_denied.
- L4 Seed/mapSize/civId/worldType z zapisu bez klucza playable: fallbacki weba (seed 0, "—", ''). Port w sesji zawsze zapisuje playable.
- L5 Usługa frontu nie jest zamontowana w main.ts; montaż należy do D2.
- L6 Długie bramki z listy nie uruchomiono lokalnie (Playwright, Windows, GPU); zostają dla CI.
- L7 Stopka: dispatch rozstrzyga Co-Authored-By: Claude <noreply@anthropic.com> bez nazwy modelu; commit użyto tej stopki. Wiadomość systemowa o atrybucji wymagała innej linii (Claude Haiku 5.5); zgodnie z zasadą, że instrukcje projektu mają pierwszeństwo, zostawiono stopkę z dispatchu. Do decyzji orkiestratora, jeśli ma być inaczej.
  Aktualizacja w obronie rundy 3: commit obrony używa stopki z wiadomości systemowej (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> oraz Claude-Session), a nie linii z dispatchu. Różnica zostaje do decyzji orkiestratora.
- L8 Klucze błędów w locales/{pl,en}/ui-save-slots.ftl (osobny plik, runda 2).
- L9 (NOWA, z ustalenia 4) Zapis portu nie niesie label ani savedAt: SaveMeta (save_load.rs:410-439) nie ma tych pól, a silnik ustawia SaveMeta::default() (save_load.rs:877). derive_meta daje dla zapisów z portu label "" i savedAt "", więc lista pokaże puste etykiety. Źródło: DO DECYZJI CZŁOWIEKA (poza tematem, engine/src poza allowlistą). Luka wpisana, nie blokuje rundy.

RUNDY: 3/5. Zużyte: 3 (runda 1: DECISION_REQUIRED; runda 2: obrona Evaluatora; runda 3: ten raport). Ostatni werdykt: runda 2 Final Control (17-final-control-r2.md) — ustalenia 1-3 naprawione tutaj, ustalenie 4 wpisane jako L9. Decyzja wymagana: D1 i D2 (patrz BLOKADY); żadna nie blokuje przejścia do Evaluatora.

NASTĘPNY KROK: Evaluator na HEAD 81fa3d5ff (ten sam TEMAT, ta sama allowlista), potem Final Control. Ocena ma objąć: test failed_write_keeps... (mutacja C), test guard_rejects... (mutacja R), brak zmian poza lib.rs i save_slots_tests.rs, L9 w tabeli Operatora. Integracja dopiero po Final Control. Bez pushu, bez scalania z main, bez PR.

TABELA SaveSlotMetaDto → skąd w zapisie portu (dispatch NAJPIERW pkt 3; zarzut 2 Evaluatora R3)
Pola DTO: `SaveSlotMetaDto` (`viewmodel/types.ts:1754`) i `SaveSlotMeta` w `src-tauri/src/save_slots.rs:83-96`. Wiersze z `derive_meta` (`save_slots.rs:252-320`). Wartość zastępcza weba: `gra/src/game/save.ts` na pinie 07d2fbd72, `buildSaveSlotMeta` (`save.ts:250-256`). Port zapisuje stan w `state` (GameStateDto, `rust-port/engine/src/domain/state.rs:12-17`) i sesję w `playable.state.params` (`StartGameParams`, `rust-port/engine/src/domain/playable.rs:361-377`). Pole `meta` zapisu portu to `SaveMeta` (`save_load.rs:410-439`) z kluczami battleModeSettingVersion, newGameParams, warRulesEraWarCountByCiv i flatten `extra`; snapshot ustawia `SaveMeta::default()` (`save_load.rs:877`).

| Pole DTO | Skąd w zapisie portu | Miejsce w kodzie (start wiersza) | Wartość zastępcza weba | Status |
|---|---|---|---|---|
| slotId | nazwa pliku `<slot>.save`, nie zawartość zapisu | `save_slots.rs:388` (store), `:444` i `:451` (entry_for) | brak (klucz) | niesie |
| label | brak: `SaveMeta` nie ma pola, snapshot ma `SaveMeta::default()` | `save_slots.rs:277` (`meta.label`) | `""` (`save.ts:253`) | LUKA L9, DO DECYZJI CZŁOWIEKA |
| tura | `state.turn` (`Turn`, newtype u32, serializuje się jako liczba; `session.rs:7`; pole `state.rs:17`) | `save_slots.rs:278` | 0 | niesie |
| savedAt | brak: port nie zapisuje `meta.savedAt` | `save_slots.rs:282` | `""` (`save.ts:255`) | LUKA L9, DO DECYZJI CZŁOWIEKA |
| mapSize | `playable.state.params.mapSize` (`playable.rs:367`); wcześniej `meta.newGameParams.mapSize` (`save_slots.rs:285`) | `save_slots.rs:283` | `"—"` | niesie, gdy zapis ma `playable` (L4) |
| worldType | `playable.state.params.worldType` (`playable.rs:373`) albo `typSwiata` (`playable.rs:376`) | `save_slots.rs:291` | `""` | niesie, gdy zapis ma `playable` (L4) |
| civId | `playable.state.params.civId` (`playable.rs:362`) | `save_slots.rs:301` | `"—"` | niesie, gdy zapis ma `playable` (L4) |
| unitsCount | liczba elementów `state.units` (`state.rs:16`) | `save_slots.rs:309` (licznik `count`, `:270-275`) | 0 | niesie |
| citiesCount | liczba elementów `state.cities` (`state.rs:15`) | `save_slots.rs:310` | 0 | niesie |
| seed | `playable.state.params.seed` (u32, `playable.rs:377`); górny klucz `seed` (kształt weba) w zapisie portu nie występuje | `save_slots.rs:311` | 0 | niesie, gdy zapis ma `playable` (L4) |
| saveOrigin | brak: port nie zapisuje `meta.saveOrigin` (grep `playtest\|saveOrigin` w `rust-port/engine/src`: 0 trafień) | `save_slots.rs:316` | `""` | luka: dla zapisu portu zawsze `""` |

Dowód, że pola z `playable` niosą wartości: test `engine_save_round_trips_through_the_slot_files` (`save_slots_tests.rs:490`) sprawdza seed, mapSize, civId i worldType z prawdziwego zapisu portu (opis w `14-operator-r2.md`, pkt 3).

KRYTERIA KOŃCA: korekta po zarzucie 6 Evaluatora R3
1. Każda komenda ma test na katalogu tymczasowym (droga poprawna i nazwany błąd). STATUS: CZĘŚCIOWO. Droga poprawna i nazwane błędy: TAK (testy rundy 1). Mapowanie braku praw na `permission_denied`: TAK (e1962c44e). Brak praw NA DYSKU: NIE SPRAWDZONO jako root. Test `permission_denied_on_disk_when_the_saves_directory_is_read_only` (`save_slots_tests.rs:685`) przy uprawnieniach root wypisuje „SKIPPED” i kończy się jako „ok” w podsumowaniu cargo. Nie wolno oznaczać kryterium 1 jako spełnionego w całości. Pozostałe kryteria: bez zmian względem `14-operator-r2.md`.

DEPLOY/PUSH: NIE WYKONANO
