STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101
GOAL: Poz. 211: czasy jobów CI z ostatnich 10 przebiegów gałęzi rust-port-wip/civ3-claude-20261220 (gh api, tylko odczyt), trzy najwolniejsze joby i propozycja skrócenia bez wyłączania testów. Tylko raport, bez zmian kodu.
ZMIANY/COMMIT: allowlista = katalog runu. Dodany plik dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101/10-operator-r1.md. Zmian w gra/, workflowach ani tools/ brak. Commit operatora: 7db5e0068460e29cf323adffa02367922b59a4ef (SHA commita obrony: pole commit w 12-obrona-r1.md).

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
| Fixture generators (byte for byte, CI + LOCAL + REPIN) | n=8 | 202 s (3:22) | 218,5 s (3:38,5) | 450 s (7:30), run 53132027561 |

Źródło czasów jobów Fixture generators: `gh api repos/maciejsieracki/The-Game/actions/runs/<id>/jobs`, pola started_at i completed_at, dla 8 zakończonych przebiegów (53134401604: 215 s; 53134123926: 204 s; 53132027561: 450 s; 53131962966: 224 s; 53130845390: 229 s; 53129353504: 222 s; 53128789924: 202 s; 53128633502: 203 s). Posortowane: 202, 203, 204, 215, 222, 224, 229, 450. Mediana = (215 + 222) / 2 = 218,5 s.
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
   - a) Cache cargo (registry + target katalogu probe), klucz z hashem Cargo.lock engine i src-tauri. W workflow brak kroku cache (grep `cache` w `.github/workflows/bridge-contract.yml` nie zwraca trafień). Blokada obecnego harnessu: `tests/bridge_contract.cjs:274` tworzy katalog `fs.mkdtempSync(path.join(os.tmpdir(), 'the-game-bridge-contract-tauri-'))`, a cel kompilacji to `path.join(root, 'cargo-target')` (linia 297). Każdy przebieg dostaje nowy, pusty katalog target, więc cache nie ma czego przywrócić. Wymagana zmiana: stała ścieżka target (np. ustawiana w workflow, z zachowaniem obecnego zachowania bez tej zmiennej). Nawet po tej zmianie ścieżka źródłowa pakietów path (engine, client, renderer, i18n, view-model, src-tauri) zmienia się przy każdym przebiegu, więc cargo może kompilować je od nowa; zyskać da się przede wszystkim na zależnościach zewnętrznych (nie zmierzone). Fetch locked crates trwa 4 s (run 53128574614), więc sam cache registry zysku nie daje. Szacunek zysku 6–9 min (SZACUNEK, nie zmierzone na runnerze CI) dotyczy wyłącznie wariantu po wymaganej zmianie; obecnej formy harnessu cache nie obsłuży. Ryzyko: rozmiar cache, limit 10 GB na repo.
   - b) `-j 1` w `runTauriProbe` (tests/bridge_contract.cjs, argumenty `'-j'`, `'1'` w linii 310–311; funkcja zaczyna się w linii 301). Nagłówek `.github/workflows/bridge-contract.yml:16–22` podaje `-j 1` jako parametr pomiaru lokalnego (4 rdzenie, obciążenie 6–14 od innych tematów) i nie podaje powodu wyboru tej wartości. Szacunek: kompilacja tauri z `-j 4` ok. 4–6 min zamiast 9–12 min (SZACUNEK, nie zmierzone). Do weryfikacji: pamięć runnera przy równoległej kompilacji tauri (jeden przebieg na CI).
   - c) Rozdzielenie na dwa joby: test engine (2–3 min) i probe (9–12 min) równolegle. Szacunek: czas ściany spada do ok. czasu probe, oszczędność 2–3 min. Nagłówek workflow już to opisuje jako niewdrożone i wymagające decyzji orkiestratora. Nie wykonuję; zostawiam do decyzji.
   - Sugestia kolejności: a) i b) bez zmiany zakresu testów; c) tylko po decyzji.

2. **Fixture generators (218,5 s mediana, 450 s outlier)**
   - a) Cache przeglądarki Chromium z PLAYWRIGHT_BROWSERS_PATH (`runner.temp/pw-browsers`), klucz `playwright-1.56.1`. Cache obejmuje tylko linię `.github/workflows/tools-testy.yml:253` (`node .../cli.js install chromium`). Linia :252 (`bash .github/scripts/playwright-deps.sh`, pakiety systemowe przez apt) i linia :251 (`apt-get update`, timeout 120 s) działają nadal także przy trafieniu cache, a krok „Install Playwright…” obejmuje też `npm install playwright` (linia :250). API podaje czas całego kroku: 31 s (typowy przebieg) i 251 s (outlier). Rozbicia na apt i pobieranie Chromium API nie podaje, więc nie wiadomo, ile z tego przypada na linię :253. Szacunek: zysk nie większy niż czas linii :253, który nie jest znany osobno (SZACUNEK, nie zmierzone). Nie zmienia generatorów ani bajtów wzorców.
   - b) Checkout 38–40 s jest stałym kosztem trzech jobów (patrz pkt 3). Do sprawdzenia przyczyna (rozmiar repozytorium, LFS); nie wnioskuję bez pomiaru.
   - c) Reproduce 145–153 s to właściwa praca generatorów; nie proponuję jej skracać bez zmiany narzędzia tools/fixtures-generatory.mjs, co jest poza zakresem tego zadania.

3. **Tools tests (129 s mediana)**
   - Praca testów to ok. 62 s; clean-test-binaries 19–24 s (test, zostaje). Największy stały koszt to checkout 42–47 s, jak w pkt 2b. Szacunek zysku z samego checkoutu: do 20–30 s. Zysk ograniczony, bo job jest już krótki.

Odniesienie do poz. 200: wariant „repin równolegle, CARGO_BUILD_JOBS 4 w windows” pochodzi z dispatchu (`00-dispatch.md`, K2), a nie z ZADANIA-DZIALOW.md. Wpis `dyspozycje/autobot/workflow/ZADANIA-DZIALOW.md:559` (poz. 200) podaje tytuł „skrócenie najwolniejszego joba CI bez wyłączania testów” i status „PO FC 2027-01-01 (claude-d5-njob-fc; pomiar na CI niewykonany)”, bez opisu tego wariantu. W tych 10 przebiegach nie ma żadnego joba Windows, więc opisany tam wariant „repin równolegle, CARGO_BUILD_JOBS 4 w windows” nie ma pomiaru na CI w tym zbiorze. Nie potwierdzam jego skrócenia. Dla porównania: w rust-engine.yml joby używają CARGO_BUILD_JOBS 2 lub 4 (linie 48, 199, 294, 352), więc wartość 4 jest w repo używana.

### Pomiar PO (ten sam zakres, 12:08 UTC)

- Lista przebiegów bez zmian (te same 10 ID i SHA).
- Przebieg 53136046722 nadal in_progress (start 12:06:12), więc nadal poza statystykami.
- Zmian w kodzie nie było, więc pomiar PO potwierdza PRZED.

## TESTY
- K1: dane z API (gh run list, gh api .../jobs), bez rerunów i anulowań. Wynik: 10 przebiegów, 9 zakończonych, 1 w toku. Tabele wyżej.
- K2: rozbicie na kroki z API; propozycje oznaczone jako szacunek; odniesienie do poz. 200 wykonane.
- K3: `git diff --check 80a3cf45232d423586c88a18f94c926ab0527306 7db5e0068460e29cf323adffa02367922b59a4ef` → rc=0, bez wyjścia (czysto).
- K3 bramka języka: `node tools/i18n/check-new-code-en.mjs --base 80a3cf45232d423586c88a18f94c926ab0527306 --head 7db5e0068460e29cf323adffa02367922b59a4ef` → `new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked; own commits 2; merges not linted 0; merged-in not counted 0; moved 0; web-citations 0; quoted 0; allowed 0; mode=error`, rc=0. Zakres zmian (`git diff --name-only`): tylko `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-PO-PARTII-20270101/00-dispatch.md` i `10-operator-r1.md`.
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
