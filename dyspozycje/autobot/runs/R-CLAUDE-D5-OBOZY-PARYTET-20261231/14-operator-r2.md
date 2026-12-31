# 14-operator-r2 — R-CLAUDE-D5-OBOZY-PARYTET-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-OBOZY-PARYTET-20261231
GOAL: Poz. 152: rozmieszczenie i tick obozów barbarzyńców port vs web na seedach (wektory z pinu 07d2fbd72, gra/src/game/barbarians.ts), różnice z plik:linia po obu stronach. Naprawa silnika poza zakresem (K2).
ZMIANY/COMMIT: worktree `/tmp/claude-0/s/978716030049/scratchpad/wt-obozy`, gałąź `claude-wip/d5-obozy`. Commit kodu `3286d2de8e` (testy, generator, fixture). Commit tego raportu: SHA podany w polu `commit` wyniku. Allowlista: `rust-port/engine/tests/**` oraz katalog runu. Zmienione pliki:
- `rust-port/engine/tests/barbarian_camps_gen_web_vectors.mjs`: grupa F (pierścień 1, pierwszy kandydat to Polarny, `tick-ring1-first-candidate-tundra`) i grupa G (obóz morski, `tick-naval-camp-spawns-on-adjacent-water`); komentarz grupy E poprawiony (tundra w grupie E nie jest dowodem parytetu).
- `rust-port/engine/tests/fixtures/barbarian_camps_web_vectors_07d2fbd72.json`: wygenerowany ponownie; diff tylko dopisuje 2 nowe przypadki (0 usuniętych linii).
- `rust-port/engine/tests/barbarian_camps_web_vectors.rs`: parytet bez tundry rozdzielony od wariantów z tundrą; nowe piny; plik:linia po obu stronach we wszystkich pinach.
- Ten raport.
Nie zmieniono: `rust-port/engine/src/**`, `gra/`, `WERSJE.md`. `Cargo.toml` i `tests/suites/g06.rs` bez zmian (`generate.py --check` OK). Katalog `.target` tematu zostanie usunięty po bramkach (dispatch).

## Odpowiedzi na ustalenia FC r1

1. Tick + Polarny — NAPRAWIONE.
   - Dodany przypadek `tick-ring1-first-candidate-tundra`: płaska mapa, (+1,0) = Polarny, obóz gotowy na spawn w (0,0).
   - Web: `gra/src/game/barbarians.ts:1365` (`freeAdjacentHex`) → pętla pierścienia 1 `:1488-1491` → `isFreeLand` `:1547-1552` → `isImpassableTerrain` `:781-783` (tylko woda i Gory): spawn (1,0).
   - Port: `rust-port/engine/src/domain/barbarians.rs:551` (`free_adjacent_land`) → pierścień 1 `:486-491`, `is_passable_land` `:490` → `:76-78` (wyklucza Tundra): spawn (-1,0).
   - Pin: `known_divergence_tick_first_candidate_tundra` (barbarian_camps_web_vectors.rs), `assert_ne!` + `assert_eq!` web (1,0) i port (-1,0).
   - Test `tick_on_mixed_seeds_matches_web` rozdzielony: `tick_on_mixed_seeds_without_tundra_matches_web` (parytet) oraz `tick_on_mixed_seeds_with_tundra_agrees_only_where_first_candidate_is_not_polar` — zgodność na wariantach z tundrą jest jawnie oznaczona jako przypadkowa i test sprawdza warunek (spawn web nie leży na Polarnym; `assert_ne!(terrain, "polarny")`). Ręczna weryfikacja fixture: na mapach `tick-mixed-seed-*` z tundrą pierwszy wolny sąsiad w kolejności HEX_NEIGHBORS nie jest Polarny.
   - Komentarze w generatorze (grupa E) poprawione: nie twierdzą już parytetu tundry na tick.

2. Gałąź nadmorska — NAPRAWIONE jako pin (nie jako parytet, bo port nie ma gałęzi naval).
   - Przypadek `tick-naval-camp-spawns-on-adjacent-water`: obóz `naval: true`, (+1,0) = plytkie_morze.
   - Web: `barbarians.ts:1361-1363` (gałąź naval) + `freeAdjacentWaterHex` `:1514-1543` → obóz zachowany, spawn (1,0) zaokrętowany (`embarked: true`).
   - Port: `barbarians.rs:537-539` (`if camp.naval { continue; }`) → obóz usunięty z wyjścia, brak spawnu.
   - Pin: `known_divergence_tick_naval_camp_is_dropped_in_port` (asercje web: camp (0,0,cooldown 2) i spawn (1,0) embarked; port: `camps.is_empty() && spawns.is_empty()`).
   - Odczyt camp.naval z fixture dodany w `camps_from`.

3. K2 — plik:linia po obu stronach dopisane we wszystkich pinach:
   - ring two: web `barbarians.ts:1481-1510` (pierścień 1 `:1488-1491`, pętla pierścienia 2 `:1496-1507`, sort `:1509`); port `barbarians.rs:481-510` (BTreeSet `:496-500`, wybór `:504-509`).
   - tundra (spawn): web `barbarians.ts:781-783`, `:1057`, `:1547-1552`; port `barbarians.rs:76-78`, `:441`, `:490`, `:508`.
   - kolejność wstawiania (BTreeMap): port `barbarians.rs:107-108` (`BarbarianMap::tiles: BTreeMap`), `:432-441`; web `barbarians.ts:1053-1057` (`Object.keys`), generator `gra/src/map/generator.ts:218-219` (pętle r-outer, q-inner) i `:267` (`hexes[key] =`) — numery sprawdzone w pinie 07d2fbd72.
   - tick: web `barbarians.ts:1361-1365`, port `barbarians.rs:537-551`.

4. Raport r2 — wyniki FC wpisane (sekcja „Bramki” niżej) i zastąpione: „otwarte ryzyko D-3” jest teraz znaną rozbieżnością na realnej kolejności r-outer (`known_divergence_web_result_depends_on_insertion_order`, ostatnia asercja, plik:linia jak wyżej).

5. Korekta odpowiedzi PRZYJMUJĘ na zarzut 1 — uwzględniona: obecny test nie dowodzi już parytetu tick na tundrze; parytet na tundrze jest zawężony do warunku (pierwszy kandydat nie jest Polarny), a przypadek, w którym Polarny jest pierwszym kandydatem, jest pinowany jako rozbieżność.

## Pozostałe rozbieżności (otwarte, poza zakresem: naprawa silnika to osobny temat)

- Tundra w spawnie i tick (D-1): port wyklucza Polarny z kandydatów (`barbarians.rs:76-78`), web nie. Pinowane: `known_divergence_tundra_is_not_camp_terrain_in_port`, `known_divergence_tick_first_candidate_tundra`.
- Pierścień 2 przy zajętym pierścieniu 1 (D-2): web pierwszy wolny w kolejności pętli, port najmniejsza współrzędna. Pinowane: `known_divergence_ring_two_spawn_choice` (web (2,0), port (-2,0)).
- Kolejność wstawiania na realnej mapie (D-3): web zależy od kolejności, port nie; realna kolejność gry to r-outer. Pinowane: `known_divergence_web_result_depends_on_insertion_order`.
- Obóz morski (nowa, pinowana): port odrzuca obóz naval na tick (`barbarians.rs:537-539`). Pinowane: `known_divergence_tick_naval_camp_is_dropped_in_port`.
- Format id obozu (D-4, informacyjnie): web `bc_<seed>_<n>`, port u64. Testy porównują pozycje i kolejność, nie id.

## TESTY

- `cargo test --locked --test suite_g06 barbarian_camps_web_vectors` (po zmianach, także po rustfmt): 13 passed, 0 failed.
- `cargo test --locked --test suite_g06` (pełny): 519 passed, 0 failed, 1 ignored (poprzednio 515 passed; +4 nowe testy/rozdzielenia).
- Mutacja czerwieni: `rust-port/engine/src/domain/barbarians.rs:490` — `.is_some_and(|tile| tile.terrain.is_passable_land())` → `.is_some_and(|tile| tile.terrain.is_passable_land() || tile.terrain == Terrain::Tundra)` (symulacja naprawy D-1 na pierścieniu 1). Wynik: EXIT=101, `test result: FAILED. 12 passed; 1 failed`, jedyny czerwony test `known_divergence_tick_first_candidate_tundra` (panic `barbarian_camps_web_vectors.rs:444`). Plik przywrócony kopią (`barbarians.rs.orig`), `cmp` potwierdza identyczność z HEAD.

## Bramki (FC)

- clippy 1.100.1: `cargo +1.100.1 clippy --locked --test suite_g06 -- -D warnings` — EXIT=0 (przed i po rustfmt).
- rustfmt 1.100.1: `rustup run 1.100.1 rustfmt --edition 2021 --check tests/barbarian_camps_web_vectors.rs` — w pierwszym przebiegu FAIL (dwa miejsca w nowych asercjach); naprawiono `rustfmt` tym samym narzędziem, ponowny `--check` EXIT=0.
- suite_guard: 36 passed, 0 failed.
- `python3 tests/suites/generate.py --check`: OK (EXIT=0).
- `git diff --check`: EXIT=0.
- Generator: `node --check` OK; drugie uruchomienie daje identyczny JSON (`cmp` OK).
- check-new-code-en `--base b8c6bb409e --head 03bb5145d7` (HEAD r1): 0 trafień, 0 ostrzeżeń, 702 linie dodane w zakresie, 3 pliki, mode=error, EXIT=0.
- check-new-code-en `--base b8c6bb409e --head 3286d2de8e` (commit kodu r2): 0 trafień, 0 ostrzeżeń, 822 linie dodane w zakresie, 3 pliki, EXIT=0.
- Nowe linie nie zawierają polskich znaków diakrytycznych (skrypt: 0 trafień). Polskie nazwy z danych web (np. „Polarny”, „Wojownik”, „plytkie_morze”) występują wyłącznie jako wartości danych i etykiety terenu z fixture, nie jako identyfikatory kodu.

## BLOKADY

Brak blokad wykonania. Rozbieżności D-1..D-3 oraz obóz morski pozostają otwarte i są pinowane (naprawa silnika poza zakresem tematu, K2).

## RUNDY

2/10

## NASTĘPNY KROK

Final Control: weryfikacja pinów (plik:linia po obu stronach), mutacji 490 i wyników bramek; ewentualnie Evaluator r2 na tym samym ID.

## DEPLOY/PUSH

NIE WYKONANO
