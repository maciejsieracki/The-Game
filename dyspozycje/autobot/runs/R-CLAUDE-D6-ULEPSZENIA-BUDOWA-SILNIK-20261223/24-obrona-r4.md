STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223
GOAL: Odpowiedź na 5 zarzutów Evaluatora / Final Control (runda 4/5). Naprawiony zarzut 1 (K3: spójność doc i asercji testu zakończenia wycinki pod miastem), zarzut 5 (raport Operatora w commicie), dowód dla zarzutu 3 (mutacja, wynik PASSED). Zarzuty 2, 3 i 4 zostają do decyzji Final Control / właściciela, bez zmiany kodu.

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — wariant (b): test modeluje zakończenie wycinki w FAZIE AI, doc przepisany.
   - Zarzut trafny: doc testu cytował „bez zwrotu” z `finalizeCityFounding` (`main.ts:16172-16173`), a asercja wymaga plonu jednej tury. Te dwie rzeczy dotyczyły różnych przypadków.
   - Rozstrzygnięcie na pinie 07d2fbd72: `runWorldEndTurn` zaczyna się w `main.ts:38130`; tick wycinek (`main.ts:38710`) jest przed fazą AI (`main.ts:40305+`), a `foundCityAt` AI jest w `main.ts:42551`. Zatem miasto założone przez AI w turze zakłada się PO ticku tej tury: wycinka jeszcze istnieje w ticku i daje plon jednej tury. Zwrotu Pracy nie ma (asercja `praca_pool == pool_after_start`).
   - Rust: `CANONICAL_PHASE_ORDER` ma Economy przed Ai (`events.rs:25-35`), tick `tick_hex_clearing` (`playable.rs:3218`) sprawdza tylko właściciela, nie miasta. Miasto dołożone do stanu przed `advance_turn` (`playable.rs:4340`, `game.state.cities.push(founded)`) odpowiada zakładaniu w fazie AI.
   - Przypadek założenia PRZED tickiem to inna ścieżka: pierwsze miasto gracza, `found_first_city` wywołuje `end_clearings_under_cities()` od razu (`first_city.rs:146`), więc plonu nie ma. Ta ścieżka nie jest pokryta osobnym testem w tej rundzie (wskazana w doc, nie testowana).
   - Zmiany: `rust-port/engine/src/domain/playable.rs:4261-4277` (doc testu przepisany: przypadek = zakładanie w fazie AI, „bez zwrotu” odniesione do Pracy, plon tury do kolejności AI, zapis `turns_left` oznaczony WPROST). Zdanie „zgodne z webem” nie występuje w żadnym z plików tematu (`grep -rn "zgodne z webem" rust-port/engine/src/domain/playable.rs rust-port/engine/tests/p6_ulepszenia_budowa_r*.rs`: brak trafień). Asercje testu bez zmian.
   - Dowód: `cargo test --lib clearing_city_tests` — 3 passed, 0 failed (log: /tmp/claude-0/s/681008379446/scratchpad/d6-ulep-r4b/lib-clearing.log). Kod produkcyjny nie zmieniony, więc mutacja hooka `playable.rs:2452` z r4 Operatora (FAILED, panic „faza AI nie zakonczyla wycinki pod miastem”) pozostaje ważna i nie była ponawiana.

2. DO DECYZJI CZŁOWIEKA (decyzja Final Control: zostawić hook jako zgodność z webem albo zawęzić K3) — fakt potwierdzony, bez zmiany kodu.
   - Hook `playable.rs:2452` przy danych pinu (`wyrab.wycinka.tury = 1`, `gra/data/terrain-improvements.json`) nie ma czego zakończyć: wycinka wygasa w ticku Economy. Rust AI nie zakłada wycinek (w `ai_turn_exec.rs` nie ma ścieżki wycinki; web wycina las AI od razu, zob. K8 dispatchu), więc przy danych pinu hook jest osiągalny tylko przez zapis stanu wycinki z `turns_left >= 2`.
   - Zapis wprost, nazwany w dowodzie K3: `playable.rs:4319` (`.turns_left = 2;` w teście `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy`), opisany w doc testu (`playable.rs:4273-4277`) i w wierszu tabeli K3 w `rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs:24` („ZAPIS WPROST `turns_left = 2`”). Dodatkowo zapis miasta do stanu (`game.state.cities.push`) jest w tym samym teście jako odpowiednik zakładania przez AI.
   - Wybór: zostawić hook (zgodność z `finalizeCityFounding` dla miast AI) i odnotować go jako nieosiągalny w produkcyjnym przebiegu danych pinu, albo zawęzić K3 do stanów syntetycznych. Rozstrzyga FC.

3. DO DECYZJI CZŁOWIEKA (akceptacja zawężenia przez FC albo żądanie testu zmieniającego wynik ramki) — zawężenie jest w kodzie od r3, a w tej rundzie potwierdzone mutacją.
   - Zawężenie zdania: `rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs:934-940` (commit 149751b11). Test `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` dowodzi wejścia filtra `pending_undo_keys` (`render_frame.rs:1098`), nie wejścia kwalifikatora.
   - Mutacja M-B ponownie: `render_frame.rs:1559` `build_state.pending_undo_keys = Some(turn_keys.pending_undo_keys.clone());` zamienione na `Some(Vec::new())`, następnie `cargo test --test p6_ulepszenia_budowa_r2 c_klucze_wycinki` → `1 passed; 0 failed` (log: .../d6-ulep-r4b/mutB.log). Potwierdza zarzut: ten test nie wykrywa wejścia kwalifikatora.
   - Plik `render_frame.rs` przywrócony (`git checkout --`); `git status` nie pokazuje go jako zmienionego.
   - Test zmieniający wynik ramki nie został napisany w tej rundzie (poza zakresem poprawki zarzutu 1). Akceptacja zawężenia albo zlecenie testu: FC.

4. DO DECYZJI CZŁOWIEKA (decyzja właściciela) — lista nie zmieniona.
   - `src-tauri/frontend-v2/src/controller/bridgeTypes.typetest.ts:81-82` (`RUST_COMMAND_KINDS`, 22 wpisy) nadal bez `build_improvement` i `undo_improvement`; Rust ma 26 (`rust-port/engine/tests/bridge_contract.rs:34`).
   - Powód braku zmiany: K5 w brzmieniu dispatchu obejmuje typy komend frontu „wymagane przez ten test”, a ten test nie czyta listy frontu (wg Evaluatora). Dopisanie dwóch wpisów wykracza poza K5 (allowlista: „wyłącznie w zakresie K5”) i jest decyzją właściciela. Dopisanie nie zostało wykonane.

5. PRZYJMUJĘ — `22-operator-r4.md` dołączony do tego commita razem z raportem obrony (dispatch wymaga raportów rund w commicie). Commit zawiera tylko cztery pliki, dodawane po nazwie: `rust-port/engine/src/domain/playable.rs`, `rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs`, `dyspozycje/autobot/runs/R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223/22-operator-r4.md`, `dyspozycje/autobot/runs/R-CLAUDE-D6-ULEPSZENIA-BUDOWA-SILNIK-20261223/24-obrona-r4.md`. SHA commita: pole `commit` w StructuredOutput (w treści raportu nie podaję SHA własnego commita).

ZMIANY/COMMIT:
- Baza: b20f1ca0d10fe6c70a0bf7bcf493f6f6cd65abfa, gałąź claude-wip/d6-ulepszenia, worktree /tmp/claude-0/s/681008379446/scratchpad/d6-ulep.
- Kod produkcyjny: BEZ ZMIAN. Zmiany tylko w testach i dokumentacji:
  - `rust-port/engine/src/domain/playable.rs` (doc testu `zalozenie_miasta_na_wycince_konczy_ja_bez_zwrotu_pracy`, linie 4261-4277);
  - `rust-port/engine/tests/p6_ulepszenia_budowa_r2.rs` (wiersz tabeli K3 w `//!`, linia 24);
  - raporty: 22-operator-r4.md (dołączony, wcześniej nieśledzony) i 24-obrona-r4.md (ten plik).

TESTY (toolchain 1.97.0 domyślny, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, debug wyłączony):
- `cargo test --lib clearing_city_tests`: 3 passed, 0 failed, EXIT 0.
- `cargo test --test p6_ulepszenia_budowa_r1 --test p6_ulepszenia_budowa_r2 --test bridge_contract`: wszystkie binarki passed, 0 failed (34, 4, 37 testów), EXIT 0 (log: .../d6-ulep-r4b/integ-base.log).
- Mutacja M-B (zob. zarzut 3): `c_klucze_wycinki_i_cofniecia_docieraja_do_ramki_przez_most` 1 passed (wynik PASSED, potwierdza zarzut).
- `cargo clippy --all-targets -- -D warnings`: EXIT 0 (log: .../d6-ulep-r4b/clippy.log).
- `cargo fmt --check` na `playable.rs` i `p6_ulepszenia_budowa_r2.rs`: EXIT 0.
- `git diff --check`: czysto.
- NIE uruchomiono ponownie pełnego `cargo test --no-fail-fast` ani toolchainu 1.100.1: zmiana to wyłącznie komentarze dokumentacyjne w kodzie testowym, a pełny przebieg Operatora (4875 passed, 0 failed, 2 ignored, EXIT 0, log: .../d6-ulep-fix/full.log) dotyczył kodu bez zmian. Brak pełnej bramki na tym commicie: do decyzji FC, czy wymagać jej przed Evaluatorem.
- Katalog `.target` (CARGO_TARGET_DIR w worktree) usunięty po bramkach. Worktree tematu nie usunięto.
- Front (`frontend-v2`) nie dotknięty; natywna aplikacja Tauri nie uruchamiana.

BLOKADY: brak blokad technicznych. Do rozstrzygnięcia przez decyzję: zarzut 2 (status hooka `playable.rs:2452` / zakres K3), zarzut 3 (akceptacja zawężenia dowodu wejścia kwalifikatora), zarzut 4 (lista typów komend frontu poza K5).

RUNDY: 4/5 (obrona r4). Po limicie 5 rund: LIMIT-5-EXCEEDED. Ta runda jest ostatnią dozwoloną bez decyzji o limicie.

NASTĘPNY KROK: Evaluator r4 na tym samym ID i gałęzi (commit z pola `commit`), następnie Final Control r4 z decyzjami 2, 3 i 4 oraz z pytaniem o pełną bramkę na tym commicie. Integracja i READY_FOR_DEPLOY wyłącznie przez orkiestratora.

DEPLOY/PUSH: NIE WYKONANO
