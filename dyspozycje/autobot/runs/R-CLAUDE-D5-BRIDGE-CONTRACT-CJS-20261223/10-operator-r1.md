# 10-operator-r1 — R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRIDGE-CONTRACT-CJS-20261223
GOAL: tests/bridge_contract.cjs zielony na aktualnym kodzie i nadal wykrywa naruszenie kontraktu mostu: brak lub usuniecie engine_command oraz niezatwierdzona nowa komenda.
RUNDA: 1/5 (dispatch 00-dispatch.md, BAZA acf85d14e, gałąź claude-wip/d5-bridge-cjs, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bridge-cjs)

## ZMIANY/COMMIT

Commit: `4d6a62126af29bcb89c1ba3eab439ae832806344` (gałąź claude-wip/d5-bridge-cjs, worktree tematu; bez push, bez merge, bez PR).

Allowlista: `tests/bridge_contract.cjs`, `.github/workflows/bridge-contract.yml` (nowy plik). Poza allowlistą nie zmieniono nic: bez `src-tauri/src`, bez `rust-port/engine`, bez `gra/`, bez `rust-engine.yml`, bez `frontend-v2.yml`.

Commit dodano konkretnymi plikami (bez `git add -A`). Raport 10-operator-r1.md pozostaje nieśledzony (celowo: zawiera SHA commita).

Uwaga do trailerów: dispatch podaje `Co-Authored-By: Claude <noreply@anthropic.com>`. Zastosowano linie z reminder o atrybucji systemu (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS`), bo reminder ma pierwszeństwo przed tekstem dispatchu.

Zakres zmian:
1. `tests/bridge_contract.cjs`, lista komend (K1):
   - Asercja linii 86 (`generate_handler![engine_command]`) zastąpiona porównaniem pełnego zbioru komend z jawną listą `EXPECTED_TAURI_HANDLERS` (8 pozycji, łącznie z `settings::get_language_setting` i `settings::set_language_setting`). Kolejność bez znaczenia (sort), duplikaty wychodzą jako różnica.
   - Ta sama lista jest odczytywana z asercji `handlers` w `rust-port/engine/tests/bridge_contract.rs`. Rozjazd obu list czerwieni test.
   - Negatywne kontrole w pamięci uruchamiane przy każdym przebiegu (K2): usunięcie `engine_command`, dodanie `unknown_probe`, usunięcie `engine_command` z listy Rust. Każda kontrola musi rzucić oczekiwany błąd (`assert.throws` z komunikatem), inaczej test czerwieni.
2. Test Rust: `rustc --test tests/bridge_contract.rs` (ścieżka nieistniejąca od przeniesienia pliku do `rust-port/engine/tests/`, a `#[path = "../src/bridge.rs"]` i tak nie rozwiązywało się) zastąpiony przez `cargo test --locked --test bridge_contract` w manifeście engine. Usunięto krok `playable_slice --no-run` i funkcję `artifact()`, bo były potrzebne tylko do rustc.
3. Probe powłoki Tauri (K2):
   - Probe kopiuje cały `src-tauri` (Cargo.toml, Cargo.lock, build.rs, moduły, frontend-v2 bez node_modules/dist/target) i dodaje cechę `test` do `tauri`. Stary probe składał `lib.rs` w pustym crate, który przestał się kompilować (E0583 `render_payload`/`settings`, E0432 `civ_view_model`/`civ_client`).
   - Probe używa `Cargo.lock` z `src-tauri` (bez tego `--offline` nie rozwiązuje wycofanych z indeksu wersji pin-project-lite 0.2.16/0.2.17).
   - Mutacja rejestracji: zamiast usuwania nieistniejącej już linii `invoke_handler(...)` usuwa `engine_command,` z aktualnego bloku `generate_handler!` w lib.rs. Wymagane jest, by wyjście zawierało nazwę testu `registered_command_returns_and_emits_through_mock_shell`.
   - Mutacja publiczna (E0255/duplicate definitions) i mutacja zdarzenia (`app.emit`) bez zmian; cargo dostaje `--locked` i filtr `-- bridge_shell_integration`.
   - Sonda używa `AddPlayer` z id 77 zamiast 7 (patrz K3).
4. `.github/workflows/bridge-contract.yml` (K4): nowy workflow, wyzwalacze `push`/`pull_request` na `tests/bridge_contract.cjs`, `tests/frontend_contract.cjs`, `src-tauri/**`, `rust-port/engine/**`, `rust-port/view-model/**` i sam plik workflow. Kroki: checkout, Node 22, apt (pakiety Tauri jak w tauri-gpu3d.yml), stable Rust, `cargo fetch --locked` dla engine i src-tauri, `node tests/bridge_contract.cjs`, kontrola `git status --porcelain` (pusto). Timeout 45 min. actionlint OK.

## PRZED (pomiar na BAZIE, przed zmianami)

- P1. `node tests/bridge_contract.cjs` na bazie, bez zmian: exit 1, w 0,07 s real (0,02 s user). Błąd na linii 86: `expected /generate_handler!\[engine_command\]/` (lib.rs rejestruje 8 komend). Log: `/tmp/claude-0/s/978716030049/scratchpad/bridge-cjs-logs/before.log`.
- P2. Ta sama baza z obejściem linii 86 (kopia testu, tylko ta linia zmieniona): asercje statyczne i frontendowe przechodzą (linie 88-102 i 104-285 w kopii), `cargo test --test playable_slice --no-run` kończy się po 2 min 38 s, po czym krok rustc pada: `couldn't read .../tests/../src/bridge.rs` (exit 1). Czas: 159,6 s real, 341,5 s user. Log: `bridge-cjs-logs/probe-line86-bypass.log`.
- P3. Probe powłoki na bazie (kopia z samym lib.rs, po naprawie lock): błędy kompilacji E0583 (`render_payload`, `settings`), E0432 (`civ_view_model`, `civ_client`), E0433 (`settings::*_language_setting` w `generate_handler!`). Czyli probe nie kompilował się od wejścia modułów powłoki; żadna z jego mutacji nie została wykonana.
- P4. Kto uruchamia test: nikt. Brak workflow, brak wpisu w package.json; `grep` po repo wskazuje tylko na sam plik i dokumenty w `dyspozycje/`. Rust-owa część kontraktu (`rust-port/engine/tests/bridge_contract.rs`) jest w `rust-engine.yml` (`cargo test --locked --all-targets`), ale ten workflow nie wyzwala się na `src-tauri/**`, więc zmiana tylko w lib.rs nie uruchamia testu kontraktu w CI. Od przeniesienia pliku (R-RUSTPORT-P4-371-T0-BRIDGE-CONTRACT-ROOT) harness był martwy i nieuruchamialny.

## PO (pomiar końcowy, commit 4d6a62126)

- Końcowy przebieg pełnego harnessu (`bridge-cjs-logs/after-final.log`): exit 0; `tauri shell behavioral probe: PASS (registration/event mutation controls)`; `bridge contract tests: PASS`.
- Czas (ten sam host, 4 rdzenie, obciążenie 8-11, inne tematy równolegle, cold build, każdy przebieg z nowym katalogiem target): real 1137,5 s (18 min 57 s), user 1086,2 s, sys 48,1 s.
  - test engine `bridge_contract` (cargo, cold): 34 passed, 47,9 s wykonania testu, plus kompilacja;
  - kontrakt frontendu (`frontend_contract.cjs`): PASS;
  - probe powłoki: `Finished test profile ... in 9m 36s` (kompilacja tauri z `-j 1`), test sondy 1 passed.
- Przebiegi pośrednie (kontrola dowodów): after-run3 (przed poprawką id 77) pokazał czerwień sondy `engine_rejected: player 7 already exists`; after-run4 i after-final zielone.
- Mutacje statyczne na kopiach plików (osobne drzewa, tylko odczyt plików testowych), wszystkie czerwone w pierwszej asercji listy komend, czas < 1 s każda:
  - M1 (usunięty `engine_command` z lib.rs): `AssertionError: Tauri handler list differs from EXPECTED_TAURI_HANDLERS`, exit 1;
  - M2 (dodana `unknown_probe` do lib.rs): ta sama asercja, exit 1;
  - M3 (bez `"engine_command"` w `rust-port/engine/tests/bridge_contract.rs`): `rust bridge_contract.rs handler list differs from EXPECTED_TAURI_HANDLERS`, exit 1.
- Mutacje cargo (probe), wykonane w końcowym przebiegu; skrypt wymaga ich czerwieni: usunięcie `engine_command` z rejestracji daje nieudany test `registered_command_returns_and_emits_through_mock_shell` (asercja nazwy w wyjściu), mutacja publiczna daje E0255/duplicate definitions/__cmd__engine_command, mutacja zdarzenia daje niezerowy exit. Wyjście tych przebiegów jest przechwycone przez `runExpectedFailure`, więc w logu ich nie widać; dowodem jest exit 0 skryptu, który sam sprawdza te warunki.
- Czystość repo po teście: `git status --porcelain` po przebiegu pokazuje tylko pliki commita i (przed commitem) dwa pliki zmienione; brak `.target` w worktree; katalog tymczasowy TMPDIR pusty (sprzątanie działa; probe i Cargo.lock engine nietknięte).
- Bramki: `node --check` OK; `actionlint -no-color` (wszystkie workflow) OK; `node tools/cargo-locked-check.mjs`: workflow=8, komend-cargo=35, Cargo.lock=7, naruszeń=0; `git diff --check` OK.

## Kryteria końca

- K1 (lista komend, jedno źródło lub zgodność): SPEŁNIONE. Pełna lista w obu plikach, porównanie posortowane, duplikaty i rozjazd czerwienią (M1, M2, M3).
- K2 (mutacja z okolic linii 273 dostosowana do obecnego lib.rs i czerwieni; usunięty engine_command; nieznana komenda): SPEŁNIONE. Mutacja rejestracji przepisana na aktualny blok `generate_handler!`; `engine_command` i `unknown_probe` czerwienią (M1, M2 i cargo). Nieznana komenda na poziomie cargo nie została dodana osobno (dodanie jej wymagałoby funkcji, która nie istnieje); statyczna kontrola M2 i kontrola w pamięci to pokrywają.
- K3 (pozostałe asercje bez osłabienia): SPEŁNIONE. Żadna asercja frontendowa, shellowa, eventowa ani Rust nie została osłabiona. Jedyna zmiana wejścia testu: id gracza w sondzie 7 → 77, uzasadnienie niżej.
- K4 (test w CI, wyzwalacze, czas): ZROBIONE, ALE CZAS > 10 min. Patrz NASTĘPNY KROK (propozycja podziału).
- K5 (sprzątanie, brak zmian w repo): SPEŁNIONE (patrz PO).
- K6 (przebieg CI na gałęzi): NIE WYKONANO (agenci nie pushują i nie uruchamiają CI).

## Ustalenia do decyzji orkiestratora (bez zmiany kodu poza allowlistą)

1. Gracz 7 (K3): `PlayableGame::new(StartGameParams::default())` tworzy stan z graczem 7, więc `AddPlayer { id: 7 }` jest poprawnie odrzucane przez `PlayableGame::add_player` (`rust-port/engine/src/domain/playable.rs:1844`: `DuplicatePlayer`). Komunikat `player 7 already exists` pochodzi z kodu, nie z testu. Stara sonda zakładała pusty stan. Zmieniono id na 77 (ten sam wybór, co w `bridge.rs`, test `add_player_leaves_mock_state_untouched_when_the_game_rejects_it`). Commit, który dodał gracza 7 do domyślnego scenariusza, NIE został zidentyfikowany: klon ma płytką historię (`33de3426a` nie ma rodziców, a `git log -S` trafia tylko w ten commit). Nie jest to błąd w kodzie silnika.
2. Czas CI: pełny harness cold to ok. 19 min (real). Podział proponowany (nie wdrożony, bo to decyzja orkiestratora):
   - job A (kontrakt): lista komend, negatywne kontrole, `cargo test --locked --test bridge_contract` (engine), kontrakt frontendu: ok. 4-5 min cold;
   - job B (probe powłoki): kompilacja tauri, ok. 13-14 min cold przy `-j 1`.
   Dodatkowo `-j 1` w probe jest głównym kosztem; `-j 2` (jak `CARGO_BUILD_JOBS: 2` w tauri-gpu3d.yml) to decyzja do potwierdzenia. Nie zmieniano, bo wartość była w harnessie przed tematem.
3. Ryzyko CI (niezweryfikowane na GitHub): probe i test engine działają z `--offline`. Workflow robi `cargo fetch --locked` dla obu manifestów, więc cache jest pełny; lokalnie działa. Jeśli runner zgłosi brak crate, pierwszym krokiem jest usunięcie `--offline` w harnessie.
4. `frontend_contract.cjs` był wołany tylko przez ten martwy harness; teraz jest w `bridge-contract.yml`.

## BLOKADY

Brak blokad technicznych. Nie uruchamiano natywnej aplikacji Tauri (zakaz), nie tworzono PR, nie pushowano, nie zmieniano `gra/`. Otwarte: K6 (CI na GitHub) i decyzja o podziale joba (pkt 2 wyżej).

## RUNDY

1/5. Kolejne rundy wymagane tylko, jeśli Evaluator zgłosi FAIL.

## NASTĘPNY KROK

Evaluator r1: przegląd commita `4d6a62126af29bcb89c1ba3eab439ae832806344` na gałęzi claude-wip/d5-bridge-cjs (diff `tests/bridge_contract.cjs` i nowy workflow), potwierdzenie mutacji M1-M3 i logów z `bridge-cjs-logs/`. Następnie orkiestrator decyduje o: (a) wypchnięciu gałęzi i przebiegu CI (K6, poza tym agentem), (b) podziale joba A/B i ewentualnie `-j 2`.

DEPLOY/PUSH: NIE WYKONANO
