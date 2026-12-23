STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D4-PLAN-P6-25-20261223
GOAL: aktualny dokument planu P6.25 dla generatora map: moduły M00-M18 z zakresami linii webu z pinu 07d2fbd72, stanem i miejscem w porcie.

ZMIANY/COMMIT: `ccd89d671ece74fe7c558c923382e8693eed206f` (dokument, skrypty i dane), potem osobny commit z tym raportem. Zmienione tylko pliki z allowlisty; kod, testy i `gra/` bez zmian.

- Dokument: `dyspozycje/rust-port/p6/P6-25-MAPGEN-LINIE-07D2FBD72.md`.
- Skrypty i dane w katalogu runu. Kolejność uruchamiania podaje sekcja 6 dokumentu.

## Wynik

Tabela ma 26 wierszy (M05, M06 i M07 są podzielone). Stary web tabeli to `edb8fb561`.

- Zrobione: 22 moduły.
- Częściowe: 4 moduły.
  - M05A i M05B: relief różni się od webu o kilka heksów na części seedów (D4-25). Przyczyny nikt jeszcze nie ustalił, więc może leżeć w innym module.
  - M12: port w bazie trzyma nazwy miast osobno dla cywilizacji. Poprawka D4-24 jest na gałęzi -fc (5bba5e869), ale nie ma jej w bazie tego tematu.
  - M16: brak trzech funkcji webu (niżej).
- Otwarte: żaden.

## Pomiar przed i po

| Pomiar | Przed (stara tabela na pinie) | Po |
|---|---|---|
| Funkcje modułów wskazane błędnie, z 744 | 94 | 0 |
| To samo po najlepszym stałym przesunięciu każdego pliku | 72 | nie dotyczy |

„Po" mierzy `kontrola_losowa.py all`: czyta gotowy dokument i sam tekst pinu z `git show`, bez drzewa składni.

## Kryteria

| Kryterium | Wynik | Dowód |
|---|---|---|
| 1. Wiersz dla każdego modułu | PRAWDA | `zrob_dokument.py` przerywa przy innym zbiorze modułów, SHA spoza historii HEAD, braku pliku portu lub testów i przy module „zrobiony" z brakującą funkcją |
| 2. Powtarzalny skrypt, bez stałego przesunięcia | PRAWDA | `licz_linie.py`: deklaracje dopasowane po nazwie (drzewo składni), pozostałe linie po treści; 0 błędów nakładania i zbioru deklaracji. Jeden wyjątek: 4 linie komentarza przeszły z M06B do M07A, razem z funkcją, którą opisują |
| 3. Funkcje dodane i usunięte | PRAWDA | dodane 58 deklaracji (31 funkcji), usunięte 0, zmienione 38; wszystkie w sekcji 2. Siedem dodanych leży w plikach spoza tabeli P6-25 i ma moduł „-" |
| 4. Pliki historyczne bez zmian, test zielony | PRAWDA | `git diff a10691f04` dla katalogu runu P6-M00 i `rust-port/` pusty; `p6_m00_skeleton` 5/5 |
| 5. Co najmniej 15 losowych funkcji | PRAWDA | 25 funkcji, po jednej z każdego modułu poza M00, który nie ma zakresu webu: 25 zgodnych; dodatkowo wszystkie 744 zgodne |

TESTY:
- `cargo test --locked --test p6_m00_skeleton`: 5 passed, 0 failed. Pierwsza próba przekroczyła limit 590 s podczas kompilacji, druga przeszła.
- Testy negatywne: przesunięcie jednej funkcji w dokumencie o linię daje 1 niezgodność; nakładający się zakres w kopii danych wejściowych daje błędy w `licz_linie.py`.
- `git diff --check` wobec bazy: czysto. Diff wobec bazy = allowlista.
- Clippy i pozostałe testy pominięte zgodnie z dispatchem (kod bez zmian).

## Uwagi

1. **Luka w porcie bez pozycji w D4 (M16).** Web od 2026-11-11 (`8f67bbcc4`) wymaga dla stadniny poza złożem konia zbudowanej własnej stadniny na sąsiednim heksie. Port nie zna tego warunku (`is_livestock_unlocked_for_placement_hex` w `improvement_build.rs`), więc od epoki Żelaza pozwala ją postawić przy trasie handlowej z końmi albo 50 koniach w magazynie. Brakuje też komunikatu blokady `getStadninaBuildBlockReason`. Wniosek z czytania kodu, nie z uruchomienia. Kierownik działu powinien zdecydować, gdzie to zarejestrować.
2. „Zrobiony" znaczy, że funkcje modułu mają odpowiednik w kodzie. Istnienie definicji sprawdza skrypt; wierność zachowania przyjęto ze STAN-MAPGEN i raportów modułów, nie mierzono jej tu ponownie.
3. Ręczne są przypisania nowych deklaracji (`nowe-przypisania.json`), odpowiedniki o innej nazwie (`porty-wyjatki.tsv`) i stany z dowodami (`stany.json`). Nowy plik `freshwater.ts` przypisałem do M16, bo służy regułom irygacji i farm.
4. Dispatch podaje listę plików w miejscu jednej ścieżki; dawny dokument leży w `ae36d9ded:dyspozycje/rust-port/p6/P6-25-MAPA-GAP.md`.
5. Numery linii portu dotyczą bazy `a10691f04` i przesuną się po scaleniu innych tematów D4. `porty.py` liczy je od nowa.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
