STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-DUZE-MAPY-SEEDY-20261230
GOAL: Test złotych map dla rozmiarów Duży, Ogromny i Superogromny, 4 typy świata: port = web (teren, las, rzeki, złoża, wioski). Pełne mapy to test uruchamiany ręcznie.

# Wynik

- Wszystkie 12 kombinacji (3 rozmiary x 4 typy) policzone w webie z pinu 07d2fbd72 i w porcie. Port = web na 12 z 12, we wszystkich 9 częściach skrótu (keys, terrain, overlay, rivers, deposits, villages, riverPaths, starts, randCalls) i w skrócie całości. Las to część `overlay`.
- Żadna kombinacja nie została pominięta (`NOT_COMPUTED` w generatorze jest puste).
- Kodu gry nie zmieniono, bo nie ma różnicy.

# ZMIANY/COMMIT

Gałąź `claude-wip/d4-duze-mapy`, baza 819698b78722e63c1705ebd03178fe1c35dee0d0.

- 092f21ea536c94e209b812130337fa071d4c812c: test, generator wektorów, wektory, wynik `tests/suites/generate.py`.
- 1ffbf685d4245776ca097bf80c5a61fabb0c92f5: komentarz po angielsku (bramka KOD-EN odrzuciła "Duży" w pierwszym commicie) i zmierzony czas pełnego testu w nagłówku.
- Trzeci commit: ten raport i logi w `pomiar/`.

Pliki (wszystkie w allowliście):

- `rust-port/engine/tests/p6_d4_golden_large.rs` (nowy);
- `rust-port/engine/tests/p6_d4_golden_large_vectors/`: `gen_d4_golden_large.mjs`, `web-d4-240x168.json`, `web-d4-336x238.json`, `web-d4-672x476.json`;
- `rust-port/engine/tests/suites/`: `README.md`, `g04.rs` do `g12.rs` (tylko generator; `Cargo.toml` bez zmian). Nowy plik trafił do `suite_g04` i przesunął moduły w dalszych grupach. Przy scalaniu z innym tematem, który dodaje test, konflikt rozwiązuje ponowne uruchomienie `generate.py`.
- katalog runu: ten raport i `pomiar/`.

`golden.rs` małych map jest dołączony przez `#[path]` bez zmian.

# Kryterium 1: wektory i identyczne wejście

- Źródło: `git archive 07d2fbd72... gra/src gra/data` do katalogu roboczego, Node 22.24.0, esbuild i jsdom. Żadnego build ani dev w `gra/`.
- Wejście z prawdziwego kreatora (`ui/newGameFlow.ts` w jsdom), jak w generatorze małych map: wybór rozmiaru i typu, potem `onStart`; linie `main.ts` budujące `genOpts` są sprawdzane kotwicami.
- Port dostaje dokładnie ten `genOpts` z pliku wektorów (`golden.rs` wymaga wszystkich 7 pól) i te same wymiary i seed.
- Wywołanie webu: `generujSwiat(seed, rozmiar, typ, genOpts, onProgress)`; callback tylko wypisuje fazy.

Seed = `SEEDS[numer typu]`: kontynenty 17, pangea 4711, wyspy 86420, ziemia 314159. Ląd: 30 / 60 / 50 / 20 %. Cywilizacje i miasta-państwa: Duży 6/6, Ogromny 6/8, Superogromny 7/8.

# Kryteria 2: czasy i wyniki

Sekundy zegara, maszyna współdzielona z 4 rdzeniami, obciążenie zwykle 5-14. Web: jedna mapa na proces, po jednej naraz. Port: `--release`, pełny ręczny test.

| Rozmiar | Typ | web s | port s | wynik | skrót całości |
|---|---|---|---|---|---|
| 240x168 | kontynenty | 662 | 89 | port = web | 120b80ce16c5482b |
| 240x168 | pangea | 116 | 22 | port = web | deb5ae6c48fe301e |
| 240x168 | wyspy | 969 | 126 | port = web | 03b289099e1b1b46 |
| 240x168 | ziemia | 652 | 70 | port = web | 546ceff73b8e13f4 |
| 336x238 | kontynenty | 2986 | 721 | port = web | 8cf2335d06ebb229 |
| 336x238 | pangea | 297 | 85 | port = web | 362f443d51457fbf |
| 336x238 | wyspy | 2283 | 729 | port = web | 5385ab9f7120124d |
| 336x238 | ziemia | 4008 | 743 | port = web | fccb36a255b964e5 |
| 672x476 | kontynenty | 1327 | 278 | port = web | cc64e55dfaf77172 |
| 672x476 | pangea | 3783 | 779 | port = web | 36e691857076dc92 |
| 672x476 | wyspy | 6621 | 937 | port = web | a323ecec18465482 |
| 672x476 | ziemia | 1040 | 239 | port = web | d60d0861f4787c78 |

Razem web ok. 6,9 godz., port w pełnym teście 4818 s (80 min).

# Kryterium 3: test ręczny i seria domyślna

Z katalogu `rust-port/engine`:

```
P6_D4_LARGE=all cargo test --release --locked --test suite_g04 p6_d4_golden_large:: -- --nocapture
```

- Czas `all`: 4818 s zegara (CPU 4591 s) plus build release (ok. 5-6 min). Zmierzone binarką testową tego builda, filtr `p6_d4_golden_large::p6_d4_large_full`; log `pomiar/port-p6_d4_large-all.txt`.
- `P6_D4_LARGE=<fragment znacznika>` uruchamia część map, np. `240x168` albo `336x238-pangea`. Filtr, który nic nie wybiera, czerwieni test.
- Seria domyślna: kompletność 3 plików wektorów i pełna mapa 240x168 pangea. Test pełny bez zmiennej przechodzi i pisze wprost na stderr (bez przechwycenia przez libtest) listę `NOT CHECKED here ...` z 11 mapami. Żadnego `#[ignore]`.
- Czas szybkiej części: sam filtr `p6_d4_golden_large` 34 s (profil testowy, mapa 34 s, CPU ok. 32 s).

**Uwaga do kryterium 3:** w całej `suite_g04` (381 testów równolegle, 4 rdzenie, obciążenie ok. 8 od innych tematów) ta sama mapa trwała 140 s zegara (`pomiar/suite_g04-czas-szybkiej-mapy.txt`), więc próg 90 s jest spełniony dla testu uruchomionego osobno, a nie pod takim obciążeniem. Czasu na CI nie zmierzono. 240x168 pangea jest najtańszą z dużych map, więc tańszego zamiennika nie ma; alternatywą byłoby zostawić w serii domyślnej same wektory.

# Kryterium 4: mutacje

| mutacja (cofnięta po próbie) | wynik szybkiego testu |
|---|---|
| `generate.rs` `pass_villages`: `^ 0x5eed` -> `^ 0x5eee` | FAILED: `map differs from the web in: villages` |
| `web-d4-240x168.json`: ostatni znak `full` pangei | FAILED: `240x168 pangea/4711: full hash` |
| `villages.rs` `VILLAGE_MIN_SPACING` 3 -> 4 | zielony: na tej mapie (84 wioski na 40320 heksów) mutacja nie zmieniła wyniku |

# Kryterium 5 i bramki

Toolchain 1.100.1, `CARGO_INCREMENTAL=0`, prywatny target (usunięty po bramkach).

| bramka | wynik |
|---|---|
| `suite_g04` (nowy test i stare złote mapy) | 381 passed, 0 failed, 4 ignored (istniejące, nie z tego tematu) |
| filtr `p6_d4_golden_maps` (76x52, 108x74, 168x120) | 16 passed |
| `suite_g06` (z `p6_m00_skeleton`) | 388 passed |
| `suite_guard` | 7 passed |
| `generate.py --check` | OK |
| `cargo fmt --check` | OK |
| `cargo clippy --locked --all-targets -- -D warnings` | czysto |
| `git diff --check 819698b78 HEAD` | czysto |
| `check-new-code-en.mjs --mode error ... --push` | 0 hit |
| diff 819698b78..HEAD | tylko allowlista (plus dispatch) |

Po bramkach zmieniły się już tylko pliki w katalogu runu.

# Pomiar PRZED i PO

- PRZED (baza 819698b78): złote mapy kończą się na 168x120; dla trzech dużych rozmiarów brak wektorów i testu. Liczb testów grup na bazie nie mierzyłem (generator i tak przesuwa moduły między grupami).
- PO: tabele wyżej. Kod silnika jest identyczny z bazą, więc porównanie port/web dotyczy też bazy.

# Czego nie sprawdzono

- Jeden seed na parę rozmiar-typ, tylko ustawienia domyślne kreatora.
- Czy droga sesji portu (`session_web_gen_options`) buduje ten sam `genOpts` dla tych trzech rozmiarów; test podaje `genOpts` webu prosto do generatora.
- Czasy na CI (Linux, Windows).
- Czasy z poz. 26 (153 s, 929 s, ponad 1800 s) pochodzą z innego testu i nie są porównywane z tabelą.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Evaluator, potem Obrona i Final Control.
DEPLOY/PUSH: NIE WYKONANO
