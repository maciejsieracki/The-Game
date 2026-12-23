STATUS: PASS
DOMAIN: PROCESS
TEMAT: R-CLAUDE-D4-PLAN-P6-25-20261223
GOAL: aktualny dokument planu P6.25 dla generatora map: tabela modułów M00-M18 z zakresami linii webu z pinu 07d2fbd72, stanem wykonania i miejscem w porcie.
ROLA: Final Control, runda 2/5, stan b4d243d4d426e9db5f24dca4e6773d92c8c26973

## Zarzuty

Brak zarzutów i odpowiedzi, więc nie ma czego orzekać (NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA: 0 / 0 / 0).

## Kryteria końca

Dispatch na gałęzi nie zawiera dopisków rund z dodatkowymi kryteriami; mierzone jest 5 kryteriów i bramki.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1. Wiersz każdego modułu: stary zakres, nowy zakres, pliki portu, stan, dowód | `zrob_dokument.py`: rc=0, zbiór modułów równy tabeli historycznej. Własny skrypt: kolumna „stary zakres" zgodna linia po linii z tabelą historyczną. `git merge-base --is-ancestor` dla każdego SHA z tabeli: wszystkie w historii bazy. Pozycje D4-24 i D4-25 istnieją w ZADANIA-DZIALOW. 733 odwołania `plik.rs:linia nazwa` z dokumentu: 0 błędnych | spełnione |
| K2. Powtarzalny skrypt dopasowuje po funkcjach lub treści; bez nakładania, te same funkcje, wyjątki wymienione | `licz_linie.py`: rc=0, 0 błędów kontroli, deklaracje 1032 → 1090. Po ponownym uruchomieniu trzech skryptów `git status --short` jest pusty (wynik identyczny). Własny skrypt (regex, bez AST): 0 zdublowanych linii, 0 deklaracji w innym module niż w starej tabeli. Wyjątek (4 linie komentarza, M06B → M07A) opisany w sekcji 3 | spełnione |
| K3. Funkcje dodane i usunięte wymienione i przypisane | `licz_linie.py`: dodane 58, usunięte 0, zmienione 38. Własny skrypt na plikach z tabeli: usunięte 0, dodane 51, bez modułu 0. Pozostałe 7 leży w plikach spoza tabeli (`terrain-names.ts` 6, `map-attack-city.ts` 1); dokument oznacza je „-" z powodem | spełnione |
| K4. Pliki historyczne bez zmian, dokument mówi, że je zastępuje i gdzie leżą; test zielony bez zmiany testu | `git diff --stat a10691f04 HEAD -- rust-port gra <run P6-M00>`: pusto. Wstęp dokumentu podaje oba źródła; `git ls-tree ae36d9ded` potwierdza dawny plan pod podaną ścieżką. `cargo test --test p6_m00_skeleton`: 5 passed, 0 failed | spełnione |
| K5. Co najmniej 15 losowych funkcji z różnych modułów zgodnych z pinem | `kontrola_losowa.py 30 987123` (inne ziarno niż domyślne): 30 funkcji z 25 modułów, 0 niezgodnych. `kontrola_losowa.py all`: 744 z 744, 0 niezgodnych | spełnione |
| Bramka: zakres = allowlista | `git merge-base HEAD <baza>` = a10691f04; `git diff --name-only`: tylko nowy dokument i katalog runu | spełnione |
| Bramka: `git diff --check` | bez uwag | spełnione |
| Zmiana rundy 2: linie `listTypes` | `git show 07d2fbd72:gra/src/map/improvement-build.ts`: `const listTypes` w linii 1655, zamknięcie `});` w linii 1685. Dokument podaje 1655-1685 w obu miejscach (sekcje 4 i 5) | spełnione |

Kryteriów niemierzalnych: brak.

## Reguła przeciw samooszukiwaniu

- Przesunięcie nie jest stałe: przynależność wynika z nazw deklaracji i treści linii, potwierdzona drugą, niezależną metodą.
- „Zrobiony" opiera się na kodzie: `zrob_dokument.py` przerywa, gdy taki moduł ma funkcję BRAK, a wskazane miejsca w porcie istnieją. Wierności wyników funkcji nie mierzono ponownie; dokument odsyła w tej sprawie do STAN-MAPGEN.
- „Częściowy" dla M16 jest prawdziwy: web w linii 1149 pinu wymaga `hasBuiltOwnStudNeighbor`, a `is_livestock_unlocked_for_placement_hex` w porcie nie ma tego warunku; port nie ma też `listTypes`.
- „Częściowy" dla M12: poprawka 5bba5e869 nie leży w bazie, zgodnie z dokumentem.

ZMIANY/COMMIT: Final Control nic nie zmieniał w kodzie ani dokumencie i nie commitował; oceniany stan b4d243d4d.
TESTY: jak w tabeli. Pozostałych testów i clippy nie uruchamiano, bo kod się nie zmienia (dispatch, BRAMKI).
BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: push -fc przez kierownika działu, potem integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
