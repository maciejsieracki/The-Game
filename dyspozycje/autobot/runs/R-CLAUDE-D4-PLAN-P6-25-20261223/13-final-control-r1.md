STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D4-PLAN-P6-25-20261223
GOAL: w repo jest aktualny dokument planu P6.25 dla generatora map: tabela modułów M00-M18 z zakresami linii webu z pinu 07d2fbd72, stanem wykonania i miejscem w porcie.

## ZMIANY/COMMIT

Oceniony stan: 48e6fde91aef15730a95010e722f3942d936249a. Merge-base z bazą: a10691f043266e8d050438450dea9eceb604975b (równy bazie). Final Control nie zmieniał kodu i nie commitował. Pomiary w świeżym worktree, usuniętym na końcu.

## Orzeczenia

1. **NAPRAW: braki opisane, ale z błędnym zakresem linii (ustalenie 1).** Zarzut jest zasadny: w pinie `listTypes` leży w `improvement-build.ts:1655-1685`, a w kodzie portu nie ma jej ani `getImprovementLockHint` (w Ruście tylko komentarz `improvement_build.rs:1644` i wpis w teście `p6_m16_doc.rs:84`). `P6-M16-ULEPSZENIA-BUDOWA-REGULY.md` (linie 77, 129, 237) potwierdza świadome odłożenie do rundy 2. Dokument mówi to teraz w wierszu M16 (linia 45), w sekcji 4 (linia 220) i przy `createImprovementBuildApi` (linia 1078). Stan „częściowy" został.
2. **NAPRAW, poprawka wykonana i sprawdzona.** Uwaga M01 i legenda były błędne. Obrona ma rację, że port `climateZoneAt` istnieje: `rust-port/renderer/src/decor/style.rs:305`, wołany w linii 336. W webie jedynym wołającym jest `render/mapRenderStyle.ts:777`. Wiersz M01 (linia 23), legenda (linia 225) i wiersz funkcji (linia 245) są zgodne z kodem. `hexHasRudaDeposit` nie ma w pinie wołających, co legenda obejmuje. Stan „zrobiony" jest uzasadniony.

## Ustalenia do naprawy

1. `dyspozycje/rust-port/p6/P6-25-MAPGEN-LINIE-07D2FBD72.md:220` i `:1078`: dokument podaje dla `listTypes` linie 1654-1684. W pinie linia 1654 jest pusta, definicja zaczyna się w 1655, a blok zamyka `});` w 1685. Ten sam błędny zakres podawał zarzut 1. Poprawka: 1655-1685 w `porty-wyjatki.tsv:36` i `zrob_dokument.py:127`, potem uruchomić `porty.py`, `zrob_dokument.py` i `kontrola_losowa.py all`. Kontrola losowa tego nie wykrywa, bo czyta tylko kolumnę linii w sekcji 5.

Błąd nie zmienia zakresów modułów, stanów ani żadnego kryterium końca, ale celem tematu są poprawne numery linii, więc warto go usunąć przed integracją.

## Kryteria końca (K1)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| 1. Wiersz dla każdego modułu: stary i nowy zakres, pliki portu, stan z dowodem | Własny skrypt porównał tabelę historyczną z sekcją 1: 26 modułów, 0 różnic w starych zakresach. `git merge-base --is-ancestor` dla każdego SHA ze `stany.json` wobec bazy: wszystkie w historii. Każdy wiersz ma stan i dowód. M12: `cluster_compute.rs:1566` ma zbiór nazw na cywilizację, a 5bba5e869 nie leży w historii gałęzi, jak pisze dokument | spełnione |
| 2. Powtarzalny skrypt, dopasowanie po funkcjach lub treści, bez nakładania, te same funkcje, wyjątki wymienione | `licz_linie.py`: rc 0, 0 błędów kontroli, deklaracje 1032 → 1090. Potem `porty.py` i `zrob_dokument.py`: rc 0, `git status` pusty, więc wynik jest identyczny z commitem. Skrypt dopasowuje deklaracje z drzewa składni i treść linii. `pomiar_przed.py`: stałe przesunięcie zostawiłoby 72 błędne funkcje z 744. Wyjątki są w sekcji 3 dokumentu (4 linie komentarza) | spełnione |
| 3. Funkcje dodane i usunięte wymienione i przypisane | Niezależny `git grep` funkcji poziomu pliku w obu pinach: dodane 31, usunięte 0, tyle samo podaje dokument. `roznice.tsv`: 58 dodanych deklaracji, 51 w modułach, 7 z plików spoza tabeli P6-25 oznaczonych „-" z powodem | spełnione |
| 4. Pliki historyczne bez zmian, dokument mówi, że je zastępuje i gdzie leżą, test zielony bez zmiany | `git diff a10691f04 HEAD` dla runu P6-M00, `rust-port`, `src-tauri` i `gra`: pusty. `git cat-file -e ae36d9ded:dyspozycje/rust-port/p6/P6-25-MAPA-GAP.md`: istnieje. Wstęp dokumentu wskazuje oba źródła. `cargo test --test p6_m00_skeleton`: 5 passed, 0 failed | spełnione |
| 5. Co najmniej 15 losowych funkcji zgodnych z pinem | `kontrola_losowa.py 30 777`: 30 funkcji z 25 modułów, 0 niezgodnych; `all`: 744 z 744. Własny skrypt: 744 wiersze, 0 błędów w liniach początku webu i w liniach portu. Mutacja jednej linii w dokumencie: kontrola zwraca rc 1 | spełnione |
| Bramki: allowlista i `git diff --check` | `git diff --name-only` wobec bazy: 0 plików poza allowlistą. `git diff --check`: rc 0 | spełnione |

Dispatch nie ma dopisków kolejnych rund. Kryteriów niemierzalnych brak.

## TESTY

- `p6_m00_skeleton`: 5 z 5. Pierwsze uruchomienie przerwał mój limit 580 s podczas kompilacji; drugie, bez tego limitu, przeszło (kompilacja 11 min 22 s).
- Cargo budowało do osobnego katalogu `wf-plan/fc-target` zamiast `.target` w worktree tematu, żeby nie ruszać tamtego worktree. Katalog usunięty.
- Innych testów Rust i clippy nie uruchamiano: dispatch uznaje je za zbędne, bo kod się nie zmienia.

BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: poprawka ustalenia 1 (Obrona), potem ponowna kontrola tego punktu
DEPLOY/PUSH: NIE WYKONANO
