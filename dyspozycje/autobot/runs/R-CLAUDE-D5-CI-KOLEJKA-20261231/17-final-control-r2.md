STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-20261231
GOAL: Poz. 174: czas oczekiwania jobów w kolejce (renderer, MSRV, lint i inne) na gałęzi rust-port-wip/civ3-claude-20261220 i propozycja skrócenia bez utraty pokrycia. Final Control rundy 2: sprawdzenie zarzutów 1-4 i ponowny pomiar K1-K3 na stanie 8cf0ce4300cc5b938e00d7702b1851b2ada97dca.
ZMIANY/COMMIT: Brak zmian kodu i workflowów. Stan 8cf0ce4300cc5b938e00d7702b1851b2ada97dca (gałąź claude-wip/d5-kolejka) różni się od bazy 4d028de011 wyłącznie w katalogu runu (8 plików, 381 linii dodanych); `git diff --name-only` poza katalogiem runu: pusto. `git diff --check`: czysto. Ten raport jest nieśledzony i nie został zacommitowany.
TESTY: Brak uruchomień cargo i npm (brak zmian kodu). Pomiar: odczyt REST (GET) `repos/maciejsieracki/The-Game/actions/runs` z branch=rust-port-wip/civ3-claude-20261220, per_page=100, strony 1-8 (800 przebiegów, najstarszy 2026-12-24); `actions/runs/{id}/jobs` dla 14 przebiegów z próby. Szczegóły w tabeli K1 poniżej.
BLOKADY: Brak blokad technicznych. Nieustalone (nazwane, nie mierzalne przez API): limit równoległych jobów organizacji; czas CPU (user) jobów; zysk P1 (brak pomiaru kosztu równoległości). Decyzje właściciela, które pozostają otwarte: P1 (grupa współbieżności dla wip), P3 (przeniesienie części rust-engine).
RUNDY: 2/10
NASTĘPNY KROK: Brak poprawek wymaganych przed integracją. Orkiestrator przekazuje do właściciela decyzje P1 i P3; zmiany workflowów wyłącznie po tych decyzjach i w osobnym temacie.
DEPLOY/PUSH: NIE WYKONANO

---

## 1. Werdykty per zarzut

Zarzut 1 (P4: zakres pracy na push, "330-360 s" i "323-361 s" w 12-obrona-r1.md): NAPRAW (zapis) + ODDAL (propozycja wartości).
- Ponowny pomiar z API (14 przebiegów, Tools tests + Fixture generators, 7 przebiegów): suma pracy na przebieg = 361 (run 375), 332 (377), 323 (379), 338 (382), 345 (384), 323 (393), 346 (412). Min 323, max 361, suma 2368 s. Zakres "323-361 s" podaje 14-operator-r2.md:65 w obecnym stanie oraz 12-obrona-r1.md:34; obie wartości są zgodne z danymi (346 z przebiegu 412 mieści się w zakresie).
- Propozycja "346-364 s" jest błędna: 346 to suma jednego przebiegu (412), a 364 nie występuje w danych. Wartość powstaje z mediany Tools tests (127 s) + mediany Fixture (219 s) oraz maksimów (132 + 232), czyli z sum różnych przebiegów.
- Zarzut o 12-obrona-r1.md (pkt 3, "323-361 s") odrzucony: wartość zgodna z danymi, plik bez zmian.
- Pozostały zapis "330-360 s" z zarzutu nie występuje już w 14-operator-r2.md; w commicie 8cf0ce jest "323-361 s".

Zarzut 2 (niejednoznaczne numery przebiegów): NAPRAW.
- Sprawdzone w 14-operator-r2.md: linia 19 (Rust lint nr 371 z run_id 53037643920; Tools tests nr 371 z run_id 53031446654, created 20:13:35Z, poza przedziałem), linie 20, 23, 33, 34 (Tools tests nr 429/430/432 z run_id), linia 7, 25, 60 (Rust engine nr 1233, run_id 53037643924), linia 21 (run_number z workflow i odesłaniem do 20-proba-runy-r1.tsv), linia 71 (konwencja numeracji). Każdy numer ma nazwę workflow albo run_id. Potwierdzone w API: run 371 Rust lint ma updated_at 22:37:54Z, run 430 updated_at 22:37:06Z, run 432 created_at 22:37:05Z.

Zarzut 3 (raport r2 nie jest samodzielny): NAPRAW (wariant nagłówka z zarzutu).
- Nagłówek 14-operator-r2.md:4 brzmi "poprawka do rundy 1; nie zastępuje 10-operator-r1.md", i wskazuje, gdzie są tabela K1 per job, pełna lista K2 i propozycje K3. Ten zapis jest zgodny z zawartością pliku. Kontrakt raportu (STATUS...DEPLOY/PUSH) jest w 14-operator-r2.md spełniony. Nie jest to zatem wada, która wymaga kopiowania tabeli.

Zarzut 4 (wiersz "Ignored tests ${{ matrix.grupa }} (manual)"): NAPRAW.
- 21-proba-joby-r1.tsv, wiersz 12 (run 369): w API conclusion=skipped, started_at = created_at, completed_at 1 s przed started_at. Wiersz oznaczony "[POMINIĘTY: conclusion=skipped, bez pracy runnera; poza statystykami]"; dane z API nie zmienione (potwierdzone). Liczby: 32 wiersze, 1 pominięty, 31 jobów z pracą runnera (7 Tools tests, 7 Fixture generators, 17 jobów n=1). Zgodne z 14-operator-r2.md:72.

## 2. K1: pomiar ponowny (kryterium: >=30 przebiegów, kolejka i praca per job, mediana i maksimum, numery przebiegów)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| Próba >= 30 przebiegów z gałęzi, okno created_at [2026-12-31T20:16:24Z, 2026-12-31T22:33:13Z] | `gh api repos/.../actions/runs?branch=rust-port-wip/civ3-claude-20261220` (strony 1-8). W oknie 54 przebiegi wszystkich workflow, 34 Tools tests (26 cancelled, 7 success, 1 w kolejce: 429) | spełnione |
| Zgodność 20-proba-runy-r1.tsv z API | 40 wierszy; 40/40 run_id istnieje w API; 40/40 conclusion zgodny (26 cancelled, 14 success) | spełnione |
| Wyciąg 22-okno-api-r2.tsv (41 zakończonych w oknie, po wykluczeniu 371 = 40) | Ponowne liczenie z API: 42 zakończone w oknie obecnie (dochodzi 586, który w chwili pomiaru był in_progress); bez 371 i 586 zgadza się z 41/40 w chwili pomiaru | spełnione |
| Kolejka i praca per job (mediana, maksimum), 32 wiersze jobów z 14 przebiegów | `gh api repos/.../actions/runs/{id}/jobs` dla 14 przebiegów (ID z 21-proba-joby-r1.tsv); wyliczenie: kolejka = started_at - created_at, praca = completed_at - started_at | spełnione (tabela poniżej, zgodna z 14-operator-r2.md:25) |
| Numery przebiegów w raporcie | 14-operator-r2.md i 20/21/22-*.tsv podają run_number i run_id | spełnione |

Tabela ponownego pomiaru (sekundy):

| Job | n | kolejka mediana / max | praca mediana / max |
|---|---|---|---|
| Tools tests (node --test) | 7 | 342 / 2153 | 127 / 132 |
| Fixture generators | 7 | 54 / 1820 | 219 / 232 |
| Public parity, tests, clippy and benchmarks (run 1233) | 1 | 1808 / 1808 | 2583 / 2583 |
| Native Windows parity (run 1233) | 1 | 434 / 434 | 3682 / 3682 |
| gpu3d tests on lavapipe (run 369) | 1 | 1735 / 1735 | 1162 / 1162 |
| Typecheck i harness:mapa-duza (run 431) | 1 | 318 / 318 | 743 / 743 |
| bridge contract (run 336) | 1 | 251 / 251 | 669 / 669 |
| Tauri Windows cargo check (run 307) | 1 | 744 / 744 | 251 / 251 |
| Shared direct dependency versions (run 307) | 1 | 1989 / 1989 | 46 / 46 |
| Lint added lines for Polish letters (run 398) | 1 | 1825 / 1825 | 159 / 159 |
| Guard - test steps after a lint step (run 1233) | 1 | 1738 / 1738 | 54 / 54 |
| civ-i18n (run 1233) | 1 | 2232 / 2232 | 57 / 57 |
| civ-engine on MSRV 1.88 (run 296) | 1 | 1186 / 1186 | 129 / 129 |
| civ-desktop on MSRV 1.88 (run 296) | 1 | 3642 / 3642 | 233 / 233 |
| MSRV 1.88 check (rust-port/client) (run 296) | 1 | 2669 / 2669 | 94 / 94 |
| Declaration guard (run 296) | 1 | 3093 / 3093 | 57 / 57 |
| MSRV 1.88 check (renderer/tools/web_compare/engine_inputs) (run 296) | 1 | 3456 / 3456 | 92 / 92 |
| MSRV 1.88 check (rust-port/view-model) (run 296) | 1 | 3505 / 3505 | 64 / 64 |
| MSRV 1.88 check (rust-port/i18n) (run 296) | 1 | 3313 / 3313 | 55 / 55 |

Liczby n=1 są orientacyjne, nie statystyką. Wiersz skipped (run 369, Ignored tests) pominięty w statystykach. Dla Tools tests i Fixture generators liczby zgadzają się z tabelą w 14-operator-r2.md:25.

Uwaga metodologiczna: tabela K1 z 10-operator-r1.md nie została porównana wiersz po wierszu (katalog raportów nie był czytany jako źródło); wartości, które przywołują 14-operator-r2.md i 12-obrona-r1.md, zostały zweryfikowane z API.

## 3. K2: przyczyna oczekiwania

- Dowód concurrency: `.github/workflows/tools-testy.yml:47-49` (group per workflow i ref; cancel-in-progress = ref != wip, czyli false dla gałęzi wip). Ta sama konstrukcja w 12 innych plikach (grep: `cancel-in-progress` w 14 plikach, wyjątek code-language.yml:28 dla pull_request). `.github/workflows/tauri-gpu3d.yml:128-133` (komentarz o zachowaniu kolejki: co najwyżej jeden pending na grupę, starszy pending anulowany).
- Anulowania: 26 z 26 anulowanych przebiegów Tools tests w oknie nie ma żadnego jobu (API jobs total_count = 0); updated_at każdego z nich wypada 1 lub 2 s po created_at następnego przebiegu w grupie (sprawdzone dla wszystkich 26). To jest zgodne z mechanizmem pending-replacement GitHub Actions, a nie z konfiguracją w repo.
- Oczekiwanie jobów (kolejka do 3642 s): wszystkie joby jednego przebiegu mają identyczne created_at; w workflowach msrv.yml, rust-engine.yml, tools-testy.yml nie ma `needs:` (grep), więc oczekiwanie nie wynika z zależności, tylko z dostępności runnerów. Limit równoległych jobów organizacji nie jest widoczny przez API i pozostaje nazwany jako nieustalony. Logi nie były dostępne.

## 4. K3: propozycje

- P1 (grupa współbieżności dla wip): zysk nie zmierzony (anulowane przebiegi nie zajmowały runnerów, bo nie miały jobów); koszt: równoległość runnerów, nie zmierzony. Decyzja właściciela. Zmiana wyrażenia cancel-in-progress nie usuwa zjawiska, bo już daje false. Ocena: poprawnie opisane.
- P2 (paths dla Tools tests): zysk ok. 127 s pracy na przebieg; koszt: możliwe pominięcie testów czytających pliki z całego repo. Nie zmieniać bez decyzji. Ocena: poprawnie opisane.
- P3 (przeniesienie części rust-engine): koszt = utrata pokrycia na push; przebieg 1233 ma 6376 s pracy (Guard 54 + Public parity 2583 + civ-i18n 57 + Native Windows 3682; suma zgadza się z API). Decyzja właściciela; rust-engine.yml w osobnym scaleniu. Ocena: poprawnie opisane.
- P4 (liczba przebiegów): każdy zbędny push to 323-361 s pracy runnerów (Tools tests + Fixture generators), patrz zarzut 1. Ocena: poprawnie opisane.
- Brak zmian w workflowach w tym temacie, więc actionlint i tools/**/*.test.mjs nie były wymagane.

## 5. Zakres i izolacja

- Allowlista: poza katalogiem runu nie zmieniono żadnego pliku (`git diff --name-only 4d028de011 8cf0ce4300`). `git diff --check` czysto.
- Worktree weryfikacyjny (detached 8cf0ce4300) usunięty. Worktree tematu (claude-wip/d5-kolejka) nie był modyfikowany poza zapisem tego raportu.
- Nie wykonano push, merge, PR, zmian w gra/, uruchomienia natywnej aplikacji Tauri ani cargo.

## 6. Uwagi (nie blokują integracji)

- U1: 14-operator-r2.md nie powtarza przyczyny długiej kolejki (K2) poza odesłaniem do 10-operator-r1.md. Ustalenie z sekcji 3 powyżej jest zgodne z danymi; nie wymaga poprawki przed integracją.
- U2: Wartość "346-364 s" z zarzutu 1 nie jest przyjęta; zapis "323-361 s" jest poprawny.
- U3: CPU (user) nadal nieobecny w danych (API); zgodnie z raportem.
