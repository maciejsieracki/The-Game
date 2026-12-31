# 33 — Final Control, runda 6 — R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-STAN-CI-ODSWIEZENIE-20261230
GOAL: STAN-CI.md pokazuje aktualne czasy, czerwone przebiegi i koszt CI, z datą odczytu i numerami przebiegów.
ZMIANY/COMMIT: oceniony stan 81455039734db707b803359d84b310f2cc1501ed (claude-wip/d5-stan-ci). Final Control nie zmieniał kodu i nie commitował; zapisano tylko ten raport (niezacommitowany).

## Stan repo

- Merge-base ze BAZĄ i z `origin/rust-port-wip/civ3-claude-20261220` (154586494c): ede6ee32fc (= BAZA).
- `git diff --name-only ede6ee32..HEAD`: `dyspozycje/autobot/workflow/STAN-CI.md` i 13 plików katalogu runu. Zgodne z allowlistą.
- `git diff --check ede6ee32..HEAD`: czysto.
- Wip od bazy nie zmienił STAN-CI.md ani katalogu runu; w `.github` zmienił tylko `rust-renderer.yml`.

## Orzeczenia per zarzut

1. NAPRAW (zarzut zasadny; poprawka wykonana i potwierdzona). W liniach 28–62 `grep -c 'warn mode'` = 0; „stare dane” bez trafień. Pozostałe 2 trafienia (linia 22: o usunięciu wierszy; linia 175: koszt historycznych przebiegów w (d)) są prawdziwe.
2. NAPRAW (zasadny; wykonane). „tabeli historii” i 50849363609 bez trafień. Jedyne „historii” (linia 146) to historia git.
3. NAPRAW (zasadny; wykonane). „Przeliczenie”, „41 przebieg”, „110 job” bez trafień. Mój pomiar: 42 przebiegi i 111 par, czyli liczby z zarzutu są poprawne, a dokument już ich nie podaje.
4. NAPRAW (zasadny; wykonane). Linia 112: „w trybie blokującym”; `code-language.yml` na 154586494c ma job „(blocking)” i `--mode error`.
5. NAPRAW (zasadny; wykonane). N1–N3 są w liniach 127–129 (nad 156), wiersz 51614562233 w linii 143 (nad 158).

Żaden zarzut nie wymaga dalszej pracy. Żaden nie idzie do decyzji człowieka.

## Kryteria końca (K1), pomiar na 81455039734

Dane: `gh api -X GET …/actions/runs?branch=rust-port-wip/civ3-claude-20261220` (paginacja, 819 przebiegów) oraz `…/runs/<id>/jobs` i `…/jobs/<id>/logs`; porównanie własnymi skryptami.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
| --- | --- | --- |
| Y1: dla każdego workflow czasy jobów z co najmniej 3 ostatnich zielonych przebiegów, z numerami (z dopiskiem r6: mniej niż 3 zielone = wszystkie z adnotacją) | Skrypt porównał tabelę (a1) z API: 13/13 plików z `.github/workflows`, wszystkie joby, 42 przebiegi, 111 par. Numer, conclusion i czas każdej pary zgodne (0 rozbieżności). Listy to kolejne najnowsze zielone; nowsze są tylko tools-testy nr 36 i 37, utworzone 18:54Z i 19:05Z, po zapisanym odczycie 18:48Z. tauri-windows ma 1 przebieg (nr 3), z adnotacją. | spełnione |
| Y1 (dopisek r6): usunięte DECISION_REQUIRED z wiersza tauri-windows | `grep -c DECISION STAN-CI.md` = 0 | spełnione |
| Y2: czerwone przebiegi od poprzedniego odczytu (05:43:08Z) z przyczyną z logu albo „nie ustalono” | API: 15 przebiegów `failure` po 05:43:08Z, wszystkie 15 w dokumencie. Plus 51614562233 (anulowany z czerwonym jobem), też opisany. Logi czerwonych jobów pobrane: sygnatury N1, N2, N3, N4 i `map_flat` FAIL zgodne z dokumentem; 51610314403 opisany jako „nie ustalono”. | spełnione |
| Y2 (dopisek r4): anulowane jako pozycja zbiorcza: liczba, sposób liczenia, „przyczyny nie ustalono” | API: 84 `cancelled` od 05:43:08Z do 18:18:00Z, w tym 21 w luce, reszta 63. Linia 158 podaje 84/21/63, sposób i „nie ustalono”. | spełnione |
| Y3: koszt na typ systemu policzony jawnie; porównanie z poprzednim odczytem | Niezależne przeliczenie tabeli (d): 280 przebiegów, Linux 3113,6 min, Windows 761,9 min, wiersze zgodne (Bridge 279,45, w dokumencie 279.5). Stary odczyt `ci-raport-koszt-push-odczyt-2.json`: 5669 s i 3207 s = 94,48 i 53,45 min, zgodne. | spełnione |
| Y3 (dopisek r4): jeden zbiór, granice i liczba przebiegów podane, liczby ze skryptu | Odtworzony zbiór: 337 = 269 success + 11 failure + 57 cancelled; dolna granica 15:26:30Z, run 391, id 51614562233; górna 18:11:50Z. Zgodne z dokumentem. | spełnione |
| Y4: żadnych zmian poza STAN-CI.md i katalogiem runu; `git diff --check` | jak w „Stan repo” | spełnione |

Niemierzalne lub zmierzone częściowo:

- Tabela (a) i szacunek per push (167,4 / 59,2 min): migawka narzędzia z 18:11:22Z, jej wynik nie jest w repo, a okno „337 najnowszych” od tego czasu się przesunęło. Nie odtwarzałem.
- Dopisek r4 „wymaganie prostoty”: nie ma progu liczbowego. Sprawdziłem tylko usunięcie fragmentów z zarzutów.
- Twierdzenie z (d), że plik odczytu leży w scratchpadzie operatora r4: nie sprawdzałem; liczby potwierdziłem niezależnie z API.

## Uwagi (nie blokują integracji, poza kryteriami Y1–Y4 i poza zarzutami)

- STAN-CI.md, sekcja (b): brak wpisów dla `msrv.yml` i `tools-testy.yml` (11 z 13 workflow). Linia 107 wskazuje jako źródło commit 73626cdcf, a listy `paths:` na wip są dziś szersze (np. `frontend-v2.yml`, `rust-renderer.yml`); linie 112 i 116 opisują już stan nowszy niż to źródło. To treść przeniesiona z poprzedniej wersji. Proponuję osobny temat na odświeżenie (b).
- STAN-CI.md:119: „w próbie jest jeden przebieg” dla tauri-windows. Przebieg z 2026-12-20 nie należy do próby z linii 19 (od 2026-12-24T15:07:11Z); powinno być „na gałęzi”.

TESTY: pomiary jak wyżej. Cargo i npm nie były potrzebne. Aplikacji Tauri nie uruchamiano. Worktree kontrolny usunięty.
BLOKADY: brak.
RUNDY: 6/10.
NASTĘPNY KROK: integracja przez orkiestratora.
DEPLOY/PUSH: NIE WYKONANO.
