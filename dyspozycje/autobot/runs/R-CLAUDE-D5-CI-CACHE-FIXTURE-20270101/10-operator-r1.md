STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CACHE-FIXTURE-20270101
GOAL: Poz. 218: skrócić job Fixture generators przez cache pinów webowych; pomiar przed i po (K1–K3 z 00-dispatch.md). Baza 993da216e1432056c2a3d0e19ab3f1141bf55ec6.
ZMIANY/COMMIT: commit 009262847e (runda 1) + poprawka rundy 1 (commit Obrony, SHA w raporcie 12-obrona-r1.md). Allowlista: .github/**, tools/**, katalog runu. Zmienione pliki poprawki: .github/workflows/tools-testy.yml (usunięte zdanie z nieźródłowym pomiarem), tools/fixtures-repro.mjs (fetchPins: kontrola tar przy trafieniu, zapis atomowy przez .partial, komentarz o pominiętym cat-file), tools/fixtures-repro.test.mjs (test: uszkodzony plik cache wymusza pobranie), katalog runu (ten raport). Brak zmian w gra/.
TESTY:
  - node --test tools/*.test.mjs: 819/819 pass (27 plików; w tym fixtures-repro.test.mjs 29/29, w tym nowy test cache uszkodzonego pliku).
  - node --test tools/i18n/*.test.mjs: 135/135 pass.
  - actionlint .github/workflows/tools-testy.yml: rc 0.
  - git diff --check: rc 0.
  - Bramka języka: node tools/i18n/check-new-code-en.mjs --base 993da216e1432056c2a3d0e19ab3f1141bf55ec6 --mode error: 0 trafień, 0 ostrzeżeń, 121 linii dodanych w zakresie w 4 plikach (ponowny pomiar na d994e88).
  - Cargo, npm run build/dev, natywna aplikacja Tauri: nie użyto (brak zmian w Rust i w gra/). CARGO_TARGET_DIR nie powstał.

## K1 — rozbicie czasu PRZED (gh api, job „Fixture generators (byte for byte, CI + LOCAL + REPIN)”, gałąź rust-port-wip/civ3-claude-20261220, baseline bez zmiany cache)

Źródło: `gh api repos/maciejsieracki/The-Game/actions/runs/<id>/jobs`, pola started_at/completed_at kroków.

| Krok | run 53162329606 | run 53164479143 |
|---|---|---|
| Set up job | 1 s | 2 s |
| checkout (actions/checkout) | 42 s | 45 s |
| setup-node | 1 s | 3 s |
| Cache three and esbuild (trafienie) | 1 s | 1 s |
| Install Playwright 1.56.1 + Chromium 141 (apt + przeglądarka) | 30 s | 44 s |
| Symlinks to /opt | 0 s | 0 s |
| Reproduce every fixture generator | 148 s | 117 s |
| Cały job | 227 s | 214 s |

Czasy kroków i joba policzone z timestampów `started_at`/`completed_at` (stan z gh api). Uwaga: w 00-dispatch mediana 218 s i max 450 s pochodzą z szerszego zbioru; tylko dwa runy (53162329606 i 53164479143) są rozbite na kroki w tym raporcie; pozostałe przebiegi z próbki 6 przebiegów (K2) nie są rozbite.

Udział pobierania pinów w kroku Reproduce — POMIAR LOKALNY (nie CI): skrypt `/tmp/claude-0/s/978716030049/scratchpad/measure/measure-pins.mjs` (wywołuje resolvePin + fetchPins z tools/fixtures-repro.mjs dla czterech pinów: pin-manifest, repin-ui3-9b019a7d, repin-r4-07d2fbd7, newgame-86d510c), uruchamiany przez `run-measure.sh` w tym samym katalogu. Warunki: 2027-01-01 ok. 16:35 UTC, load average ok. 2.5 (równoległe tematy na 4 rdzeniach).

| Przebieg fetchPins (4 piny) | wall | user | sys |
|---|---|---|---|
| miss (pusty cache, pobranie z origin) | 87.9 s (CLI: 1m28s) | 32.9 s | 7.6 s |
| hit (cache wypełniony przez przebieg miss) | 0.27 s (CLI: 0.35 s) | 0.11 s | 0.16 s |

Wniosek z pomiaru lokalnego: pobieranie pinów to ok. 80–90 s z wall, w CI Reproduce trwa 117–148 s; przy trafieniu cache znika ten koszt. W kodzie i w YAML nie ma żadnego szacunku skrócenia ani pomiaru bez źródła (zdanie usunięte z tools-testy.yml).

Dlaczego checkout i Playwright/Chromium nie są objęte cache w tej rundzie:
- checkout (42–45 s): to pobranie repozytorium przez actions/checkout z SHA zdarzenia; cache nie zastępuje tego pobrania bez zmiany zasad checkoutu, a żadnego pomiaru zysku z innego sposobu nie mamy. Zmiana zakresu poza tym tematem.
- Playwright + Chromium (30–44 s, razem z apt): brak pomiaru, że cache przeglądarki (PLAYWRIGHT_BROWSERS_PATH) skraca ten krok, bo apt-get install zależności systemowych i tak zostaje poza cache. Zgodnie z K1 („cache tylko tam, gdzie faktycznie skraca”) nie dodano cache bez dowodu. Do rozważenia w osobnym temacie po pomiarze.
- apt i reprodukcja: bez zmiany zakresu (K1).

## K2 — procedura pomiaru PO wejściu na wip (do wykonania przez orkiestratora po integracji; agenci nie pushują i nie odpalają CI)

1. Warunki: ten sam workflow tools-testy, job „Fixture generators”; przebiegi na wip; zapisać load average i liczbę równoległych jobów z `gh run list`.
2. Przebieg 1 (miss): zapis cache pod kluczem `fixtures-pins-<hash web-pins.tsv>`. Przebiegi 2 i 3 (hit): ten sam klucz, trafienie w kroku "Cache the pinned web sources…".
3. Metryki z `gh api .../actions/runs/<id>/jobs` (started_at/completed_at): (a) krok „Reproduce every fixture generator”, (b) cały job; (c) potwierdzenie trafienia cache w logu kroku (brak wpisów fetch pinów).
4. Porównanie: mediana PRZED podana w 00-dispatch to 218 s (szerszy zbiór przebiegów; niezweryfikowana w tym raporcie). Ten raport nie wylicza własnej mediany: rozbite kroki istnieją tylko dla 2 przebiegów (53162329606: 227 s, 53164479143: 214 s). Przebiegów PO (miss/hit na wip) nie ma, więc brak jakiejkolwiek mediany PO. Dla kroku Reproduce: PRZED 117–148 s (2 rozbite runy) vs PO — bez wstępnego szacunku.
5. Zapis: czas wall i user z przebiegów CI (jeśli dostępne) oraz liczba równoległych jobów. Szacunek kierunku (spadek o koszt pinów) jest hipotezą do sprawdzenia, nie wynikiem.

Kontrola negatywna (cache pusty/uszkodzony wymusza pobranie): test „pin cache: … empty cache file is fetched again” oraz nowy test „pin cache: a non-empty cache file that is not a tar is fetched again and repaired” (tools/fixtures-repro.test.mjs), oba pass.

## Zmiany poprawki rundy 1 (dowód wg zarzutów Evaluatora)
- tools/fixtures-repro.mjs, fetchPins: trafienie wymaga niepustego pliku ORAZ `tar -tf` bez błędu (funkcja isReadableTar); zapis do cache przez `${cached}.partial` i rename; komentarz nad fetchPins opisuje, czemu trafienie pomija `git cat-file -e`.
- tools/fixtures-repro.test.mjs: nowy test uszkodzonego pliku cache.
- .github/workflows/tools-testy.yml: usunięto zdanie „Measured locally before this change: the pin fetch took 79 s of the 148 s reproduction step.”

BLOKADY: pomiar PO wymaga integracji na wip i przebiegów CI (poza zakresem agenta). Stąd PASS-WITH-NOTES, nie PASS.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator r2 ocenia poprawkę i ten raport; Final Control; integracja orkiestratora; pomiar PO wg procedury K2.
DEPLOY/PUSH: NIE WYKONANO
