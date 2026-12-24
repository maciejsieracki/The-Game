STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-KONTYNENTY-WYSPY-20261224
GOAL: Dla skrajnych udziałów lądu i skrajnych gęstości świata mapa portu jest identyczna z mapą webu, a strzeże tego test z wektorami z uruchomionego pinu.

## Wynik

Oceniany commit: dec31f2ce. Wszystkie 8 kryteriów spełnione, brak wad do naprawy. Uwagi dotyczą tylko granic pokrycia.

Poza powtórzeniem pomiarów Operatora sprawdziłem 71 nowych map (inne seedy, niż użył Operator): wszystkie identyczne z webem.

## Kryteria

| Nr | Wynik | Sprawdzenie własne |
|---|---|---|
| 1 | PRAWDA | Wartości i linie pinu z raportu zgadzają się z `newGameMapDefaults.ts:460, 471, 479-484`, `newGameFlow.ts:1644, 1726-1737`, `gen-helpers.ts:3254`, `ui-params.json:121, 201, 216, 231, 261, 276` |
| 2 | PRAWDA | `web-resolve-land.json` wygenerowany przeze mnie od nowa z pinu jest identyczny bajtowo; test porównuje bity 24 wejść × 4 typy |
| 3 | PRAWDA | Z `konfiguracje.tsv`: 131 zgodnych, 10 niezmierzonych, 106 różnych map; liczby w tabeli raportu zgodne. Wymagane osie, skraje i seedy są |
| 4 | PRAWDA | 10 wpisów NIE_ZMIERZONO z powodem, poza liczbą 131; dla każdej kombinacji zmierzono inny seed |
| 5 | PRAWDA | Brak rozbieżności, `src/` bez zmian. Największa liczba wywołań losowych to 890 848, poniżej progu ok. 4,9 mln |
| 6 | PRAWDA | 7/7, 28 map, bez `#[ignore]`, 54,7 s w profilu `cargo test` (limit 180 s) |
| 7 | PRAWDA | 5 własnych mutacji, każda czerwieni test (niżej) |
| 8 | PRAWDA | Wszystkie bramki zielone (niżej) |

## Niezależne wektory

- Wszystkie 28 map z `web-land-modes.json` wygenerowałem od nowa z `git archive` pinu: 28/28 identycznych bajtowo.
- Nowe mapy: 76 konfiguracji z 4 nowymi seedami na typ, na Malenkim (udziały 15/20/80/85%, każda oś osobno na low i high) i Małym (wszystkie osie naraz). Limit webu 240 s: 71 zmierzonych, 5 przekroczyło limit. Port zgodny z webem 71/71 (`genOpts` i wszystkie pola mapy).
- Bez wyniku, więc nie są potwierdzeniem: kontynenty 85% seed 31337, kontynenty 80% seed 31338, wyspy 85% seed 778, Mały wyspy wszystkie osie low i wszystkie high (seed 779). Mój limit był krótszy od limitu z dispatchu.
- Wśród zgodnych jest Malenki, kontynenty, 85%, seed 31338. To drugi potwierdzony seed dla kombinacji, w której Operator miał tylko jeden.

## Mutacje (cofnięte przez kopię pliku, `git diff` pusty)

| Mutacja | Czerwone testy |
|---|---|
| górna granica 0,85 → 0,80 (`params.rs:1000`) | resolve_land_fraction, pangea, kontynenty |
| dolna granica 0,15 → 0,16 (`params.rs:1000`) | resolve_land_fraction, pangea, kontynenty, wyspy |
| próg wzgórz z osi lasu (`params.rs:1050`) | density_numbers, kontynenty, wyspy |
| ślad rzek z osi reliefu (`params.rs`, `river_trace`) | density_numbers |
| `pangea_land_t` × 0,9 (`masks.rs:1131`) | pangea |

## Uwagi (bez wymaganej poprawki)

- Długie przebiegi kontynentów przy 80-85% lądu pozostają niesprawdzone. Raport Operatora mówi to wprost. Zgodności tych map nie wolno zakładać.
- Suwak „Pustynie” nie zmienia mapy w webie. Potwierdzam na własnych seedach: dla 4 typów mapy low i high są identyczne, a pozostałe 4 osie mapę zmieniają. Progi pustyni pilnuje `density_numbers_equal_web`. Ewentualna zmiana zachowania to decyzja właściciela.

ZMIANY/COMMIT: oceniany dec31f2ce; diff wobec bazy 07653f29f to 8 nowych plików, wszystkie z allowlisty. `generate.rs`, `playable*.rs`, `gra/` i istniejące testy bez zmian. Evaluator nie zmieniał kodu i nie commitował.

TESTY (własny świeży worktree):
- p6_d4_land_modes 7/7
- p6_d4_golden_maps 6/6
- p6_d4_golden_maps_108x74 5/5
- p6_d4_genopts_session 11/11
- mapgen_gen_opts 6/6
- cargo fmt --check: czysto; cargo clippy --locked --all-targets -- -D warnings: czysto; git diff --check: czysto
- Pełnego zestawu testów silnika nie uruchamiałem (dispatch go nie wymaga, `src/` bez zmian).

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
