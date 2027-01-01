# 10-operator-r1 — R-CLAUDE-D5-OBOZY-PARYTET-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-OBOZY-PARYTET-20261231
GOAL: Poz. 152: rozmieszczenie i tick obozów barbarzyńców port vs web na seedach (wektory z pinu 07d2fbd72, game/barbarians.ts), różnice z plik:linia po obu stronach. Naprawa silnika poza zakresem.
ZMIANY/COMMIT: commit w worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-obozy` (gałąź `claude-wip/d5-obozy`), SHA podany w polu `commit` wyniku. Allowlista: `rust-port/engine/tests/**` oraz katalog runu. Pliki:
- `rust-port/engine/tests/barbarian_camps_gen_web_vectors.mjs` (nowy): generator wektorów; wyciąga przez AST z `git show 07d2fbd72:gra/src/game/barbarians.ts` funkcje `spawnCamps`, `tickCamps` i helpery (plus `hexDistance`, `keyOf`, `isWaterTerrain` z `gra/src/units/setup.ts`, `TerenBazowy` z `gra/src/types/hex.ts`), transpiluje i uruchamia w Node. Deterministyczny (dwa uruchomienia = identyczny JSON).
- `rust-port/engine/tests/fixtures/barbarian_camps_web_vectors_07d2fbd72.json` (nowy): wyjście generatora, pełne wejścia i wyjście web dla 14 przypadków.
- `rust-port/engine/tests/barbarian_camps_web_vectors.rs` (nowy): 9 testów (parity + pinowane rozbieżności), czyta fixture przez `include_str!`.
- `rust-port/engine/tests/suites/g06.rs` (zmieniony wyłącznie przez `tests/suites/generate.py`): rejestracja nowego pliku w grupie g06. `Cargo.toml` bez zmian (lista standalone się nie zmieniła).
- Ten raport.
Nie zmieniono: `src/` silnika, `gra/`, `WERSJE.md`, nic poza allowlistą. Tymczasowe mutacje w `src/domain/barbarians.rs` cofnięte kopią pliku, `cmp` potwierdza przywrócenie; `git status` po cofnięciu pokazuje tylko pliki tematu.

TESTY:
PRZED (worktree przed zmianami, `cargo test --locked` z prywatnym CARGO_TARGET_DIR): barbarian pliki nie mają własnych celów Cargo (`autotests = false`), są rejestrowane w grupach generowanych: suite_g08 (barbarian_land_phase_composition) 493 passed; suite_g11 (barbarian_session_map_projection) 348 passed, 4 ignored; suite_g12 (barbarian_raw_owner_boundary, barbarians) 390 passed; suite_guard 36 passed. Czas: real 9m51s, user 18m05s (cztery binarki razem, równolegle z innymi tematami).

PO: `suite_g06` 515 passed, 1 ignored (w tym 9 nowych testów `barbarian_camps_web_vectors::*`, wszystkie zielone); `suite_guard` 36 passed. Czas: real 6m53s, user 8m53s. suite_g08/g11/g12 po zmianie NIE uruchomiono ponownie: ich źródła są nietknięte, a jedyna zmiana w grupach to dopisanie pliku do g06 (potwierdzone `generate.py --check` OK).

Bramki statyczne:
- `python3 tests/suites/generate.py --check`: OK.
- `cargo clippy --locked --test suite_g06 -- -D warnings`: bez ostrzeżeń.
- `rustfmt --edition 2021 --check` na nowym pliku .rs: OK.
- `git diff --check`: OK.
- Generator: `node --check` OK, drugi przebieg identyczny (cmp).
- Polskie litery w nowych plikach: brak (grep). Pełny `tools/i18n/check-new-code-en.mjs` nie był uruchamiany (działa na commitach, a skrypt wymaga zatwierdzenia); nazwy i komentarze napisane po angielsku ręcznie.
- Mutacja 1: `src/domain/barbarians.rs:464` `candidate.distance(*other) < params.camp_spacing` → `<=`: CZERWONE 2 testy (`spawn_placement_matches_web_without_tundra_seeds`, `known_divergence_web_result_depends_on_insertion_order`).
- Mutacja 2: `src/domain/barbarians.rs:540` `saturating_sub(1)` → `saturating_sub(0)`: CZERWONY 1 test (`tick_cooldown_countdown_matches_web`).
- Nie sprawdzono MSRV 1.88 ani wersji narzędzi 1.100.1 (lokalnie cargo 1.97.0).

WYNIKI PORÓWNANIA (web @ 07d2fbd72 vs port, zweryfikowane testami):
Parity (zgodne):
- Rozmieszczenie spawnCamps bez tundry, 5 seedów (1, 42, 7777, 2654435769, 4000000000), mapa 17×13, dwa miasta: zgodne pozycje i kolejność.
- Rozmieszczenie z istniejącym obozem (seed 7777, bez tundry): zgodne.
- tickCamps: odliczanie cooldownu, spawn na pierścieniu 1, limit unitsPerCamp (cap trzyma cooldown 0), liczenie jednostek bez campId po promieniu: zgodne (pozycje obozów, cooldowny, spawny).
Rozbieżności (pinowane w testach `known_divergence_*`, każda z plik:linia):
D-1 Tundra (Polarny). Web `gra/src/game/barbarians.ts:781-783` `isImpassableTerrain` = woda + Gory, więc Polarny jest passable (kandydat obozu, pierścień spawnu). Port `rust-port/engine/src/domain/barbarians.rs:76-78` `Terrain::is_passable_land` wyklucza też Tundra, używane w `:441` (kandydaci), `:490`, `:508` (pierścienie), `:663`. Skutek: inna lista kandydatów zmienia tasowanie LCG, więc wynik spawnu różni się od web na każdym z 5 seedów mieszanych (test pinuje `assert_ne` dla każdego). Wpływ: wysoki dla parytetu na realnych mapach z biegunem.
D-2 Kolejność pierścienia 2 przy zajętym pierścieniu 1. Web `gra/src/game/barbarians.ts:1481` `freeAdjacentHex`: pierwszy wolny heks w kolejności pętli sąsiadów (sortowanie stabilne, wszystkie dystans 2). Port `rust-port/engine/src/domain/barbarians.rs:481-505` `free_adjacent_land`: `ring_two` to BTreeSet, wybór najmniejszej współrzędnej. Przykład (case `tick-ring1-blocked-ring2-order`, origin (0,0), sześć sąsiadów zajętych, płaska mapa): web spawn (2,0), port spawn (-2,0).
D-3 Zależność web od kolejności wstawiania mapy. Web `barbarians.ts:1053` `spawnCamps` tasuje `Object.keys(map.hexes)`; wynik zależy od kolejności wstawiania (seed 42, kolejność r-outer daje inne obozy niż q-outer). Port `barbarians.rs:441` (iteracja BTreeMap, porządek współrzędnych) jest niezależny od kolejności. Parytet zachodzi tylko, gdy realna mapa gry wstawia heksy w porządku (q, r) rosnąco; NIE zweryfikowano tego dla mapy generowanej przez grę. Ryzyko otwarte, do sprawdzenia w temacie zapisu/mapy (D6).
D-4 Format id obozu (informacyjnie, nie placement). Web `bc_<seed>_<n>` (string, `n` od 0); port `u64` = `seed*1000 + n + 1` (`barbarians.rs`, `spawn_camps_with_cleared`). Testy porównują pozycje i kolejność, nie id. Wpływ na zapis/odczyt: poza tym tematem.

Ograniczenia pomiaru (uczciwie):
- Seedy to syntetyczne mapy generowane funkcją haszującą (5 seedów × 17×13 + przypadki kontrolne), a nie realne mapy gry. Zakres „na kilku seedach” spełniony, ale nie obejmuje realnej mapy.
- Tick porównany tylko na płaskiej mapie (przypadki z ringiem) i na przypadkach bez mieszanych terenów; tick z jednostkami embarked/morskimi wykluczony (port usuwa obozy morskie, R-LUDY-MORZA Q1=A).
- Test przypadków web nie obejmuje `freeAdjacentWaterHex` (tylko obozy morskie, poza zakresem).

BLOKADY: brak blokad wykonania. Rozbieżności D-1..D-3 pozostają otwarte (naprawa silnika poza zakresem tematu, K2).

RUNDY: 1/10

NASTĘPNY KROK: Evaluator weryfikuje wektory (ponowne uruchomienie `barbarian_camps_gen_web_vectors.mjs` i porównanie cmp z fixture), potwierdza piny D-1..D-3 i decyduje o zakresie naprawy w osobnym temacie. Przy naprawie D-1/D-2 piny w `barbarian_camps_web_vectors.rs` muszą zostać zaktualizowane razem z raportem.

DEPLOY/PUSH: NIE WYKONANO
