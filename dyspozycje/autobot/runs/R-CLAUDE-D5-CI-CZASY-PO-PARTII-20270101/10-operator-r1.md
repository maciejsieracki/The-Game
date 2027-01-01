STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101
GOAL: Poz. 211: czasy jobów CI z ostatnich 10 przebiegów gałęzi rust-port-wip/civ3-claude-20261220 (gh api, tylko odczyt), trzy najwolniejsze joby i propozycja skrócenia bez wyłączania testów. Tylko raport, bez zmian kodu.
ZMIANY/COMMIT: allowlista = katalog runu. Dodany plik dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101/10-operator-r1.md. Zmian w gra/, workflowach ani tools/ brak. Commit: patrz sekcja SHA na końcu raportu.

## Pomiar PRZED (2027-01-01 ok. 12:06 UTC, gh run list + gh api .../actions/runs/<id>/jobs)

Baza: 80a3cf45232d423586c88a18f94c926ab0527306. Przebiegi: 10 z `gh run list --branch rust-port-wip/civ3-claude-20261220 --limit 10`.

| Run ID | SHA | Workflow | Stan | Start |
|---|---|---|---|---|
| 53136046722 | 80a3cf45 | Tools tests (zawiera Fixture generators) | in_progress (nie anulowany) | 12:06:12 |
| 53134401604 | 505ab854 | Tools tests | success | 11:50:34 |
| 53134123926 | 3e8faf5f | Tools tests | success | 11:47:54 |
| 53132027561 | 27b0076d | Tools tests | success | 11:28:22 |
| 53131962966 | 06de08b3 | Tools tests | success | 11:27:44 |
| 53130845390 | 500b8405 | Tools tests | success | 11:17:16 |
| 53129353504 | 75919bf0 | Tools tests | success | 11:03:30 |
| 53128789924 | 1b646702 | Tools tests | success | 10:58:26 |
| 53128633502 | 135d908b | Tools tests | success | 10:56:49 |
| 53128574614 | 570ef9be | Bridge contract | success | 10:56:14 |

Anulowane: brak. Rerunów: brak. Przebieg 53136046722 jest w toku, więc nie wchodzi do statystyk.

### K1. Czasy jobów (ze znaczników started_at / completed_at z API, sekundy)

| Job (workflow) | Przebiegi zakończone | min | mediana | max |
|---|---|---|---|---|
| Tools tests (node --test, every tools/**/*.test.mjs) | n=8 | 115 s (1:55) | 129 s (2:09) | 141 s (2:21) |
| Fixture generators (byte for byte, CI + LOCAL + REPIN) | n=8 | 202 s (3:22) | 218 s (3:38) | 450 s (7:30), run 53132027561 |
| bridge contract (handler list, engine test, Tauri shell probe) | n=1 | 993 s (16:33) | 993 s | 993 s, run 53128574614 |

Uwaga o próbie: job bridge ma tylko jeden zakończony przebieg w tych 10, więc nie ma dla niego mediany. Dane dla niego są pojedynczym pomiarem.

### Rozbicie na kroki (dane API, sekundy)

Bridge contract, run 53128574614:
- Checkout 46 s; Install Tauri system libraries 22 s; Install Rust 1.100.1 8 s; Fetch locked crates 4 s.
- **Bridge contract (node tests/bridge_contract.cjs) 905 s (15:05)**, czyli ok. 91 % joba.
- Test leaves the repository unchanged 1 s.

Fixture generators, typowy run 53129353504 / outlier 53132027561:
- Checkout 40 s / 38 s; setup-node 1 s / 1 s; cache three/esbuild 1 s / 1 s.
- Install Playwright 1.56.1 and Chromium 141: **31 s / 251 s** (outlier: apt-get i pobieranie Chromium).
- Symlinks do /opt 0 s.
- Reproduce every fixture generator: **145 s / 153 s**.

Tools tests, run 53129353504 / 53132027561:
- Checkout 47 s / 42 s; setup-node 1 s / 1 s.
- Run every tools test file 62 s / 63 s.
- Test clean-test-binaries.sh 24 s / 19 s.

Strukturę probe (plik tests/bridge_contract.cjs, linie 296–393) potwierdza kod: probe wywołuje `cargo test --locked --offline -j 1` cztery razy (linia początkowa plus trzy oczekiwane czerwone mutacje: `public`, `event`, `registration`). Zwykły test engine to osobne `cargo test --test bridge_contract` (linie 385–393). Nagłówek workflow `.github/workflows/bridge-contract.yml` podaje pomiar lokalny: kompilacja probe ok. 9–12 min, test engine 2–3 min. Zgodny jest pomiar CI: 905 s na kroku.

### K2. Trzy najwolniejsze joby: propozycje skrócenia

Wszystkie szacunki są oznaczone **(SZACUNEK, nie zmierzone na runnerze CI)**. Żadna propozycja nie wyłącza testu.

1. **Bridge contract (993 s, najwolniejszy)**
   - a) Cache cargo (registry + target katalogu probe), klucz z hashem Cargo.lock engine i src-tauri. W workflow brak kroku cache (grep `cache` w `.github/workflows/bridge-contract.yml` nie zwraca trafień). Szacunek: przy trafieniu cache oszczędność 6–9 min z kompilacji probe (9–12 min wg nagłówka). Ryzyko: rozmiar cache, limit 10 GB na repo.
   - b) `-j 1` w `runTauriProbe` (tests/bridge_contract.cjs, linia ~304–306). Nagłówek workflow mówi, że `-j 1` dobrano pod obciążenie 4 rdzeni lokalnie, nie pod runner CI. Szacunek: kompilacja tauri z `-j 4` ok. 4–6 min zamiast 9–12 min. Do weryfikacji: pamięć runnera przy równoległej kompilacji tauri (jeden przebieg na CI).
   - c) Rozdzielenie na dwa joby: test engine (2–3 min) i probe (9–12 min) równolegle. Szacunek: czas ściany spada do ok. czasu probe, oszczędność 2–3 min. Nagłówek workflow już to opisuje jako niewdrożone i wymagające decyzji orkiestratora. Nie wykonuję; zostawiam do decyzji.
   - Sugestia kolejności: a) i b) bez zmiany zakresu testów; c) tylko po decyzji.

2. **Fixture generators (218 s mediana, 450 s outlier)**
   - a) Cache przeglądarki Chromium z PLAYWRIGHT_BROWSERS_PATH, klucz `playwright-1.56.1`. Szacunek: krok instalacji 31 s w typowym przebiegu, 251 s w outlierze; cache skraca go do ok. kilku sekund przy trafieniu. Nie zmienia generatorów ani bajtów wzorców.
   - b) Checkout 38–40 s jest stałym kosztem trzech jobów (patrz pkt 3). Do sprawdzenia przyczyna (rozmiar repozytorium, LFS); nie wnioskuję bez pomiaru.
   - c) Reproduce 145–153 s to właściwa praca generatorów; nie proponuję jej skracać bez zmiany narzędzia tools/fixtures-generatory.mjs, co jest poza zakresem tego zadania.

3. **Tools tests (129 s mediana)**
   - Praca testów to ok. 62 s; clean-test-binaries 19–24 s (test, zostaje). Największy stały koszt to checkout 42–47 s, jak w pkt 2b. Szacunek zysku z samego checkoutu: do 20–30 s. Zysk ograniczony, bo job jest już krótki.

Odniesienie do poz. 200 (claude-d5-njob-fc, wpis w ZADANIA-DZIALOW.md linia 559: „PO FC; pomiar na CI niewykonany”): w tych 10 przebiegach nie ma żadnego joba Windows, więc opisany tam wariant „repin równolegle, CARGO_BUILD_JOBS 4 w windows” nie ma pomiaru na CI w tym zbiorze. Nie potwierdzam jego skrócenia. Dla porównania: w rust-engine.yml joby używają CARGO_BUILD_JOBS 2 lub 4 (linie 48, 199, 294, 352), więc wartość 4 jest w repo używana.

### Pomiar PO (ten sam zakres, 12:08 UTC)

- Lista przebiegów bez zmian (te same 10 ID i SHA).
- Przebieg 53136046722 nadal in_progress (start 12:06:12), więc nadal poza statystykami.
- Zmian w kodzie nie było, więc pomiar PO potwierdza PRZED.

## TESTY
- K1: dane z API (gh run list, gh api .../jobs), bez rerunów i anulowań. Wynik: 10 przebiegów, 9 zakończonych, 1 w toku. Tabele wyżej.
- K2: rozbicie na kroki z API; propozycje oznaczone jako szacunek; odniesienie do poz. 200 wykonane.
- K3: `git diff --check` i bramka języka — patrz sekcja poniżej (wynik po commicie).
- Cargo: nie uruchamiano (brak zmian kodu, pomiar z API). Prywatny CARGO_TARGET_DIR nie powstał, więc nie było czego usuwać.
- npm ci: nie wykonywano (brak zmian we frontendzie).

## BLOKADY
- Brak blokad technicznych.
- Szacunki z pkt K2 wymagają jednego przebiegu CI, żeby je zmierzyć. Agenci nie uruchamiają rerunów CI (dispatch), więc pozostają szacunkami.
- Jedna próba jobu bridge (n=1): wnioski o nim są wstępne.
- Decyzja orkiestratora (nie blokuje raportu): podział jobu bridge na dwa joby (K2.1c).

## RUNDY
1/10

## NASTĘPNY KROK
Orkiestrator decyduje, czy wdrożyć K2.1a i K2.1b oraz K2.2a jako osobne tematy z pomiarem PRZED/PO na CI (push tylko po osobnej autoryzacji). Po decyzji: Operator wykonuje zmianę w workflow, Evaluator i Final Control sprawdzają zakres.

## DEPLOY/PUSH: NIE WYKONANO
