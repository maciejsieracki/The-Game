STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D6-PODZIAL-HANDLU-STAN-20270101 (D6-105)
GOAL: Final Control rundy 3/10 na stanie 34b3edea30970b97c1f7935fc3ab235ac36279a1 (gałąź claude-wip/d6-handel): K1-K4 z dispatchu i dopisków rund, rozstrzygnięcie zarzutów (brak), zakres = allowlista.
ZMIANY/COMMIT: Final Control nie zmieniał kodu i nie commitował. Stan zbadany w świeżym worktree --detach 34b3edea30 (/tmp/claude-0/s/681008379446/scratchpad/fc-IAL-HANDLU-STAN-20270101-r3), usunięty po zakończeniu. merge-base(HEAD, 1e1dcfc23f) = 1e1dcfc23f; zakres: 26 plików, wszystkie w allowliście (rust-port/engine/src/domain/{playable,turn_economy_loop,turn_economy_session}.rs; rust-port/engine/tests/p6_ekonomia_session.rs, p6_ekonomia_tury.rs, p6_ekonomia_vectors/*; katalog runu). Zero zmian w gra/, zero zmian w mapgen/render_frame, Cargo.toml nietknięty. `git status` czysty.
TESTY: (szczegóły w tabeli K1-K4 poniżej)
  - cargo test --locked --test suite_g08 p6_ekonomia_session:: -> 7 passed.
  - cargo test --locked --test suite_g01 p6_ekonomia_tury:: -> 3 passed, 1 ignored (dump_ekonomia_inputs, ignore z założenia).
  - cargo test --lib podzial_handlu_stan -> 3 passed.
  - cargo test --locked --all-targets --no-fail-fast -> EXIT=0, 52 bloki "test result", 0 FAILED (w tym bridge_contract). Log: /tmp/claude-0/s/681008379446/scratchpad/fc-r3-logs/all-targets-2.txt
  - cargo clippy --locked --all-targets -- -D warnings -> RC=0, 0 ostrzeżeń.
  - node tools/bramki-przed-push.mjs --base origin/rust-port-wip/civ3-claude-20261220 --cel-cargo <.target> -> RC=0; zielone: git-diff-check, i18n-kod-en, ignorowane-testy, bridge-contract-engine, engine-grupy-testy, engine-inputs-clippy. Długie bramki NIE URUCHOMIONO (zgodnie z trybem domyślnym). Log: /tmp/claude-0/s/681008379446/scratchpad/fc-r3-logs/bramki-quick-r3.txt
  - cargo test --locked --test suite_slow -> przerwany limitem 590 s (RC=124); jedyny widoczny FAILED: p6_d4_start_city_names::session_start_city_names_match_web (czerwony także na bazie wg dopisku r2, poza K4). Reszta suite_slow NIE zmierzona.
BLOKADY: brak blokad wykonania. Luka merytoryczna opisana w K1 (punkt L-1).
RUNDY: 3/10
NASTĘPNY KROK: Obrona rundy 4 (tylko dokument): dopisać do tabeli K1 jawną lukę L-1 albo uzasadnić jej poza-zakres z odniesieniem do dispatchu; ponownie FC po tej zmianie. Kod bez zmian.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty
Brak zarzutów do rozstrzygnięcia, brak odpowiedzi. Nic do orzekania NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## K1 - tabela web -> port (pin 07d2fbd72)
Katalogu raportów rund nie czytałem (zgodnie z zapisem zadania); tabelę zbudowałem z kodu na pinie i w worktree.

| Pole / miejsce czytające | Web (pin 07d2fbd72) | Port (34b3edea30) | Wynik |
|---|---|---|---|
| ownerDefaultPodzialHandlu (imperium) - stan | main.ts:6215-6230 (init), 27101-27104, 29754-29755, 30906 (zapis) | playable.rs:1101 `owner_default_podzial_handlu` (stan sesji, domyślnie brak wpisu) | spełnione |
| Odczyt: tura, resolve | turn-economy.ts:1039 (resolveCityPodzialHandlu), 2037 (previewCityEconomy), 2673 (advanceCityEconomy) | turn_economy_loop.rs:772, 1399 (resolve), 1531-1535 (tick nadpisuje def_handlu ze stanu) | spełnione |
| Odczyt: nauka per miasto | turn-economy.ts (ta sama ścieżka) | turn_economy_loop.rs:1322-1325 (city_science_by_city, ze stanu) | spełnione |
| City.podzialHandluOverride | cities.ts:891; zapis main.ts:30915-30920 | state.rs:2105; playable.rs:1106 przez PlayableCityPodzialHandlu.podzial_override (turn_economy_session.rs) | spełnione |
| City.podzialHandlu | cities.ts:893; zapis main.ts:30901 | state.rs:2106; playable.rs:1106 `city_podzial_handlu` | spełnione |
| Kolejność resolve (override > imperium > miasto > fallback) | empire-handel-split.ts:21-35 | turn_economy_loop.rs:330-346 (ta sama kolejność) | spełnione |
| Override on bez podziału = domyślny | cities.ts:706-711 (ensureCityPodzialDefaults) | turn_economy_session.rs apply_to: (true, None) -> default_podzial_handlu() | spełnione (przy wczytaniu; zgodne z web) |
| Stary zapis bez pól | migrateHandelSplitOnLoad empire-handel-split.ts:40-80, main.ts:11020 | brak migracji; brak pól = domyślne (K3) | spełnione w zakresie K3; migracja zapisów web = luka jawna z dopisku r2 |
| Komendy mostu (zapis suwaka, toggle) | main.ts:30889-30921, 9490-9497 | brak | poza zakresem (D3) wg dopisku r2 |
| Panel miasta | main.ts:6487, 30883 | brak | poza zakresem (D2) wg dopisku r2 |
| Podgląd | turn-economy.ts:1909 (previewCityEconomy) | nie badane osobno | poza zakresem wg dopisku r2 |
| AI allocation | ai.ts:7605-7650 | brak zmian | poza zakresem (D6-2/3) wg dopisku r2 |
| L-1 (NIEUJAWNIONA W DISPATCHU): luksus jako czytnik podziału w szczęściu | society-breakdown.ts:762 (`podzialLuksus(input.podzialHandlu)`, "Niskie podatki"); order lane: efektywny podział per miasto | order_effects_lane.rs:372-374 (`podzial_procent_luksus`), :672; konstruktory OrderLaneCtx w repo tylko w testach (p6_order_lane.rs:1105, client/tests/bunt_oblezenie_silnik.rs:496); turn_economy_inputs_native.rs:352 dostaje ctx od wołającego. Plan P6-ECON-TICK-ORDER-LANE.md:68 mówi o użyciu resolve_city_podzial_handlu. | niespełnione: czytnik nie jest zasilany ze stanu D6-105; nie jest to regresja tego commita (stan bazy taki sam), ale K1 wymaga luk jawnych, a ta nie figuruje w dopisku r2 |

## K2 - tura ekonomii ze stanu, porównanie z webem
- Wektory (ekonomia-expected.json, pin 07d2fbd72, 12 tur na scenariusz): obecne scenariusze default-build, split-empire-changed, split-city-on, split-city-off. Trzy wymagane przypadki są pokryte.
- cargo test --locked --test suite_g01 p6_ekonomia_tury:: -> live_session_matches_the_oracle_inputs ok, a_save_in_the_middle_gives_the_same_following_turns ok, advance_turn_gives_the_web_population_treasury_and_build_queue_every_turn ok.
- Testy czerwienieją przed zmianą: bazowy commit 1e1dcfc23f nie ma pól stanu (git grep `owner_default_podzial_handlu` w playable.rs: 0 trafień), więc testy nie kompilują się na bazie. Czerwień z konstrukcji; nie uruchamiałem na bazie.
- Nie regenerowałem ekonomia-expected.json (gen-ekonomia.mjs wymaga esbuild i node_modules): porównanie z wektorami to pomiar testu Rust na zapisanych wektorach, nie ponowny przebieg webu.
- Werdykt K2: spełnione (w zakresie pomiaru opisanym wyżej).

## K3 - zapis i wczytanie
- cargo test --locked --test suite_g08 p6_ekonomia_session:: -> 7 ok, w tym old_save_without_podzial_fields_loads_with_defaults_and_saves_byte_for_byte, podzial_in_the_save_reaches_the_tick_through_load_json, saved_and_restored_session_takes_the_same_next_turn.
- Werdykt K3: spełnione.

## K4 - testy, clippy, bridge_contract, szybkie bramki
- Pełne testy silnika (--all-targets, bez fail-fast): EXIT=0, 0 FAILED.
- bridge_contract: w przebiegu all-targets ok; bramka bridge-contract-engine ZIELONA.
- Clippy -D warnings: RC=0.
- Szybkie bramki z --base origin/rust-port-wip/civ3-claude-20261220: RC=0, wszystkie uruchomione zielone.
- suite_slow: niedokończone (limit 590 s). Zaobserwowany FAILED p6_d4_start_city_names::session_start_city_names_match_web, wyłączony z K4 zgodnie z dopiskiem r2. Pozostałe testy slow NIE zmierzone.
- Werdykt K4: spełnione z wyłączeniem suite_slow (nie zmierzone w całości).

## Ustalenia do naprawy (dla Obrony, bez zmiany kodu)
1. K1: dopisać do tabeli jawną lukę L-1 (czytnik luksusu w szczęściu / order lane, nie zasilany ze stanu D6-105; konstruktor OrderLaneCtx poza testami nieobecny w repo), z odniesieniem do pinu (society-breakdown.ts:762) i do portu (order_effects_lane.rs:374, 672), albo uzasadnić jej poza-zakres z odniesieniem do dispatchu. Bez tego K1 nie jest w pełni spełnione.
2. (Notatka) suite_slow: jeśli integracja wymaga pełnego przebiegu, uruchomić go poza limitem 590 s; obecny pomiar obejmuje tylko pierwszą część.

## Orzeczenie
PASS-WITH-NOTES. Kod realizuje to, co deklaruje: resolver 1:1 z webem (kolejność i wartości), stan wpięty w turę i odczyt nauki, K2-K3 zmierzone testami, K4 zielone poza suite_slow. Jedna wada dokumentacyjna (luka L-1 nie jest jawna w K1) wymaga poprawki w kolejnej rundzie, stąd defenseNeeded=true.
