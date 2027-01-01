STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MIASTA-PANSTWA-ROZMIESZCZENIE-20261231
GOAL: pozycje, właściciele i liczba miast-państw w sesji portu = web (pin 07d2fbd72) na seedach dla 4 typów świata x poziomów trudności miast-państw; naprawa tylko przy różnicy.
ZMIANY/COMMIT: oceniany stan 9567ae8ab6355d1b26341a0405e6086140f5347f, merge-base = baza 831c6d115e. Final Control nie zmieniał kodu i nie commitował.
RUNDY: 1/10

## Zarzuty

Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (pomiar własny na 9567ae8ab6, świeży worktree)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Wektory z uruchomionego kodu pinu, 4 typy świata x wszystkie poziomy trudności miast-państw (z Wyłączone), identyczne wejście | `git archive 07d2fbd72 gra/src gra/data`, potem `node gen_d4_city_states.mjs <pin>/gra/src matrix.json`: 120 przypadków, `cmp` z `web-city-states.json` = identyczne bajt w bajt (sha256 9ee88f4d...). Zliczenie: 60 kombinacji (4 typy x 3 trudności gry x {brak, easy, normal, hard, off}). Test porównuje `mapHash`, `civTypesCount`, `cityStatesCount`, `start`: 0 różnic wejścia. Przy `off` 0 miast-państw. | spełnione |
| K2. Port = web na każdej kombinacji (pozycje, właściciele, liczba); różnica ma przyczynę i jest naprawiona jak w webie | 4 testy `city_states_of_*_match_web`: ok. Dodatkowo szerszy przebieg `--sweep`: 376 przypadków, 15 cywilizacji gracza, po 2 seedy na typ świata, także mapa Mały; port na tych wektorach (`D4_CITY_STATE_VECTORS`): kontynenty, pangea, wyspy, ziemia po 94 przypadki, 0 różnic. Przyczyna: baza `rust-port/engine/src/domain/playable/first_city.rs` (ok. :385) dodawała każdego rywala tego samego typu do `typ_city_copy_owners`; web `gra/src/main.ts:11134-11137` robi to tylko dla profilu `kopia_typu_obronna` (`game/civ-ai-data.ts:53-67`; w macierzy 0 mają babilonia, asyria, fenicjanie). Naprawa w `first_city.rs:357-391` odpowiada webowi. | spełnione |
| K3. Zatwierdzone odstępstwa (REJESTR-RUST.md) nazwane i nieliczone jako różnice | `git show origin/rust-port-wip/civ3-claude-20261220:dyspozycje/rust-port/REJESTR-RUST.md`, wyszukanie haseł o miastach-państwach, kopiach typu i rozmieszczaniu oraz odczyt wpisów od 2026-12-23: nie znalazłem odstępstwa dotyczącego tego porównania (start gracza pierwszego to poz. 27, poza tematem). Test nie wyłącza żadnej różnicy, wynik 0. | spełnione (brak czego wyłączać) |
| K4. Mutacja rozmieszczania miast-państw czerwieni test | 4 mutacje w `first_city.rs`, każda `cargo test --test suite_g04 -- p6_d4_city_states:: --skip bridge::`, każda EXIT 101, 4 testy czerwone, potem przywrócone. M1 każdy rywal kopią typu (stan bazy): 12 różnic na typ świata, wszystkie 48 to `typCityCopyOwners`. M2 pominięty pierwszy heks rywala: 100 na typ. M3 brak kontroli dystansu przy zakładaniu miasta-państwa: 16 na typ. M4 odwrócona kolejność obcych klastrów: 70 na typ. | spełnione |

Kryteriów niemierzalnych brak.

## Allowlista i granice

- `git diff --name-only 831c6d115e HEAD`: katalog runa (00, 10), `engine/src/domain/playable/first_city.rs` (różnica udowodniona), `engine/tests/p6_d4_city_states*`, `engine/tests/suites/**`. Zgodne z allowlistą. Bez zmian `gra/`, bez nowych plików w `domain/mapgen/`.
- `python3 tests/suites/generate.py`: zapisano 0 plików, `git status` czysty.
- `git diff --check`: OK.
- Generator wektorów zastępuje `spawnDifficultyBonusUnit` rejestratorem bez limitu stosu. Miasto-państwo dostaje najwyżej 2 jednostki (`cityStateStartUnitCount`, `foreignCityStateStartUnitCount`), więc limit bitwy nie zmienia wyniku.

TESTY (RUSTUP_TOOLCHAIN=1.100.1, CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR, usunięty):
- silnik: 6065 passed, 0 failed, 8 ignored (razem z doc). Pierwszy pełny `cargo test --no-fail-fast` został przerwany limitem czasu zadania w tle w trakcie `suite_g12`; `suite_g12`, `suite_guard`, `terrain_movement_fix`, `view_overlays_siege_wonder_save` i doc testy uruchomiłem osobno, EXIT 0.
- client: 293 passed, 0 failed. view-model: 160 passed, 0 failed.
- `cargo fmt --check` i `clippy --all-targets -D warnings`: engine, client, view-model EXIT 0.
- `check-new-code-en.mjs --mode error`: EXIT 0, 0 trafień, 1 ostrzeżenie (słowo "MIAST" z ID tematu w komentarzu `p6_d4_city_states.rs:1`).
- Nie mierzone: MSRV 1.88; symulacja tur po starcie.
- Odstępstwo w moim pomiarze: CARGO_BUILD_JOBS=2 zamiast 1, a generowanie wektorów web biegło równolegle z kompilacją.

## Uwagi (bez poprawki przed integracją)

1. `git merge-tree` z `origin/rust-port-wip/civ3-claude-20261220`: konflikty tylko w generowanych `engine/tests/suites/README.md` i `g04.rs`-`g12.rs`. Przy integracji uruchomić `generate.py`, nie rozwiązywać ręcznie.
2. Zmiana ma skutek poza startem: u babilonii, asyrii i fenicjan własne miasta-państwa nie są już kopiami typu, więc wchodzą do pętli tury AI portu (`ai_turn_exec.rs::ai_owner_list` wyklucza tylko kopie). W webie też przechodzą zwykłą ścieżką (`defensiveCopy` = false). Sprawdzone czytaniem kodu, nie przebiegiem tur.

BLOKADY: brak
NASTĘPNY KROK: push -fc przez kierownika, potem integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
