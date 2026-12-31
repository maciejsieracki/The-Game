STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
GOAL: W kreatorze nowej gry na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary „cywilizacje × miasta-państwa”, która w pomiarze mieści się na mniej niż 90% map; na pozostałych rozmiarach i typach wybór jest taki jak w webie.
ZMIANY/COMMIT: Stan oceniany: d5da0eb67 (gałąź claude-wip/d4-limity-kreatora). FC nie zmienia kodu i nie commituje. Zapisany jest tylko ten raport (untracked, w worktree tematu).
RUNDY: 4/5 (ta runda: FC; po ewentualnym FAIL została 1 runda).
NASTĘPNY KROK: Kierownik działu: pełny `tools/bramki-przed-push.mjs --pelne` po dołączeniu aktualnego wip (poza zakresem FC), następnie push -fc przez kierownika działu, następnie integracja orkiestratora. FC nie integruje.
DEPLOY/PUSH: NIE WYKONANO

## 1. Zarzuty i odpowiedzi
- Zarzuty do rozstrzygnięcia: brak. Odpowiedzi na zarzuty: brak (nie były potrzebne). Orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA nie wystawiam, bo nie ma zarzutów.
- Katalogu raportów poprzednich rund nie czytałem (zgodnie z dispatchem).

## 2. Weryfikacja stanu repo
- Świeży worktree: `/tmp/claude-0/s/130721666475/scratchpad/wf-limity/fc-LIMITY-KREATORA-20261224-r4` (detached d5da0eb67), usunięty po ocenie.
- Przodkowie: baza b2ef3f4547f9 jest przodkiem d5da0eb67; wip 037c0e9ee (runda 2) i db5ed1e49 (runda 4) też są przodkami.
- Zakres rundy 4 względem db5ed1e49: 38 plików. Wszystkie w allowliście rund 1–4: `rust-port/engine/{data/new-game-limits.json, src/bridge.rs, src/domain/mapgen/params.rs, src/domain/mod.rs, src/domain/new_game_limits.rs, tests/bridge_contract.rs, tests/p6_d4_new_game_limits.rs, tests/p6_d4_new_game_limits_data/generate.py, tests/suites/{README.md,g04..g12.rs}}`; `src-tauri/frontend-v2/{src/controller/newGameCatalog{.ts,.test.mjs}, src/controller/newGameQueries{.ts,.test.mjs}, src/main.ts, src/main.newgame-limits.test.mjs, src/newGameWizard.fixture.mjs, src/ui/newGameFlow.ts, tools/dom-harness/run-newgame-rust-path.mjs, tools/repin-ui3-manifest.json, tools/verify-repin-ui3-copies.test.mjs}`; `dyspozycje/autobot/runs/R-CLAUDE-D4-LIMITY-KREATORA-20261224/**`.
- `domain/mapgen/mod.rs` względem wip db5ed1e49: bez zmian (wpis przeniesiony). `domain/mapgen/new_game_limits.rs` nie istnieje. Brak nieaktualnych odwołań do starej ścieżki (grep).
- `gra/`: 0 zmienionych plików względem bazy. `git diff --check`: czysto. Drzewo po ocenie czyste.
- Zmiany spoza tematu obecne w gałęzi (D6-PRODUKCJA w bridge.rs, `player_production` w domain/mod.rs, `p6_d4_deposit_stats` w Cargo.toml, zmiany „catalog→catalogue” w komunikatach newGameQueries.ts, D5 i inne) pochodzą z wip i nie są oceniane.
- Lista modułów w `tests/suites/g*.rs`: żaden moduł z bazy nie zniknął (588 w bazie, 593 w HEAD; 5 nowych). Przesunięcia między grupami wynikają z generatora.
- Brak nowych `#[ignore]`. 4 ignorowane testy w suite_g04 (`p6_d4_civ_capacity::*`, `--release`) istniały w bazie.
- Brak osłabienia istniejących asercji w zakresie rundy 4. Jedyna zmiana asercji to liczby w komunikatach M4/M8 w `verify-repin-ui3-copies.test.mjs` (dopisek rundy 2).

## 3. Kryteria końca (K1) — pomiar na d5da0eb67

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Tabela z CSV przez skrypt; test porównuje z CSV i czerwieni się przy rozjeździe | `python3 tests/p6_d4_new_game_limits_data/generate.py --check` → „up to date”, rc 0. `d4_limits_json_measurement_matches_csv` (ok), `d4_limits_table_matches_generator` (ok). Rozjazd czerwieni przez `assert_eq!`; danych nie mutowano | spełnione |
| 2. Silnik liczy regułę; frontend pyta i pokazuje; most addytywny | Reguła w `src/domain/new_game_limits.rs`; frontend tylko czyta `newGameLimits` i stosuje `civTypesEffective` / `cityStatesEffective`. `bridge_contract::new_game_limits_request_is_additive_and_lowers_measured_menus` (ok); zapytanie bez pola nie ma `limits`; `suite_g06` 330 ok | spełnione |
| 3. Wszystkie oferowane pary 2 rozmiary × 2 typy × 7 udziałów ≥ 0,90 w CSV | `d4_limits_every_offered_pair_has_margin` (ok). Test wymaga pomiaru dokładnego dla każdej oferowanej pary (brak → panic), więc reguła 4 nie była potrzebna | spełnione |
| 4. Standardowy, Duży, Ogromny, Super Huge, Pangea, Ziemia: menu jak dziś | `d4_limits_outside_measurement_menu_unchanged` (ok, literały). Ścieżka cap=None zachowuje wszystkie trzy wartości triady (kod `menu_bundle_from_triple_capped`), czyli logika jak w bazie | spełnione |
| 5. Test frontendu na prawdziwym newGameFlow.ts (zmiana rozmiaru, typu, lądu, cywilizacji; prefs ponad limit; buildParams) | `src/main.newgame-limits.test.mjs`: 7/7 ok. Pełny przebieg `node --test` (84 pliki): 787 testów, 786 ok, 0 fail, 1 skip (`measurement: one refresh on the largest map`, „on demand”). Mutacje: patrz pkt 5 | spełnione (z uwagą N1) |
| 6. Harness DOM: Malenki, wyspy, 20% lądu, menu skrócone; odczyt w raporcie | `node tools/dom-harness/run-newgame-rust-path.mjs --pin-dir <gra z 07d2fbd72> --json …` → rc 0, 33 przypadki, 0 niespełnionych. Odczyt DOM: wyspy 20%: civ menu [2,3] (domyślny 3, było 2,3,5), miasta-państwa [3,4] (było 3,4,5). Kontynenty 20% po zmianie udziału: civ 5→3, miasta-państwa 3 | spełnione (wariant „albo”: jsdom ze stand-in providerem; zrzutu PNG nie ma, odczyt DOM w raporcie) |
| 7. Harness newgame web vs port: nowe różnice tylko z limitów, wpisane do `expected-newgame-diffs.json` | `npm run harness:newgame` (Chromium HeadlessChrome 159, pin 86d510c66): rc 0; oczekiwane 133, known_bug 6, nieoczekiwane 0, nieaktualne 0. Plik bazy niezmieniony względem wip | spełnione (z uwagą N6: harness nie ma scenariusza z limitami; brak nowych wpisów zgodny z dopiskiem rundy 2) |
| 8. ≥3 mutacje czerwienią testy; cofnięte kopią | R1 próg 0,90→0,50: rc 101, 2 FAIL (margin, table). R2 cs ignoruje liczbę cywilizacji (stała 2): rc 101, 3 FAIL. FE1 bez `landFractionPercent` w kluczu cache (main.ts): 1 FAIL. FE4 bez obniżenia prefs w `syncCivTypesOptions`: 5 FAIL. Każda mutacja cofnięta `git checkout`; `git status` czysty | spełnione |

Kryteria niemierzalne (wymienione osobno): MSRV 1.88 — nie zmierzono, bo toolchain 1.88 nie jest zainstalowany (dostępne: 1.100.1 i stable 1.97). Pełna bramka `--pelne` — poza zakresem FC (dopisek rundy 2 i 4).

Reguły z dispatchu (zastosowanie):
- Reguła 4 (para bez pomiaru): zaimplementowana; żadna oferowana para jej nie używa. Liczba użyć: 0.
- Reguła 6: Pangea i Ziemia — NIE_ZMIERZONO, bez limitu, menu jak w webie.
- Reguła 7: limity z pomiaru w epoce kamienia stosowane też w epokach innych (test `d4_limits_bronze_epoch_same_limits`). Zaznaczone jako wymagane w raporcie.

## 4. Punkty rundy 2 i rundy 4
- R2.1 (baseKey zawiera nowe pola, test na prawdziwym main.ts): kod `main.ts:268` zawiera `landFractionPercent` i `civTypesCount`; mutacja FE1 wykryta. Spełnione.
- R2.2 (domyślny udział lądu nowego typu, szybkie „Dalej”, prefs, powrót z błędu): testy „a world-type change takes the land share…”, „a fast Dalej empties the step…”, „a start that failed… sends the same limited pair again” — ok. Spełnione.
- R2.3 (mutacje frontendowe: prefs i cache key): FE4 i FE1 wykryte. Spełnione. Mutacje samego `buildParams` (N1) nie są wykrywane.
- R2.4 (KOD-EN 0 trafień): `check-new-code-en.mjs --mode error …--push` → `new-code-en: 0 hit(s)`, rc 0. 28 ostrzeżeń nieblokujących (N7).
- R2.5 (bramki na RUSTUP_TOOLCHAIN=1.100.1): patrz TESTY. Spełnione; wszystkie bramki z punktu 5 wykonano, nic niesprawdzonego.
- R4 (przeniesienie do domain/): plik `domain/new_game_limits.rs`, wpis `pub mod new_game_limits;` w `domain/mod.rs`, brak w `mapgen/mod.rs`. `p6_m00_skeleton.rs` i pliki planu P6-25 niezmienione względem wip db5ed1e49. `suite_g06` (zawiera p6_m00_skeleton) ok. Spełnione.
- R4 (bramki): pełne `suite_g04` i `suite_g06` (nie filtry), `bridge_contract`, `suite_guard`, `generate.py --check` (oba), `fmt`, `clippy --all-targets`, KOD-EN 0 trafień, `npm run check` i `main.newgame-limits.test.mjs`. Spełnione.
- R4 (uwagi przyjęte przez kierownika: 2, 3, 6): nie oceniane ponownie poza potwierdzeniem obecności rozwiązań (uwaga 2 = N1).

## 5. Mutacje (K1.8) — wyniki
| Mutacja | Plik | Wynik testów |
|---|---|---|
| R1: SHARE_THRESHOLD 0,90 → 0,50 | rust-port/engine/src/domain/new_game_limits.rs | rc 101, FAIL: `d4_limits_every_offered_pair_has_margin`, `d4_limits_table_matches_generator` |
| R2: city_states_max ignoruje liczbę cywilizacji | j.w. | rc 101, FAIL: 3 testy (w tym `d4_limits_value_over_cap_lowers_to_highest_allowed`) |
| FE1: klucz cache bez landFractionPercent | src-tauri/frontend-v2/src/main.ts:268 | 1 FAIL w `main.newgame-limits.test.mjs` |
| FE2: buildParams bez civTypesEffective | src-tauri/frontend-v2/src/ui/newGameFlow.ts:2354 | 0 FAIL (PRZEŻYŁA, patrz N1) |
| FE3: buildParams bez cityStatesEffective | newGameFlow.ts:2358 | 0 FAIL (PRZEŻYŁA, patrz N1) |
| FE4: brak clampu prefs w syncCivTypesOptions | newGameFlow.ts (clamped = prevNum) | 5 FAIL |
Wszystkie mutacje cofnięte. Przy każdej mutacji wykonano `git checkout -- <plik>`; drzewo czyste.

## 6. TESTY (dokładne wyniki, toolchain 1.100.1, CARGO_BUILD_JOBS=2, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty po bramkach)
- `cargo fmt --check`: rc 0.
- `cargo test --locked --test suite_g04`: 335 passed, 0 failed, 4 ignored (ignorowane: `p6_d4_civ_capacity::*`, istniały w bazie). Obejmuje `p6_d4_new_game_limits` i `p6_d4_genopts_session`.
- `cargo test --locked --test suite_g06`: 330 passed, 0 failed (obejmuje `p6_m00_skeleton`, `p6_m02_new_game`).
- `cargo test --locked --test bridge_contract`: 67 passed, 0 failed.
- `cargo test --locked --test suite_guard`: 7 passed, 0 failed.
- `cargo clippy --locked --all-targets -- -D warnings`: rc 0.
- `python3 rust-port/engine/tests/p6_d4_new_game_limits_data/generate.py --check`: up to date.
- `python3 rust-port/engine/tests/suites/generate.py --check`: „OK: grupy i Cargo.toml zgodne z generatorem”.
- `python3 rust-port/engine/tests/suites/test_generate.py`: 7 testów OK.
- Frontend (`npm ci` w worktree): rc 0. `npm run check`: rc 0. `npm run typecheck`: rc 0. `node --test` na wszystkich `src/**` i `tools/**` `*.test.mjs` (84 pliki): 787 testów, 786 ok, 0 fail, 1 skip (on demand).
- `tools/i18n/check-new-code-en.mjs --mode error …`: 0 trafień, 28 ostrzeżeń, rc 0.
- `run-newgame-rust-path.mjs` (pin 07d2fbd72 wyciągnięty przez `git archive` do katalogu scratch): rc 0, 33 przypadki, 0 niespełnionych.
- `npm run harness:newgame` (pin 86d510c66): rc 0; oczekiwane 133, known_bug 6 (wpisy Q27 z bazy), nieoczekiwane 0, nieaktualne 0.
- `git diff --check` względem bazy: czysto.

## 7. Uwagi (nie wymagają poprawki przed integracją; defenseNeeded = false)
- N1. `buildParams` (newGameFlow.ts:2354, 2358) stosuje `civTypesEffective` / `cityStatesEffective` jako dodatkową granicę. Usunięcie każdej z nich nie czerwieni testów (FE2, FE3). Linia jest zabezpieczeniem w głębi (uwaga 2 rundy 4, przyjęta przez kierownika). Kryterium 5 („buildParams wysyła wartość obniżoną”) jest spełnione przez menu, które już nie zawierają wartości ponad limit, a nie przez tę linię. Ryzyko: regresja w render-loopie pozostanie niewykryta przez te testy.
- N2. Okno wyścigu, nieodtworzone: `buildParams` łączy wartości z DOM z efektywnymi wartościami ostatniego snapshotu. Cap miast-państw jest liczony dla liczby cywilizacji ze snapshotu. Jeśli DOM obniży liczbę cywilizacji bez nowego snapshotu, para (k', c) nie jest bezpośrednio sprawdzona względem marginesu. Ścieżka jest zamknięta przez pętlę `render` (`MAX_QUERY_SNAPSHOT_ROUNDS`) i test „fast Dalej”. Nie odtwarzano; zapis do rozważenia przy następnej zmianie kreatora.
- N3. Reguła 4 (najbliższa para) jest zaimplementowana i zgodna z generatorem (tie-break: mniejsze k', potem c'), ale żadna oferowana para jej nie używa; nie ma testu wywołującego ją bezpośrednio poza tabelą.
- N4. Pole `limitedQueries: 0` w `run-newgame-rust-path.mjs` (`report.limitsScenario`) jest artefaktem: `newGameLimits` nie przechodzi przez wrapper `q()`. Dowodem są asercje wartości, nie to pole.
- N5. `params::typ_swiata_from_menu_label` dla nieznanej etykiety zwraca typ domyślny, więc żądanie z zniekształconą etykietą dostaje limity typu domyślnego. Frontend wysyła tylko poprawne etykiety; dotyczy wyłącznie zniekształconego żądania.
- N6. Harness `run-newgame-current` (web vs port) nie ma scenariusza z limitami. Różnica „web nie ma limitu, port ma” dla Malenki nie jest więc wpisana do `expected-newgame-diffs.json`. Zgodnie z dopiskiem rundy 2 brak wpisów jest poprawny; raport mówi to wprost.
- N7. KOD-EN: 28 ostrzeżeń (nie blokują), polskie słowa w identyfikatorach nowych linii, m.in. `Miast`/`miast` w `newGameWizard.fixture.mjs:106-107`, `newGameFlow.ts:2357`, `run-newgame-rust-path.mjs:344-345`, `ustaw` w `main.newgame-limits.test.mjs:17` i `run-newgame-rust-path.mjs:354`.
- N8. Zmiana słów „catalog→catalogue” i „civilization→civilisation” w komunikatach błędów `newGameQueries.ts` nie leży w zakresie rundy 4 (zakres względem db5ed1e49 jej nie obejmuje); pochodzi z wip. Nie wpływa na testy.
- N9. `tools/repin-ui3-manifest.json`: zaktualizowany wpis `newGameFlow.ts` (sha256, bytes, onlyPortCount 566→588). `verify-repin-ui3-copies` przechodzi w `npm run check`.
- N10. Nie uruchamiano pełnej bramki `--pelne` (zgodnie z dopiskiem rundy 2 i 4 — robi kierownik).

## 8. BLOKADY
Brak blokad do integracji. Niezmierzone: MSRV 1.88 (brak toolchaina). Harness rust-path nie jest w Chromium (wariant „albo”).

## 9. Ślady środowiska
- Usunięto: `.target` pod `wt-limity-kreatora` (po bramkach Rust), worktree FC. Pozostawiono logi w `/tmp/claude-0/s/130721666475/scratchpad/wf-limity/logs/`.
- Proces `cargo test --features gpu3d` (PID 24896) należy do innego tematu (wf-tereny) i nie został zatrzymany.
