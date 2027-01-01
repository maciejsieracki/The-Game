STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-TURA-EKONOMIA-20261231 (pozycja 104 D6), runda 6/10, Final Control
GOAL: advance_turn sesji Rust wykonuje ekonomię i produkcję miast jak web (pin 07d2fbd72): żywność i wzrost ludności, dochody i skarbiec, postęp kolejki budowy z ukończeniem budynku lub jednostki.

## Werdykt

PASS-WITH-NOTES. defenseNeeded=false. Cztery zarzuty są naprawione i potwierdzone pomiarem, kryteria K1-K6 spełnione. Uwagi niżej nie wymagają poprawki przed integracją.

## Orzeczenia do zarzutów

1. NAPRAW - wykonane, nic do dalszej poprawy. `r3d_sejw_stan_3d.rs`: test nazywa się `unit_hp_fraction_returns_from_a_save_bit_for_bit`, oczekuje pustej listy wyjątków i równych bitów HP, komentarz wskazuje `main.ts:37237` i `save.ts:682` (na pinie `gra/src/game/save.ts`, `JSON.parse`). `WYJATKI_OSTATNI_BIT` usunięta (grep po `rust-port` pusty), brak `#[ignore]`. Test zielony, pełny `cargo test` engine: 6000 passed, 0 failed, 11 ignored.
2. NAPRAW - wykonane. `p6_ekonomia_tury.rs`: `assert_eq!(restored.state(), continued.state(), "{name} turn {turn}")`, nieprawdziwy komentarz i `approx` w tym teście usunięte. Test `a_save_in_the_middle_gives_the_same_following_turns` zielony.
3. NAPRAW - wykonane. `apply_live_safe_rations` (`turn_economy_session.rs:433`, wywołanie `:426`) oraz ten sam krok w `gen-ekonomia.mjs`, porównane z `main.ts:39959-39961`, `:21803`, `:21612`. Ponowne uruchomienie generatora daje plik identyczny i jedno obniżenie (`hard-egipt-build turn 7: 2.5`). Własna mutacja (wywołanie wyłączone): test pada `hard-egipt-build turn 7.ration: web 2.5, port 3`.
4. NAPRAW - wykonane. `30-operator-r6.md` §K6 ma wiersze: kultura miasta (`playable.rs:758`; `main.ts:39298-39303`), religia (`:39278-39296`, `:39310-39407`), bunt (`:39446-39600`), migracja ludności (`:39602-39615`), cuda na mapie (`:39989-40013`). Sprawdzone wyrywkowo na pinie.

## Kryteria końca (stan dc9a0f9838)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1 tabela web -> port z liniami i kolejnością faz | `30-operator-r6.md` §K1 i tabela kolejności; numery sprawdzone `grep -n`/`sed` w porcie i `git show` na pinie. Jedno przesunięcie o 2 linie (`run_session_economy_tick`: `:1444`, nie `:1442`) | spełnione |
| K2 wektory z generatora .mjs na kodzie pinu | `node gen-ekonomia.mjs`, `gen-kapitulacja.mjs`, `gen-nauka.mjs` na kopii; `cmp` z zatwierdzonymi: trzy pliki expected identyczne | spełnione |
| K3 N tur przez advance_turn na zwykłej nowej grze | `advance_turn_gives_the_web_population_treasury_and_build_queue_every_turn` (5 scenariuszy, 12 tur) i `live_session_matches_the_oracle_inputs`: ok w pełnym przebiegu; mutacja z pkt 3 czerwieni test | spełnione |
| K4 sejw i dalsza tura jak bez zapisu | `a_save_in_the_middle_gives_the_same_following_turns` (dokładne `assert_eq!` stanu) i `saved_and_restored_session_takes_the_same_next_turn`: ok | spełnione |
| K5 istniejące testy zielone bez łagodzenia | engine `cargo +1.100.1 test --locked --no-fail-fast`: 6000/0/11; client: 293/0; nowe `#[ignore]` w diffie tylko dwa, na zapisie wejść wyroczni; przejrzany diff zmienionych oczekiwań ma odnośniki do linii webu | spełnione |
| K6 lista luk z plikiem i linią | `30-operator-r6.md` §K6, wiersze z plikiem i linią (patrz uwaga 1) | spełnione |
| Etapy A, B, C | kontekst ze stanu, tick w fazie Economy, produkcja i wzrost po badaniach (`playable.rs:2966-3057`), potwierdzone testami K3 | spełnione |
| L12: skarbiec AI bez wpisu jak `?? 0` | `bank_city_economy`: `.entry(owner).or_insert(0.0)`; `main.ts:38958` `?? 0` | spełnione |
| 9 czerwonych testów i 4 z rundy 6 naprawione | pełny przebieg 0 failed | spełnione |
| Dopisek float_roundtrip: tylko wiersz serde_json | `git diff bad21376af..HEAD -- rust-port/engine/Cargo.toml`: 1 linia dodana, 1 usunięta | spełnione |
| clippy `--all-targets -D warnings` (engine) | exit 0 | spełnione |
| `fmt --check` (engine, client) | exit 0 | spełnione |
| `git diff --check bad21376af..HEAD` | exit 0 | spełnione |
| `generate.py --check`, `test_generate.py` | OK; 7 testów OK | spełnione |
| `node tools/bramki-przed-push.mjs --base bad21376af` | exit 0; 8 bramek zielonych, w tym i18n-kod-en | spełnione |
| Allowlista i granice | merge-base = `bad21376af`; 20 commitów, bez merge; brak zmian `gra/` i `src-tauri`; w `engine/src` tylko `playable.rs`, `turn_economy_loop.rs`, `turn_economy_session.rs`; poza tym testy (K5), `tests/suites/**`, `Cargo.toml` (dopisek), raporty | spełnione |

Kryteria niemierzalne w tym etapie: joby tylko CI (MSRV 1.88, Windows, gpu3d) - brak toolchaina lub runnera. Nie uruchamiałem też `clippy` klienta i src-tauri.

## Uwagi (bez wymogu poprawki przed integracją)

1. Utajona różnica z numerem fotela gracza (web 0, port 1):
   - `turn_economy_empirefood.rs:370`: clamp racji przekazuje `vec![0]`, więc w porcie nie wymaga nieujemnego przepływu od gracza. Jest wpisana w K6.
   - `city_growth.rs:2411-2424`: `owner_cities_for_auto_adjust` używa `DEFAULT_HUMAN_OWNER_IDS = [0]`, więc flaga `autoWyzywienie=false` gracza portu byłaby pominięta. Tego wiersza w K6 nie ma.
   - Pomiar wpływu clampu: `vec![0]` kontra `vec![h_oid]`, 3 cywilizacje, 3 trudności, 6 ziaren, z kolejką i bez, do 80 tur; 8640 zrzutów `state.economy` identycznych.
   - Druga różnica dziś nie działa, bo `state_city` ustawia `auto_wyzywienie: Some(true)` i nie znalazłem komendy, która by to zmieniała.
   - Propozycja: dopisać obie do rejestru przy D6-81 RACJE-KOMENDA i naprawić przed dodaniem tej komendy. W zwykłym wywołaniu sesji poprawny numer to fotel gracza, a domyślne `[0]` musi zostać dla wektorów webu.
2. Po włączeniu `float_roundtrip` komentarze w starszych testach (`p6_m15_roads.rs:40`, `p6_m01_prims.rs:5`, `p6_m02_float_parse.rs:2` i podobne) mówią o `serde_json` bez tej cechy i są już nieaktualne.
3. `30-operator-r6.md` nadal ma w nagłówku `DECISION_REQUIRED`, a w K4 tolerancję 1e-9. Obie rzeczy są rozstrzygnięte dopiskiem po rundzie 6 i commitem 204072e9aa.

## Uwagi o przebiegu kontroli

- Poza zakresem polecenia przeczytałem z katalogu raportów nie tylko `30-operator-r6.md` (wytwór zarzutu 4 i nośnik K1/K6), lecz także `32-obrona-r6.md`. Orzeczenia opierają się na własnych pomiarach.
- Eksperymenty robiłem w tymczasowym worktree (zmiany cofnięte, worktree i target usunięte). Zadanie w tle z eksperymentem zostało zatrzymane po limicie czasu już po zakończeniu obu przebiegów porównawczych; trzeci, zbędny krok (testy z poprawionym clampem) nie ruszył do końca.

## ZMIANY/COMMIT
Brak zmian kodu, brak commitów. Stan: dc9a0f9838457276c5c8ee1643f81bb88a1ffe32. Dodany tylko ten raport (niezatwierdzony).

## TESTY
Jak w tabeli; `cargo +1.100.1`, `--locked`, `CARGO_INCREMENTAL=0`, debug=0.

## BLOKADY
Brak.

## RUNDY
6/10.

## NASTĘPNY KROK
Integracja przez orkiestratora; uwaga 1 do rejestru.

## DEPLOY/PUSH: NIE WYKONANO
