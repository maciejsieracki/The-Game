# 12-obrona-r1 — R-CLAUDE-D5-OBOZY-PARYTET-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-OBOZY-PARYTET-20261231
GOAL: Poz. 152: rozmieszczenie i tick obozów barbarzyńców port vs web na seedach (wektory z pinu 07d2fbd72, game/barbarians.ts), różnice z plik:linia po obu stronach. Naprawa silnika poza zakresem.
ZMIANY/COMMIT: jeden commit obrony `cfb7518d1eb46baf4785e689e0c3c39452899ed5` na `claude-wip/d5-obozy`, rodzic `38ace77b1b` (commit Operatora; wersja poprawiona przez `--amend` po pierwszym zapisie, bo nie była jeszcze oceniana przez Final Control). Allowlista: `rust-port/engine/tests/**` oraz katalog runu. Pliki zmienione w tej rundzie:
- `rust-port/engine/tests/barbarian_camps_gen_web_vectors.mjs`: nowa grupa E (linie 264-283), przypadki tick na `rectTiles(seed, -5..5, mieszany teren)` dla pięciu seedów, po dwa warianty (bez tundry i z tundrą); obóz na lądzie w (0,0), gotowy do spawnu.
- `rust-port/engine/tests/fixtures/barbarian_camps_web_vectors_07d2fbd72.json`: wygenerowany ponownie tym samym generatorem (przed zmianą generator odtwarza commitowany fixture bajt w bajt; po zmianie dwa przebiegi identyczne, `cmp`).
- `rust-port/engine/tests/barbarian_camps_web_vectors.rs`: nowy test `tick_on_mixed_seeds_matches_web` (linia 286), komentarz i nowa asercja w `known_divergence_web_result_depends_on_insertion_order` (linie 336-358, patrz pkt 4 niżej), formatowanie rustfmt 1.100.1.
- Katalog runu: ten raport.
Nie zmieniono: `src/`, `gra/`, `WERSJE.md`, `Cargo.toml`, `suites/g06.rs` (bez zmian w tej rundzie).

## Odpowiedzi na zarzuty Evaluatora (runda 1)

1. PRZYJMUJĘ — K1 literalnie: tick na kilku seedach. Dowód poprawki:
   - Generator, grupa E: `barbarian_camps_gen_web_vectors.mjs:264-283`; pętla `for (const seed of SEEDS)` × `noTundra ∈ {true,false}` daje 10 przypadków `tick-mixed-seed-<seed>[-no-tundra]`, mapa `rectTiles(seed, -5, 5, -5, 5, false, noTundra)`, nie płaska.
   - Fixture: 17 → 27 przypadków (w commicie `38ace77b1b` jest 17 przypadków; raport Operatora podawał 14, to rozbieżność w raporcie, nie w danych). Wynik web dla przypadków mieszanych: spawn na pierścieniu 1, np. `tick-mixed-seed-42`: (1,0); `tick-mixed-seed-1`: (-1,0); pełne dane w JSON.
   - Test: `barbarian_camps_web_vectors.rs:286` `tick_on_mixed_seeds_matches_web` asertuje równość obozów i spawnów z webem dla wszystkich 10 przypadków. Wynik: `test result: ok. 10 passed` (filtr `barbarian_camps_web_vectors`, log `obozy-final-gates.log`).
   - Uczciwie: na tych mapach tick wybiera pierwszy wolny heks pierścienia 1 w stałej kolejności, więc seed wpływa głównie na teren. Przypadek pierścienia 2 na mieszanej mapie nie został dodany (pokryty na płaskiej mapie, D-2).

2. PRZYJMUJĘ — K3 clippy/fmt 1.100.1. Dowód (toolchain `1.100.1`, `cargo 1.100.1 (3acc79c0c 2026-11-05)`, prywatny CARGO_TARGET_DIR, CARGO_INCREMENTAL=0):
   - `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings`: EXIT=0, brak linii `warning`/`error`, `Finished dev profile`.
   - `cargo +1.100.1 fmt --check -- tests/barbarian_camps_web_vectors.rs`: EXIT=0.
   - `rustfmt +1.100.1 --edition 2021 --check tests/barbarian_camps_web_vectors.rs`: EXIT=0 (przed commitem poprawiono formatowanie jedną asercją `assert_eq!` w nowym teście).

3. PRZYJMUJĘ — brak wyniku bramki i18n w raporcie Operatora. Wynik tej rundy na commicie `cfb7518d1e`:
   - Komenda: `node tools/i18n/check-new-code-en.mjs --base b8c6bb409e --head HEAD`
   - Wynik: `new-code-en: 0 hit(s); 0 warning(s); 702 in-scope added line(s) in 3 file(s) checked; ... mode=error`, EXIT=0.

4. PRZYJMUJĘ — uwaga o kolejności wstawiania mapy (D-3) pozostaje jawnym otwartym ryzykiem; bez zmiany kodu. Dowód, że ryzyko jest konkretniejsze niż w raporcie Operatora:
   - Web generator mapy wstawia heksy w pętli `for (let r …) { for (let q …) {` — `gra/src/map/generator.ts:218-219` — a zapis `hexes[key] = {` jest w `generator.ts:267`. Realna kolejność wstawiania mapy generowanej przez grę to więc (r, q) rosnąco, czyli wariant `r-outer` (przypadek `spawn-no-tundra-seed-42-r-outer-insertion`), a NIE q-outer, na którym opierają się przypadki parity `spawn-mixed-*`, `spawn-no-tundra-*` i `spawn-with-existing-camp-*`.
   - Test `known_divergence_web_result_depends_on_insertion_order` (`barbarian_camps_web_vectors.rs:341-358`) dostał nową, ostatnią asercję: `assert_ne!(spawn_result(reversed), web(reversed))` z komunikatem „divergence fixed on the real game order”. Oznacza to: na realnej kolejności gry port nie zgadza się z webem (seed 42, bez tundry). Pin czerwienieje po naprawie.
   - Nadal nieverified: czy snapshot mapy (`gra/src/map/mapSnapshot.ts:320`, odtwarzanie z tablic) zachowuje kolejność (r, q); to jest sprawdzenie dla tematu zapisu/mapy (D6), poza zakresem tego tematu.

## Testy i bramki tej rundy

- `node --check rust-port/engine/tests/barbarian_camps_gen_web_vectors.mjs`: OK.
- Generator przed zmianą: odtwarza commitowany fixture bajt w bajt (`cmp`). Po zmianie: dwa przebiegi identyczne (`cmp`), wyjście zapisane do fixture.
- `cargo test --locked --test suite_g06` (1.97.0): przed ostatnią edycją asercji pełna grupa `516 passed; 0 failed; 1 ignored` (poprzednio 515 + 1 nowy test). Po ostatniej edycji filtr `barbarian_camps_web_vectors`: `10 passed; 0 failed`.
- `cargo test --locked --test suite_guard` (1.97.0): `36 passed; 0 failed`.
- `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings`: EXIT=0 (po ostatniej edycji pliku testu, ta sama komenda).
- `cargo +1.100.1 fmt --check` i `rustfmt +1.100.1 --check` na pliku testu: EXIT=0.
- `python3 rust-port/engine/tests/suites/generate.py --check`: EXIT=0.
- `git diff --check b8c6bb409e HEAD`: OK.
- `tools/i18n/check-new-code-en.mjs` (patrz pkt 3): 0 trafień, EXIT=0.
- Mutacje: w tej rundzie NIE powtarzano mutacji. Czerwień na mutacjach z raportu Operatora (`src/domain/barbarians.rs:464` i `:540`) nie została ponownie zweryfikowana po zmianach w testach; nowy test tick na mieszanych mapach nie ma osobnej mutacji.
- Czas (maszyna współdzielona z innymi tematami, bez porównania z Operatorem): pierwszy `cargo test` filtra z pełną kompilacją 7m59s real / 11m20s user; clippy 1.100.1 z kompilacją 1m29s real (`Finished`); kolejne bramki po zmianach w testach to przebiegi inkrementalne bez pomiaru.
- `CARGO_TARGET_DIR` tematu (`.target`) usunięty po bramkach. `src-tauri/frontend-v2/node_modules` zostawiono w worktree tematu (instalacja `npm ci --ignore-scripts`).

## Rozbieżności (stan po rundzie, bez zmian w silniku)

- D-1 Tundra (Polarny): web `gra/src/game/barbarians.ts:781-783` (`isImpassableTerrain` = woda + Gory); port `rust-port/engine/src/domain/barbarians.rs:76-78` (`is_passable_land` wyklucza Tundra). Pin: `known_divergence_tundra_is_not_camp_terrain_in_port` (spawn, 5 seedów mieszanych). Tick z tundrą na mieszanych mapach w tej rundzie: zgodny (przypadki `tick-mixed-seed-*` bez wyjątków) — pin D-1 nie obejmuje ticku.
- D-2 Pierścień 2 przy zajętym pierścieniu 1: web `gra/src/game/barbarians.ts:1479-1507` (`freeAdjacentHex`, pierwszy wolny w kolejności sąsiadów; przypadek `tick-ring1-blocked-ring2-order`: spawn (2,0)); port `rust-port/engine/src/domain/barbarians.rs` `free_adjacent_land` (BTreeSet, najmniejsza współrzędna; spawn (-2,0)). Pin: `known_divergence_ring_two_spawn_choice`.
- D-3 Kolejność wstawiania mapy: patrz pkt 4. Realna kolejność gry to `r-outer` (`generator.ts:218-219`), port niezależny od kolejności (BTreeMap), pin: `known_divergence_web_result_depends_on_insertion_order`.
- D-4 Format id obozu (informacyjnie): web `bc_<seed>_<n>`, port `u64`; testy porównują pozycje i kolejność, nie id.

## Ograniczenia (uczciwie)

- Seedy to syntetyczne mapy (funkcja haszująca, 17×13 i 11×11), nie realne mapy gry; parity na realnej mapie nie jest sprawdzona.
- Tick z jednostkami embarked/morskimi wykluczony (port usuwa obozy morskie, R-LUDY-MORZA Q1=A); `freeAdjacentWaterHex` poza zakresem.
- Parity spawnu na realnej kolejności gry (r-outer) NIE zachodzi (D-3), więc parytet z pkt 4 dotyczy wyłącznie kolejności q-outer.

BLOKADY: brak blokad wykonania. Rozbieżności D-1..D-3 pozostają otwarte (naprawa silnika poza zakresem tematu, K2).

RUNDY: 2/10 (obrona rundy 1; do Evaluatora runda 2 z tym samym ID)

NASTĘPNY KROK: Evaluator (runda 2) weryfikuje commit `cfb7518d1e` (ponowne uruchomienie generatora i `cmp` z fixture, bramki z sekcji powyżej), potem Final Control. Decyzja o naprawie D-1/D-2/D-3 należy do osobnego tematu; ten temat nie integruje ani nie wystawia READY_FOR_DEPLOY.

DEPLOY/PUSH: NIE WYKONANO
