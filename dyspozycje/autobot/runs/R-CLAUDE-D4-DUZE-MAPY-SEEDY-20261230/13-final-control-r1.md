# Final Control, runda 1: R-CLAUDE-D4-DUZE-MAPY-SEEDY-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-DUZE-MAPY-SEEDY-20261230
GOAL: Test złotych map dla rozmiarów Duży, Ogromny i Superogromny, 4 typy świata: port = web (teren, las, rzeki, złoża, wioski). Pełne mapy to test uruchamiany ręcznie.

## ZMIANY/COMMIT

- Stan oceniany: `8122d32fc612bec51d5f765433d6332c5717aba0` (gałąź `claude-wip/d4-duze-mapy`). Merge-base z bazą = `819698b78722e63c1705ebd03178fe1c35dee0d0`.
- 4 commity: `afca3fafd8`, `092f21ea53`, `1ffbf685d4`, `8122d32fc6`.
- 20 plików, wszystkie w allowliście: test `p6_d4_golden_large.rs`, katalog `p6_d4_golden_large_vectors/` (generator i 3 pliki JSON), `tests/suites/` (README, g04-g12 z `generate.py`), katalog runu.
- Brak zmian w `gra/`, `engine/src/**` i `Cargo.toml`.
- Final Control niczego nie commitował. Ten raport jest plikiem nieśledzonym.

## Zarzuty

Brak zarzutów i brak odpowiedzi, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (pomiar własny na 8122d32fc6)

Dispatch nie ma dopisków rund z dodatkowymi kryteriami.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Wektory z pinu dla 3 rozmiarów x 4 typów; identyczne wejście potwierdzone; kombinacje nie do policzenia jawnie wymienione | 3 pliki JSON, pin `07d2fbd72f...`, 12 przypadków z `full` i 9 częściami, 0 `notComputed`. `OPTS_ONLY=1 node gen_d4_golden_large.mjs <pin>/gra/src case ...` x 12 na świeżym `git archive` pinu: `genOpts` równe wektorom 12/12. Pełna regeneracja mapy webowej i porównanie całego obiektu JSON (genOpts, full, parts, counts): 8/12 identyczne (lista niżej), 0 różnic, 4 niedokończone w moim limicie czasu | spełnione (z zakresem pomiaru jak obok) |
| K2. Port = web na każdej policzonej kombinacji; brak różnicy = brak zmian kodu gry | `P6_D4_LARGE=<tag> suite_g04 p6_d4_golden_large::p6_d4_large_full_maps` (release), 12 osobnych przebiegów: 12/12 `rc=0`, `checked <tag>`, `1 passed`. `git diff --name-status 819698b787..HEAD`: 0 plików w `engine/src` | spełnione |
| K3. Test ręczny opisany (komenda i czas); w domyślnej serii część do 90 s; bez `#[ignore]`; bez zmiennej jawnie wypisuje, czego nie sprawdził | Nagłówek pliku testu: komenda `P6_D4_LARGE=all cargo test --release --locked --test suite_gNN p6_d4_golden_large:: -- --nocapture` i czas. Domyślnie, profil dev (jak w CI): 42,82 s i 45,53 s przy load ok. 15; release 27,71 s. `grep "#\[ignore"` w nowym pliku: 0. Bez zmiennej, także bez `--nocapture`, na stderr: `NOT CHECKED here (...)` z 11 tagami | spełnione |
| K4. Mutacja skrótu lub generatora czerwieni test | Skrót: zmieniona 1 cyfra `parts.villages` w wektorze 240x168 pangea: `FAILED ... differs from the web in: villages`. Generator: seed wiosek `0x5eed` na `0x5eee` w `generate.rs`: `FAILED ... villages`. Obie mutacje cofnięte, `git status` czysty | spełnione |
| K5. Istniejące złote mapy zielone | `cargo test --locked --no-fail-fast --test suite_g04 --test suite_g06 --test suite_guard`: g04 381 passed, 0 failed, 4 ignored (nie z nowego pliku); wszystkie `p6_d4_golden_maps*` (76x52, 108x74, 168x120) ok | spełnione |

Mapy webowe zregenerowane niezależnie, identyczne z wektorami:

| Mapa | full |
|---|---|
| 240x168 kontynenty | 120b80ce16c5482b |
| 240x168 pangea | deb5ae6c48fe301e |
| 240x168 wyspy | 03b289099e1b1b46 |
| 240x168 ziemia | 546ceff73b8e13f4 |
| 336x238 pangea | 362f443d51457fbf |
| 336x238 wyspy | 5385ab9f7120124d |
| 672x476 kontynenty | cc64e55dfaf77172 |
| 672x476 ziemia | d60d0861f4787c78 |

Niezmierzone niezależnie (pochodzenie wektora z webu): 336x238 kontynenty, 336x238 ziemia, 672x476 pangea, 672x476 wyspy. Powód: moje przebiegi Node zostały zatrzymane po 2 h (limit zadania w tle), nie zwróciły ani błędu, ani różnicy. Dla tych 4 map zmierzone są: równość `genOpts` z kreatorem pinu i port = wektor. Pokryte regeneracją są wszystkie 3 rozmiary i wszystkie 4 typy świata.

## TESTY (bramki)

| Bramka | Wynik |
|---|---|
| Nowy test, profil dev i release | 3 passed |
| 12 pełnych map, release | 12/12 zgodne |
| suite_g04 (z nowym testem), dev | 381 passed, 0 failed, 4 ignored |
| suite_g06 (z `p6_m00_skeleton`), dev | 388 passed, 0 failed |
| suite_guard | 7 passed |
| `generate.py --check` | zgodne |
| `python3 -m unittest test_generate` | 7 OK |
| `cargo fmt --check` | rc=0 |
| `cargo clippy --locked --all-targets -- -D warnings` (engine) | rc=0 |
| `git diff --check 819698b787..HEAD` | rc=0 |
| `check-new-code-en.mjs --mode error ... --push` | 0 hits, 10 plików, 171 linii |

Toolchain 1.100.1. MSRV 1.88 nie był mierzony (brak tego toolchaina).

## Uwagi (bez poprawki przed integracją)

1. Integracja: `git merge-tree` z lokalnym refem `origin/rust-port-wip/civ3-claude-20261220` (`8ea21fe9c2`) daje konflikty w `tests/suites/README.md` i `g06.rs`-`g12.rs`. To pliki generowane: rozwiązać przez `python3 tests/suites/generate.py` na scalonym drzewie, nie ręcznie.
2. Komenda w nagłówku ma symbol `suite_gNN` (dziś `suite_g04`). Nagłówek to objaśnia i odsyła do README; numer grupy zmienia się przy regeneracji.
3. Czas pełnego przebiegu zależy od obciążenia. Nagłówek podaje ok. 80 min i do 16 min na mapę; u mnie suma 12 przebiegów to ok. 116 min, pojedyncze od 36 s do 23 min, przy load 10-16 na 4 rdzeniach.
4. Domyślna seria liczy 1 mapę z 12. Mutacja `VILLAGE_MIN_SPACING` z 3.0 na 4.0 przeszła na zielono, bo na tej mapie najmniejsza odległość między wioskami i tak wynosi 4 (mutacja równoważna dla tej mapy). K4 jest spełnione przez dwie inne mutacje.

## BLOKADY

Brak.

## RUNDY

1/10

## NASTĘPNY KROK

Push `-fc` przez kierownika, potem integracja orkiestratora z regeneracją `tests/suites`.

## Sprzątanie

Worktree `fc-DUZE-MAPY-SEEDY-20261230-r1`, katalog `wf-duze-mapy`, `CARGO_TARGET_DIR` i moje katalogi tymczasowe w `/tmp/d4-golden-large-*` usunięte. Zatrzymywałem wyłącznie własne procesy po PID.

## DEPLOY/PUSH: NIE WYKONANO
