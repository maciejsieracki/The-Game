STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PARTII-26-20270101
GOAL: Poz. 247: po partii 26 zmierzyć czasy jobów CI z 10 przebiegów gałęzi rust-port-wip/civ3-claude-20261220 (gh api, tylko odczyt) i porównać z poz. 211 (raport R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101). Tylko raport, bez zmian kodu.
ZMIANY/COMMIT: allowlista = katalog runu. Dodany plik dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-PO-PARTII-26-20270101/10-operator-r1.md. Brak zmian w gra/, workflowach, tools/ i dokumentach poza katalogiem runu. SHA commita: pole commit w wyniku operatora (commit zawiera ten plik). Baza: 683017dbb3 (dispatch), partia 26: 86c5e1fc99 (scalenie wip partii 26, jest przodkiem HEAD gałęzi rust-port-wip/civ3-claude-20261220 w FETCH_HEAD).

## Pomiar PRZED (2027-01-01 ok. 22:53–22:55 UTC, gh run list + gh api .../actions/runs/<id>/jobs)

Źródło: `gh run list --branch rust-port-wip/civ3-claude-20261220 --limit 100` (100 ostatnich przebiegów), filtr: SHA przebiegu jest potomkiem 86c5e1fc99 (`git merge-base --is-ancestor`).

Wynik filtra: po partii 26 są 12 przebiegów (SHA 079d297445 i ac5363bd5b). Z nich ZAKOŃCZONY jest 1 (53212311451, Cargo --locked guard, success). Pozostałe 11 jest w kolejce lub w toku (queued / in_progress). Brak anulowań i brak rerunów.

Ostatnie 10 przebiegów (`--limit 10`, ta sama reguła co w poz. 211) to właśnie te przebiegi po partii 26:

| Run ID | SHA | Workflow | Stan (22:55 UTC) |
|---|---|---|---|
| 53212329633 | ac5363bd | Tools tests | queued |
| 53212311486 | 079d2974 | MSRV 1.88 | queued (część jobów zakończona) |
| 53212311466 | 079d2974 | Rust engine (Linux + Windows parity) | queued (część jobów w toku) |
| 53212311469 | 079d2974 | Rust lint | queued (część jobów w toku) |
| 53212311434 | 079d2974 | Tauri Windows cargo check | queued (1 job zakończony) |
| 53212311527 | 079d2974 | Tools tests | in_progress |
| 53212311480 | 079d2974 | Bridge contract | in_progress |
| 53212311461 | 079d2974 | Frontend v2 | in_progress |
| 53212311451 | 079d2974 | Cargo --locked guard | completed, success |
| 53212311513 | 079d2974 | Code language | in_progress |

Przebiegi 53212311425 (Rust renderer), 53212311499 (Tauri gpu3d) także należą do zbioru po partii 26 i są w toku lub w kolejce.

## K1. Liczba przebiegów po partii 26

- Przebiegów po partii 26: 12 (z tego 1 zakończony). Próba 10 zakończonych przebiegów NIE ISTNIEJE w tym momencie.
- Nie dopełniono starszymi przebiegami (przed partią 26) i nie liczono przebiegów w toku jako zakończonych.
- Mediana i maksimum na job nie mogą być policzone z tej próby. Tabela K2 poniżej jest więc tylko zestawieniem pojedynczych zakończonych jobów.

## Zakończone joby po partii 26 (API: completed_at − started_at, sekundy; n=1 na job)

| Run | Job | Wynik | Czas |
|---|---|---|---|
| 53212311486 | Declaration guard (rust-version and toolchain pins) | success | 28 s |
| 53212311486 | MSRV 1.88 check (rust-port/i18n) | success | 64 s |
| 53212311486 | MSRV 1.88 check (rust-port/view-model) | success | 54 s |
| 53212311486 | MSRV 1.88 check (rust-port/client) | success | 77 s |
| 53212311466 | civ-i18n (fmt, test, clippy) | success | 55 s |
| 53212311434 | Shared direct dependency versions match across lockfiles | success | 45 s |
| 53212311425 | Guard - test steps after a lint step still run | success | 41 s |
| 53212311451 | Every resolving cargo command uses --locked; lockfiles are current | success | 54 s |
| 53212311499 | Ignored tests (manual) | skipped | 0 s |

Każdy z tych jobów ma n=1. Nie są to te same joby co w poz. 211, więc nie ma z czym ich porównać w sensie mediany.

## K2. Porównanie z poz. 211 (baza: R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101/10-operator-r1.md)

Dane z poz. 211 (przed partią 26, przebiegi 10:56–12:06 UTC):
- Tools tests: n=8, mediana 129 s, max 141 s.
- Fixture generators: n=8, mediana 218,5 s, max 450 s (outlier 53132027561).
- Bridge contract: n=1, 993 s.

Po partii 26 żaden z jobów Tools tests, Fixture generators ani Bridge contract nie jest zakończony w zbiorze 12 przebiegów. Porównanie mediany lub maksimum z poz. 211 jest więc niemożliwe. Nie wyciągam wniosków o zmianie czasów CI: dane są niewystarczające.

Uwaga metodyczna: w momencie pomiaru wszystkie przebiegi po partii 26 pochodzą z jednego pusha (079d2974) i jednej kolejki runnera. Czasy zakończonych jobów (np. 28–77 s) dotyczą innych workflow niż w poz. 211, więc nie są to czasy porównywalne.

Przebiegi czerwone i anulowane: w zbiorze po partii 26 brak czerwonych i anulowanych przebiegów; jeden zakończony przebieg jest zielony. Czerwone Tools tests (np. 53209400166, 53208759089, 53208052488) są przed partią 26 i nie wchodzą do pomiaru.

Czas CPU (user): nie mierzono, bo pomiar jest z API, a nie lokalnie. Uruchomienie lokalne nie było potrzebne.

## Pomiar PO

- Ten sam zakres i te same reguły. Przebiegi w toku w momencie PRZED nadal nie są zakończone, więc pomiaru PO nie wykonano w tym cyklu.
- Żeby mieć K1 spełnione (10 zakończonych przebiegów po partii 26), trzeba poczekać, aż kolejka po pushu 079d2974 się zamknie. To jest decyzja orkiestratora (agenci nie uruchamiają rerunów ani nie wymuszają przebiegów CI).

## TESTY

- K1: dane z API (gh run list, gh api .../jobs), tylko odczyt. Wynik: 12 przebiegów po partii 26, 1 zakończony. Próba 10 zakończonych nieosiągalna.
- K2: tabela pojedynczych jobów, porównanie z poz. 211 niemożliwe (brak zakończonych jobów o tych samych nazwach).
- K3: `git diff --check 683017dbb3 HEAD` → rc=0, bez wyjścia (czysto). Bramka `node tools/i18n/check-new-code-en.mjs --base 683017dbb3 --head HEAD` → `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; own commits 1; mode=error`, 0 trafień.
- Cargo: nie uruchamiano (brak zmian kodu). Prywatny CARGO_TARGET_DIR nie powstał.
- npm ci: nie wykonywano (brak zmian we frontendzie).

## BLOKADY

- Brak technicznych blokad wykonania.
- Próba 10 zakończonych przebiegów po partii 26 jest niedostępna w tej chwili: 11 z 12 przebiegów jest w kolejce lub w toku. Raport wymaga ponownego pomiaru, gdy kolejka się zakończy. Agenci nie uruchamiają rerunów CI.
- Brak pomiaru porównawczego z poz. 211 dla Tools tests, Fixture generators i Bridge contract.

## RUNDY

1/10

## NASTĘPNY KROK

Orkiestrator decyduje, czy ponowić pomiar K1/K2 po zakończeniu kolejki przebiegów z 079d2974 (co najmniej 10 zakończonych przebiegów po partii 26). Do tego czasu poz. 247 pozostaje otwarta jako częściowa. Nie wdrażać wniosków z poz. 211 (K2.1a/b, K2.2a) na podstawie tego raportu.

## DEPLOY/PUSH: NIE WYKONANO
