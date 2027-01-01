# R-CLAUDE-D4-MIASTA-PANSTWA-ROZMIESZCZENIE-20261231 — raport Operatora, runda 1

STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-MIASTA-PANSTWA-ROZMIESZCZENIE-20261231
GOAL: pozycje, właściciele i liczba miast-państw w sesji portu = web (pin `07d2fbd72`) na seedach dla 4 typów świata i wszystkich poziomów trudności miast-państw; naprawa tylko przy różnicy.

## Wynik w skrócie

- Pozycje, nazwy, liczba miast-państw, jednostki startowe miast-państw i „Wyłączone” były zgodne z webem.
- Jedna różnica we właścicielach: port zapisywał miasta-państwa typu gracza jako kopie typu (`typ_city_copy_owners`) dla każdej cywilizacji. Web robi to tylko przy profilu `kopia_typu_obronna`. Różnica dotyczyła Babilonii, Asyrii i Fenicjan (`ai_profil_obronna = 0`).
- Naprawione w `rust-port/engine/src/domain/playable/first_city.rs`. Po naprawie: 0 różnic w 120 sesjach testu i w 376 sesjach szerszego pomiaru.

## Różnica i przyczyna

- Web: `gra/src/main.ts:11135-11137` dodaje właściciela do `typCityCopyOwners` tylko, gdy `civAiProfilMapy(data, rivalCivId) === 'kopia_typu_obronna'` (`gra/src/game/civ-ai-data.ts:53-66`, macierz `ai_profil_obronna`).
- Port przed: `first_city.rs:386-388` (baza `af806ee192`) dodawał bez warunku.
- Port po: warunek `is_kopia_typu_obronna(...)` z `civ_matrix::ai_data` (istniejąca funkcja).

Skutek w grze (z kodu, nie mierzony osobno): miasta-państwa gracza grającego Babilonią, Asyrią lub Fenicjanami nie idą już ścieżką kopii obronnej. Trafiają do listy AI (`ai_turn_exec.rs::ai_owner_list`), a `owner_difficulty` liczy je z trudności gry, nie z trudności miast-państw. W webie jest tak samo (`main.ts:9518`, `:40828-40830`).

## Pomiar: web obok portu

Wektory `rust-port/engine/tests/p6_d4_city_states_vectors/web-city-states.json` pochodzą z uruchomionego kodu pinu (`gen_d4_city_states.mjs`). Funkcje z `main.ts` są wycięte i wykonane bez zmiany treści: `applyMenuParams`, argumenty generatora, `applyClusterStartPlan`, `tryFoundPlayerCityAt`, `spawnPendingSameTypeRivals`, `spawnPendingForeignClusters`, `grantCityStateStartUnits`. Zaślepki są jawną listą `NOOP`.

Macierz testu: 4 typy świata (każdy z własnym seedem: 1234, 777, 31337, 4242) x 3 trudności gry x trudność miast-państw {nieustawiona, łatwa, normalna, trudna, Wyłączone} x 2 cywilizacje (profil obronny i nieobronny) = 120 sesji, mapa Malenki, założenie na heksie startu planu. 1780 miast, w tym 1260 miast-państw.

Port idzie przez most: `create_session` z JSON kreatora, potem `found_first_city`. Porównywane pola: `mapHash` (teren, las, rzeka), `civTypesCount`, `cityStatesCount`, heks startu, miasta w kolejności zakładania (właściciel, q, r, nazwa, czy miasto-państwo), rejestr AI (właściciel, cywilizacja, nazwa), `simplifiedDiplomacyOwners`, `typCityCopyOwners`, `clusterCapitalOwnerIds`, jednostki startowe miast-państw.

| Pomiar | Sesje | Różnice |
|---|---|---|
| PRZED (kod bazy) | 120 | 48 (po 12 na każdy typ świata), wszystkie tylko w `typCityCopyOwners`: asyria 24, babilonia 12, fenicjanie 12 |
| PO | 120 | 0 |
| PO, szerszy pomiar (`--sweep`, poza repo) | 376 | 0 |

Szerszy pomiar: 4 typy świata x seedy 11 i 2024; wszystkie 15 cywilizacji gracza; wszystkie pary trudności dla Fenicjan (domyślna liczba miast-państw) i Rzymian (liczba 9); po 2 przypadki na mapie Mały. 7475 miast, w tym 5875 miast-państw. Uruchomiony tylko po naprawie, nie przed.

Identyczne wejście: `mapHash`, obie liczby i heks startu są zgodne w każdej sesji, także PRZED.

## Kryteria końca

1. PRAWDA: wektory z kodu pinu dla 4 typów świata x wszystkich wartości trudności (z „Wyłączone”); wejście potwierdzone.
2. PRAWDA: po naprawie 0 różnic; jedyna różnica ma przyczynę i naprawę jak w webie.
3. PRAWDA: zatwierdzone odstępstwo z `dyspozycje/rust-port/REJESTR-RUST.md` (plik czytany z `origin/claude/rust-sivvrn`, decyzja właściciela 2026-12-23, pkt 2): „gracz wybiera miejsce pierwszy” i limity kreatora. „Gracz pierwszy” (poz. 27) nie jest w bazie tematu, a limity dotyczą wyboru w kreatorze. Żadne nie jest liczone jako różnica.
4. PRAWDA: mutacje rozmieszczania czerwienią test (tabela niżej).

## Mutacje

Każda na źródle po naprawie, potem plik przywrócony z kopii. Liczby to różnice na 30 sesjach typu świata.

| Mutacja | kontynenty | pangea | wyspy | ziemia |
|---|---|---|---|---|
| M1: odwrócona kolejność kandydatów na miasta-państwa | 40 | 40 | 40 | 40 |
| M2: próg odległości miasta-państwa jak zwykły | 0 | 0 | 8 | 24 |
| M3: nadpisanie trudności miast-państw ignorowane | 12 | 12 | 12 | 12 |
| M4: „Wyłączone” ignorowane | 46 | 46 | 46 | 46 |
| M5: obce miasto-państwo zakładane z progiem zwykłym | 0 | 0 | 8 | 0 |

Cofnięcie samej naprawy = pomiar PRZED (48 różnic).

## ZMIANY/COMMIT

Commit kodu: `ec53268092404a7bb117eec62c8ddf3df70e859e` (ten raport jest w osobnym, późniejszym commicie).

- `rust-port/engine/src/domain/playable/first_city.rs`: warunek profilu obronnego przy `typ_city_copy_owners` (+6/-2 linie).
- `rust-port/engine/tests/p6_d4_city_states.rs`: 5 testów.
- `rust-port/engine/tests/p6_d4_city_states_vectors/`: generator i wektory.
- `rust-port/engine/tests/suites/{README.md,g04..g12.rs}`: wynik `generate.py`. `Cargo.toml` bez zmian.

`gra/`, frontend, generator mapy i zakres poz. 27 bez zmian.

## TESTY (Rust 1.100.1, na commicie `ec53268092`)

| Bramka | Wynik |
|---|---|
| `cargo test --locked --no-fail-fast` (engine) | 53 cele, 6065 passed, 0 failed, 8 ignored |
| nowe testy `p6_d4_city_states` | 5/5 (PRZED: 4 czerwone, 1 zielony) |
| `rust-port/client`, `cargo test --locked` | 293 passed, 0 failed |
| `rust-port/view-model`, `cargo test --locked` | 160 passed, 0 failed |
| `cargo clippy --locked --all-targets -- -D warnings` (engine) | czysto |
| `cargo fmt --check` (engine) | czysto |
| `tests/suites/generate.py` | 0 zapisanych plików |
| `tests/suites/test_generate.py` | exit 0 |
| `git diff --check` | czysto |
| `check-new-code-en.mjs --mode error` | 0 trafień, 1 ostrzeżenie nieblokujące (ID tematu w linii 1 testu) |

Czas pięciu nowych testów (profil testowy, maszyna obciążona): 40 s; pomiar `--sweep` po stronie portu: 81 s.

## Uwagi

1. Port nie trzyma flagi `City.startCityState`. Test porównuje flagę webu z przynależnością właściciela do sumy obu zbiorów miast-państw. Sama flaga w stanie to osobne pozycje (D4 poz. 61 i 108).
2. Zakładanie pierwszego miasta mierzone tylko na heksie startu planu. Inne heksy pokrywa test `p6_d4_rival_distance` (poz. 30).
3. Ręczny wybór przeciwników nie był tu zmieniany (`selectedAiCivIds` puste); pokrywa go `p6_d4_start_variants`.
4. Scalenie z `claude-wip/d4-start-pierwszy` (`f34a8e2fb2`, próba `git merge-tree`): `first_city.rs` scala się bez konfliktu; konflikt tylko w `tests/suites/README.md` — uruchomić ponownie `generate.py`.
5. Sesje zapisane w porcie przed naprawą zachowują stary podział właścicieli; nie dodawałem migracji.

## Domknięcie

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO.

Katalog `.target` usunięty po każdej bramce; brak własnych procesów w tle i własnych dodatkowych worktree.
