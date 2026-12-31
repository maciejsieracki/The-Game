STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224 (poz. 28, runda 6/10, Evaluator)
GOAL: plik danych limitów kreatora jest ujęty jak pozostałe pliki danych, pełne `cargo test --locked` w rust-port/engine jest zielone bez osłabiania asercji; cel tematu (limity par na mapach Malenki i Mały) nadal spełniony.

## ZMIANY/COMMIT

Oceniany commit: 51dab091fd14812438f2f1e63294322ab1fec2ac. Evaluator nie zmieniał kodu i nie commitował; własny worktree i katalogi tymczasowe usunięte (mutacje przywrócone kopią, `git status` czysty przed usunięciem).

Zakres rundy 6 (fb0a787a5..51dab091f): `rust-port/engine/src/data/loader.rs` (+51), `tests/data_compliance.rs`, `tests/data_loader.rs`, raport `30-operator-r6.md`. Mieści się w allowliście rundy 6. `tests/suites/**` bez zmian (generate.py --check zgodny). Cała gałąź wobec 93e2e7736 (merge-base z wip): 49 plików, silnik limitów, frontend i katalog runu z allowlisty poprzednich rund; brak gra/.

Ocena diffu:
- loader.rs: nowy typ i jeden wpis w `data_table!`. Dopisane są też typy (nie sam wiersz listy), ale tego wymaga wzorzec pozostałych plików (typowany probe i round-trip). `load_all` i `DATA_FILES` nie mają wywołań poza loaderem i testami, więc działanie gry się nie zmienia.
- Asercje: zmienione tylko liczby 29 -> 30 i nazwy testów; `WEB_JSON_FILE_COUNT` zostaje 29, port-only liczony osobno. Żadnego wyłączenia pliku z pokrycia ani `#[ignore]`. Licznik "23 files (N1 = N2 = 0)" w komentarzu przeliczony: 23 z 30.
- `origin/rust-port-wip/civ3-claude-20261220` poszedł dalej po 93e2e7736, ale bez zmian w engine/data, src/data i tests/data_*.

## TESTY (RUSTUP_TOOLCHAIN=1.100.1, własny CARGO_TARGET_DIR)

| Bramka | Wynik |
|---|---|
| `cargo test --locked --no-fail-fast` (pełny) | rc 0; 53 wiersze `test result`; 5875 passed, 0 failed, 8 ignored (zgodne z raportem Operatora) |
| `cargo clippy --locked --all-targets -- -D warnings` | kod 0 |
| `cargo fmt --check` | kod 0 |
| `tests/suites/generate.py --check` | zgodne |
| `p6_d4_new_game_limits_data/generate.py --check` | dane aktualne |
| KOD-EN (flagi z dispatchu) | 0 trafień, 28 ostrzeżeń |
| `git diff --check` (bca6aed28, 93e2e7736) | czysto |
| frontend: npm ci, `npm run check`, typecheck | kod 0 |
| frontend: wszystkie `*.test.mjs` | 831 testów, 826 pass, 0 fail, 5 skipped |
| `run-newgame-rust-path.mjs --pin-dir <git archive 07d2fbd72>` | exit 0; 33 przypadki, 0 niespełnionych |
| `run-newgame-current.mjs --no-png` | exit 0; oczekiwane=133, known_bug=6, nieoczekiwane=0, nieaktualne=0 |

Mutacje (`cargo test --test suite_g01 data_`):

| Mutacja | Wynik |
|---|---|
| dodatkowe pole w new-game-limits.json | czerwone: 99 passed / 3 failed |
| zmieniona nazwa wymaganego pola `share` w jednym wierszu | czerwone: 99 / 3 |
| usunięty wpis z `data_table!` | czerwone: 98 / 4 |
| po przywróceniu | 102 passed / 0 failed |

## Kryteria końca

| Kryterium | Pomiar w tej rundzie | Wynik |
|---|---|---|
| 1 tabela ze skryptu, test z CSV | generate.py --check; `d4_limits_json_measurement_matches_csv`, `d4_limits_table_matches_generator` ok | spełnione |
| 2 reguła w silniku, most addytywny | `p6_d4_wizard_limits` ok, pełny przebieg zielony | spełnione |
| 3 wszystkie oferowane pary z zapasem | `d4_limits_every_offered_pair_has_margin` ok | spełnione |
| 4 pozostałe rozmiary i typy bez zmian | `d4_limits_outside_measurement_menu_unchanged` ok | spełnione |
| 5 test frontendu | wszystkie *.test.mjs zielone | spełnione |
| 6 Malenki, wyspy, 20% | odczyt DOM (jsdom, atrapa silnika): cywilizacje [2,3], domyślnie 3; miasta-państwa [3,4] | spełnione (wariant "albo") |
| 7 harness web vs port | 0 nieoczekiwanych; baza bez nowych wpisów | spełnione |
| 8 mutacje czerwienią testy | 3 mutacje limitów zmierzone w rundach 2-5, kod limitów od tej pory bez zmian; w tej rundzie nie powtarzane (powtórzone tylko mutacje zakresu rundy 6 powyżej) | spełnione wg wcześniejszych rund |

## Uwagi (nie wymagają Obrony)

- `NewGameLimitsCell` w loaderze powtarza kształt `domain::new_game_limits::MeasuredCell`. Rozjazd pól wymaganych łapie probe (`deny_unknown_fields`); uzasadnienie Operatora (Serialize, allowlista) przyjęte.
- W `data_compliance.rs` ok. :404 komentarz "Pozostale 22 struktury maja wylacznie Deserialize" był nieaktualny już przed tą rundą; poza zakresem.

BLOKADY: brak
RUNDY: 6/10
NASTĘPNY KROK: Final Control rundy 6
DEPLOY/PUSH: NIE WYKONANO
