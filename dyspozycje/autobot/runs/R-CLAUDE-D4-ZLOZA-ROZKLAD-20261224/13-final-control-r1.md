STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-D4-ZLOZA-ROZKLAD-20261224
GOAL: Rozkład złóż w porcie jest taki sam jak w webie (pin 07d2fbd72) na wielu seedach i trzech poziomach zasobów, a strzeże tego szybki test ze statystyką z uruchomionego pinu.
ZMIANY/COMMIT: oceniany stan 072ab52ad8a34d674b8613ffcfebc30d9f7df863; Final Control nie zmienia kodu i nie commituje. Merge-base z bazą = 826b1c77bec6136061b2fb327b53d048004bd45b. 19 plików, wszystkie z allowlisty; zmian w gra/ i rust-port/engine/src: 0.

## Zarzuty
Brak zarzutów, więc brak orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca
Pomiar w świeżym worktree. Mój przebieg używa własnych seedów (410203, 410219, 410227, 410239, 410251, 777013), innych niż w wektorach tematu.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Pomiar web i port | `gen_deposit_stats.mjs` (kod pinu z `git archive`) i jednorazowy test portu na module `stats.rs`/`canon.rs`: 4 typy × Malenki i Mały × (5 seedów Normalnie, 2 Mało, 2 Dużo) + Standardowy × 4 typy = 76 map, rozbieżnych 0. Ustawienia kreatora sprawdzone w pinie: newGameFlow.ts:467-477, 773-792, 2108-2185 i main.ts:44955-44964. Seedów wektorów (20011, 20029, 333667) nie używa żaden istniejący test. Limit 10 min: uwagi niżej | spełnione |
| 2. Statystyki i skrót mapy | Przegląd `stats.rs` i `depositStats`: `field` i `overlay` osobno, każde według terenu; `eras`, `coverage`, skrót pełny i 9 części mapy. Na 76 mapach równe wszystkie liczby i skróty | spełnione |
| 3. Rozbieżności naprawione | 0 rozbieżności na 76 mapach i 16 mapach wektorów; `src/` bez zmian | spełnione (brak rozbieżności) |
| 4. Nowy test | `cargo test --locked --test p6_d4_deposit_stats`: 5 passed, 0 ignored, 56,6 s (profil test, jak w CI). 16 map; test sam sprawdza co najmniej 2 seedy i 3 poziomy na typ. Wektory wygenerowane ponownie z pinu: `cmp` bajt w bajt identyczne. Komunikat np. `field glina@laka: port 140, web 141` | spełnione |
| 5. Tabela i sprawdzenie sensu | Tabela policzona samodzielnie (niżej), web = port. Na wodzie 0. Poza regułą terenu 0, z wyjątkiem gliny i soli na mapie Ziemia (zachowanie webu). `pomiar/tabela.txt` jest w commicie; treści raportu i plików pomiaru nie czytałem (zakaz z zadania), więc tabeli autora nie porównałem ze swoją | spełnione co do treści |
| 6. Nietautologiczność | 3 własne mutacje, każda daje rc=101: rzadkość złota ×1,1 (3 testy czerwone); konie na łące zamiast równiny (4 czerwone); pokrycie siatki tylko dla mas od 80 heksów zamiast 8, coverage.rs:61 (3 czerwone). Cofnięte przez kopię pliku, `git status` czysty | spełnione |
| 7. Zielone testy | nowy test 5/5; `suite_g04 p6_d4` 33/33 (golden_maps 76x52, 108x74, 168x120 i genopts_session); `suite_g06 p6_m02` 34/34 (w tym deposit_river); `suite_guard` 7/7 | spełnione |

Kryteriów niemierzalnych: brak.

## Tabela rozkładu (moje 76 map; średnio na 1000 heksów lądu; web i port identyczne)
Opisuje web, nie jest propozycją zmian. Kolumny „nakł.” to nakładka, pozostałe to pole zloze.

| Typ / zasoby | Mapy | miedź | żelazo | glina | sól | cyna | złoto | nakł. glina | nakł. konie | Pełne komórki siatki |
|---|---|---|---|---|---|---|---|---|---|---|
| kontynenty / Mało | 4 | 38,1 | 19,9 | 92,4 | 28,0 | 20,6 | 4,7 | 56,5 | 5,7 | 134/134 |
| kontynenty / Normalnie | 11 | 58,6 | 20,7 | 149,3 | 31,5 | 19,8 | 4,8 | 97,3 | 6,0 | 406/406 |
| kontynenty / Dużo | 4 | 81,5 | 24,4 | 206,6 | 46,6 | 20,8 | 4,9 | 119,8 | 7,1 | 134/134 |
| pangea / Mało | 4 | 25,9 | 8,0 | 49,0 | 7,1 | 8,8 | 3,3 | 30,1 | 4,4 | 99/99 |
| pangea / Normalnie | 11 | 42,5 | 8,8 | 80,5 | 9,2 | 10,9 | 4,0 | 47,2 | 6,2 | 314/314 |
| pangea / Dużo | 4 | 61,8 | 10,7 | 108,5 | 12,9 | 11,1 | 4,4 | 72,8 | 8,4 | 99/99 |
| wyspy / Mało | 4 | 45,0 | 25,0 | 78,5 | 38,9 | 26,0 | 3,7 | 66,6 | 3,9 | 285/285 |
| wyspy / Normalnie | 11 | 62,3 | 22,2 | 138,6 | 47,4 | 22,0 | 5,0 | 100,2 | 5,9 | 774/774 |
| wyspy / Dużo | 4 | 91,8 | 28,7 | 176,4 | 67,8 | 27,4 | 5,9 | 140,5 | 6,4 | 285/285 |
| ziemia / Mało | 4 | 36,9 | 17,1 | 77,6 | 34,2 | 19,8 | 6,0 | 65,4 | 5,7 | 56/56 |
| ziemia / Normalnie | 11 | 61,7 | 18,6 | 129,2 | 38,0 | 18,9 | 6,6 | 108,0 | 6,1 | 163/164 |
| ziemia / Dużo | 4 | 94,7 | 22,3 | 166,1 | 57,5 | 18,7 | 2,7 | 145,0 | 10,3 | 56/56 |

- Węgla nie ma nigdzie: rzadkość 0 w `map-gen-params.json`. Koni w polu zloze jest 0, są tylko w nakładce.
- Ziemia, złoża poza regułą: glina 1660 i sól 80 na 19 mapach, identycznie w porcie. Web po rozmieszczeniu złóż wywołuje jeszcze `ensureRiverOutlets` i `finalizeCoastAndInlandWater` (generator.ts:715, 718). Test dopuszcza ten wyjątek tylko dla gliny i soli na Ziemi.
- Jedna komórka siatki bez cyny (standardowy-ziemia-410203) także jest taka sama w webie i porcie.

TESTY: jak w kryteriach 4, 6 i 7. Ponadto `cargo fmt --check` rc=0; `cargo clippy --locked --all-targets -- -D warnings` rc=0; `git diff --check` czysty; `python3 tests/suites/generate.py` zapisał 0 plików (wynik generatora zatwierdzony).

Uwagi do pomiaru (nie do naprawy):
- Limit 10 min na mapę webu. W pierwszym przebiegu, przy obciążeniu maszyny około 8-12 na 4 rdzeniach, 8 map wysp (7 Małych, 1 Standardowa) przekroczyło 600 s. Powtórzyłem je z limitem 3000 s: 7 Małych trwało 383-495 s, czyli w limicie; Standardowa 168x120 trwała 1072 s. Według reguły dispatchu mapa standardowy-wyspy-410203 jest NIE_ZMIERZONO w limicie. Poza limitem została zmierzona i jest równa portowi (full=79326aa6221c4608).
- Zgodności z Rust 1.88 nie skompilowałem (dostępny tylko toolchain 1.97). W przeglądzie nowych plików nie widzę API nowszego niż 1.88.
- Moja pierwsza wersja mutacji 3 nie trafiła wzorcem w kod (test został zielony, bo kod był bez zmian), a druga objęła też las i została przerwana. W tabeli jest wynik trzeciej, ograniczonej do coverage.rs:61.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
