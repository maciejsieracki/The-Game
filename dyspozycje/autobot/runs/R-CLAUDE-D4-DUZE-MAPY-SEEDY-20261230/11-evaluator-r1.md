STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-DUZE-MAPY-SEEDY-20261230
GOAL: Test złotych map dla rozmiarów Duży, Ogromny i Superogromny, 4 typy świata: port = web (teren, las, rzeki, złoża, wioski). Pełne mapy to test uruchamiany ręcznie.

# Werdykt (Evaluator, runda 1)

Wszystkie 5 kryteriów końca spełnione, zmierzone samodzielnie w świeżym worktree na 8122d32fc612bec51d5f765433d6332c5717aba0. Nie znalazłem wady wymagającej Obrony. Dwie uwagi informacyjne na końcu.

# ZMIANY/COMMIT

Oceniany commit 8122d32fc612bec51d5f765433d6332c5717aba0, baza 819698b78722e63c1705ebd03178fe1c35dee0d0. Ja kodu nie zmieniałem i nie commitowałem (dodałem tylko ten plik raportu).

Zakres diffu = allowlista:
- nowy `rust-port/engine/tests/p6_d4_golden_large.rs`;
- nowy katalog `p6_d4_golden_large_vectors/` (generator i 3 pliki wektorów);
- `tests/suites/README.md`, `g04.rs`-`g12.rs`: ponowne `generate.py` nie daje żadnej różnicy;
- katalog runu.

Brak zmian w `gra/`, `rust-port/engine/src` i `Cargo.toml`.

# Kryterium 1: wektory i identyczne wejście - PRAWDA

- Źródło: własny `git archive 07d2fbd72... gra/src gra/data`, esbuild i jsdom poza repo, Node 22.24.0.
- `OPTS_ONLY=1` dla 12 kombinacji: `genOpts` i seed z kreatora webu są równe zapisanym w wektorach (12 z 12).
- Przeliczyłem w webie 5 map. Każdy plik przypadku jest bajt w bajt równy linii wektora (wszystkie części, skrót całości, liczniki):

| mapa | czas u mnie |
|---|---|
| 240x168 pangea | 95 s |
| 240x168 ziemia | 683 s |
| 240x168 kontynenty | 773 s |
| 336x238 pangea | 332 s |
| 672x476 ziemia | 1635 s |

- Tryb `assemble` odtwarza 3 pliki wektorów bajt w bajt. Po usunięciu jednego przypadku kończy się błędem `672x476 wyspy: no case file and no reason`.
- Pozostałych 7 map webu nie przeliczałem. Ich pochodzenie potwierdza log Operatora `pomiar/web-pin.txt`, zgodny z tabelą w raporcie.
- `NOT_COMPUTED` jest puste, żadna kombinacja nie ma `notComputed`.

# Kryterium 2: port = web - PRAWDA

Pełny test ręczny w `--release`, własny build, dwa procesy. Sprawdzone 12 z 12 map, zero różnic.

- Proces `P6_D4_LARGE=all`: 240x168 x4, 336x238 x4, 672x476 kontynenty i pangea. Zatrzymałem go po własnym PID, bo pozostałe mapy liczył drugi proces.
- Proces `P6_D4_LARGE=672x476`: 4 z 4, `test result: ok`, rc=0, 2502 s.

Czasy pod obciążeniem (równolegle web i bramki): 240x168 od 26 do 184 s, 336x238 od 115 do 1320 s, 672x476 od 172 do 1026 s. Różnic nie ma, więc brak zmian kodu gry jest poprawny.

# Kryterium 3: test ręczny i seria domyślna - PRAWDA

- Komenda i czas (ok. 80 min i build release) są w nagłówku testu i w raporcie Operatora.
- Szybka część uruchomiona osobno (`suite_g04 p6_d4_golden_large`, profil testowy): 3 passed, 33 s.
- Bez zmiennej test pisze na stderr `NOT CHECKED here ...` z 11 mapami, widoczne bez `--nocapture`.
- `P6_D4_LARGE=zzz` czerwieni test (`selects no map`).
- W diffie nie ma `#[ignore]`.

# Kryterium 4: mutacje - PRAWDA

Obie cofnięte po próbie.

| mutacja | wynik |
|---|---|
| `web-d4-240x168.json`: skrót `full` pangei `...01e` na `...01f` | FAILED: `240x168 pangea/4711: full hash` |
| `src/domain/mapgen/deposits.rs`: min. era żelaza 3.0 na 4.0 | FAILED: `map differs from the web in: deposits` |

# Kryterium 5 i bramki - PRAWDA

# TESTY

Toolchain 1.100.1, `CARGO_INCREMENTAL=0`, prywatny target (usunięty).

| bramka | wynik |
|---|---|
| `suite_g04` (nowy test i stare złote mapy) | 381 passed, 0 failed, 4 ignored |
| `suite_g06` (z `p6_m00_skeleton`) | 388 passed |
| `suite_guard` | 7 passed |
| `generate.py --check` | OK |
| `cargo fmt --check` | OK |
| `cargo clippy --locked --all-targets -- -D warnings` | czysto |
| `git diff --check 819698b787 HEAD` | czysto |
| `check-new-code-en.mjs --mode error ... --push` | 0 hit (171 linii w 10 plikach) |

# Uwagi (nie wymagają Obrony)

1. Czas zegarowy szybkiej mapy wewnątrz całej `suite_g04` zależy od obciążenia: u mnie 216 s (równolegle web i pełny test portu), u Operatora 140 s. Osobno 33 s. Próg 90 s uznaję za spełniony dla kosztu dodanej części. Czasu na CI nikt nie zmierzył; Operator zapisał to jawnie.
2. Czy droga sesji portu buduje ten sam `genOpts` dla tych rozmiarów, test nie sprawdza. Raport Operatora to wymienia; jest to poza GOAL tego tematu.

BLOKADY: brak
RUNDY: 1/10
NASTĘPNY KROK: Obrona (brak ustaleń do naprawy), potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
