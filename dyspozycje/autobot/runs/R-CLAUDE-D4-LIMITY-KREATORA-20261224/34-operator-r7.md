STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-LIMITY-KREATORA-20261224
GOAL: w kreatorze nowej gry na mapach Malenki i Mały (kontynenty i wyspy) nie da się wybrać ani uruchomić pary „cywilizacje × miasta-państwa”, która w pomiarze mieści się na mniej niż 90% map; na pozostałych rozmiarach i typach wybór jest jak w webie.
RUNDY: 7/10
DEPLOY/PUSH: NIE WYKONANO

## ZMIANY/COMMIT

Commit w gałęzi claude-wip/d4-limity-kreatora (SHA w polu wyniku).

Naprawa ustaleń Final Control rundy 6:
1. `src/domain/new_game_limits.rs`: `civ_types_max` liczony po sumie wartości z menu wszystkich epok (Malenki 2,3,4,5,6; Mały 3,4,5,6,7); nowe `offered_civ_opts` zastępuje `reference_civ_opts`. Jedna tabela dla wszystkich epok.
2. `generate.py`: ta sama reguła; `data/new-game-limits.json` przegenerowany. Pole `measurement` i `reference_menu_stone` bez zmian; schemat bez zmian. `city_states_max` w `table` ma teraz klucze dla wszystkich liczb cywilizacji.
3. Testy: `d4_limits_every_offered_pair_has_margin` przechodzi po epokach kamien, braz, zelazo i liczy regułę 4 niezależnie od silnika. Nowy test przez most `new_game_limits_cover_the_bronze_and_iron_menus` (`p6_d4_wizard_limits.rs`).

Skutki w tabeli (Kontynenty 20%): Malenki `civ_max` 4 -> 3, Mały brak limitu -> 6. Pozostałe `civ_max` bez zmian. Menu i limity epoki kamienia bez zmian (porównane dla wszystkich 28 wierszy starej i nowej tabeli).

Zmienione istniejące asercje (skutek wady):
- `d4_limits_bronze_epoch_same_limits`: `civ_types_max` Malenki 4 -> 3, menu brązu 3,4 (limit 4) -> 3 (limit 3); dodany Mały (limit 6, menu 4,5).
- `p6_d4_wizard_limits.rs`: `civTypesMax` 4 -> 3 (Malenki, Kontynenty 20%).
- `d4_limits_smallest_pair_always_has_margin`: tylko nazwa funkcji `offered_civ_opts` (minimum to samo).
- `d4_limits_every_offered_pair_has_margin`: dawniej para bez pomiaru dawała panikę („rule 4 is not covered”). Po objęciu brązu i żelaza takie pary są oferowane, więc test stosuje regułę 4 z dispatchu (kryterium 3), nadal wymaga >= 0,90 i pilnuje zamkniętego zbioru takich par.
- Komentarze w tym teście, w `main.newgame-limits.test.mjs` i w `run-newgame-rust-path.mjs` (w tym nazwa jednego sprawdzenia) poprawione do nowych limitów; asercje frontendu bez zmian.

Atrapy (`newGameWizard.fixture.mjs`, `run-newgame-rust-path.mjs`) czytają `civ_max` z tabeli i menu kamienia, więc nie wymagały zmian logiki.

## Pary bez pomiaru (reguła 4)

Oferowane (brąz i żelazo, 18 komórek); wynik wzięty z pary o większej liczbie:
- Malenki, para (4,5) z pomiaru (5,5): kontynenty 40% (0,95), 70% i 80% (1,0); wyspy 50% (0,90), 60%, 70%, 80% (0,95).
- Mały, para (5,6) z pomiaru (6,6): kontynenty 30% (0,95), 40-80% (1,0); wyspy 40% (0,95), 50-80% (1,0).

Komórek tych nie mierzono. Tam, gdzie para zastępcza nie spełnia 0,90, para bez pomiaru nie jest oferowana (zgodnie z regułą 4, ostrożnie).

## TESTY (RUSTUP_TOOLCHAIN=1.100.1)

- Przed poprawką (nowe asercje, stary kod): 147 passed, 3 failed, 4 ignored w przebiegu `suite_g04 d4_` (bronze, every_offered_pair, bridge civTypesMax).
- Po: pełny `cargo test --locked --no-fail-fast`: kod 0; 53 wiersze `test result`; 5876 passed, 0 failed, 8 ignored.
- `cargo clippy --locked --all-targets -- -D warnings`: kod 0. `cargo fmt --check`: 0.
- `tests/suites/generate.py --check`: zgodne; `p6_d4_new_game_limits_data/generate.py --check`: aktualne.
- Frontend: `npm ci`, `npm run check` 0, typecheck 0; wszystkie `*.test.mjs`: 831 testów, 826 pass, 0 fail, 5 skipped.
- `run-newgame-rust-path.mjs --pin-dir <git archive 07d2fbd72>`: exit 0, 33 przypadki, 0 niespełnionych.
- `run-newgame-current.mjs --no-png`: oczekiwane=133, known_bug=6, nieoczekiwane=0, nieaktualne=0.
- KOD-EN (flagi z dispatchu): 0 błędów. `git diff --check`: czysto.
- Mutacje (testy limitów, 10 testów; plik przywrócony kopią, `cmp` zgodne):
  - tylko epoka kamienia w sumie menu: 5 failed;
  - próg 0,90 -> 0,50: 5 failed.
  - Mutacji obniżania preferencji i klucza pamięci podręcznej nie powtarzano (kod bez zmian od poprzednich rund).

## Uwagi

- `bramki-przed-push --pelne` nie uruchamiano (należy do kierownika). Natywnej aplikacji Tauri nie uruchamiano (zakaz).
- `.target` usunięto raz, po ostatniej bramce cargo, nie po każdej.
- Do commita dołączono raporty Evaluatora i Final Control rundy 6 (były nieśledzone).

BLOKADY: brak
NASTĘPNY KROK: Evaluator, potem Final Control rundy 7.
