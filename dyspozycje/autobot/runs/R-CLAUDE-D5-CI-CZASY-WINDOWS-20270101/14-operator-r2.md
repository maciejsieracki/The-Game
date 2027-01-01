STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101
GOAL: Poz. 220: zebrać z API CI czasy jobów Windows na gałęzi rust-port-wip/civ3-claude-20261220 przed i po zmianie poz. 200 (CARGO_BUILD_JOBS 2 -> 4 w jobie windows rust-engine) i ocenić uczciwie, czy zmiana dała zysk. Tylko raport, bez zmian kodu.
RUNDA: 2/10 (poprawka po FC r1, ustalenia 1-8; poprzedni raport 10-operator-r1.md zostaje bez zmian jako historia)

ZMIANY/COMMIT: allowlista = katalog runu. Jedyny nowy plik: dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101/14-operator-r2.md. Commit: SHA podany w polu commit wyniku (commit obejmuje wyłącznie ten plik). Pliki 11-evaluator-r1.md i 13-final-control-r1.md (niescommitowane, napisane przez inne role) nie zostały dodane. Zmian w gra/ i w kodzie brak. Cargo i npm nie były uruchamiane, więc nie powstał CARGO_TARGET_DIR.

## K1. Dane z gita i API (tylko odczyt)

### K1a. Od którego commita zmiana poz. 200 jest na wip
- Commit zmiany: dbd30bd5e7 (2027-01-01 08:47:34 +0000), „CI rust-engine: CARGO_BUILD_JOBS 2 -> 4 w jobie windows (poz. 200, runda 2)”.
- Linia CARGO_BUILD_JOBS: 4 w jobie `windows` (rust-engine.yml): dbd30bd5e7:198; 570ef9bed:199; f5e532ecae:199; ace58ef7:199. Pozostałe CARGO_BUILD_JOBS: 2 (linie 48, 293/294, 351/352) w obu wersjach bez zmian.
- Ancestry: dbd30bd5e7 jest przodkiem ace58ef7 i a15528ad; dbd30bd5e7 jest przodkiem 570ef9bed (pierwszy przebieg PO).

### K1b. Przebiegi i liczba prób
- Lista: `gh run list --workflow rust-engine.yml --branch rust-port-wip/civ3-claude-20261220 --limit 200`: 124 przebiegi (failure 43, success 42, cancelled 39). run_attempt = 1 dla 124/124.
- Zapisane dane: scratchpad /tmp/claude-0/s/978716030049/scratchpad/cwin-r2/ (runs-all.json, nonsuccess.txt, jobs/<run>.json, flogs/<job>.txt, failjobs.txt, classify.txt).

### K1c. Job „Native Windows parity, tests, clippy and benchmarks” (czas started_at -> completed_at, sukces jobu)
Zbiór PRZED: WSZYSTKIE joby o tej nazwie z conclusion=success we wszystkich przebiegach rust-engine.yml na wip z wynikiem innym niż 53128574601 (tj. 43 przebiegi, 43 unikalne run ID; źródło: gh api .../actions/runs/<id>/jobs, bez dodatkowego doboru). Zbiór PO: tylko 53128574601. Przebiegi PO-przed-zmianą z jobem zielonym w czerwonym runie są wliczone (np. 53102623723, 53110145066).
| grupa | n | mediana | min | max | średnia |
|---|---|---|---|---|---|
| PRZED (CARGO_BUILD_JOBS 2) | 43 | 3921,0 s | 2396 s | 5033 s | 3810 s |
| PO (CARGO_BUILD_JOBS 4) | 1 | 3559 s (run 53128574601, SHA 570ef9bed) | | | |
Przebieg 51737137211 (SHA 830f72046, cancelled, 1150 s) wyłączony ze statystyk.

Kroki tego jobu (mediana PRZED n=43 / PO n=1; krok Install Rust występuje w 31 z 43 przebiegów PRZED, krok Install stable Rust w 12 — różne ścieżki instalacji, mediana 6 s): Checkout 46 s / 27 s; Fetch web pin object 22 / 23; Install Rust 13 / 14; Format check 18 / 20; Public parity and golden vectors 306 / 254; All engine targets 3018 / 2835; Clippy 103 / 92; Benchmark profile compile 287 / 285.

### K1d. Krok „Slow engine targets” w jobie parity (ustalenie 1a)
- Dotyczy WYŁĄCZNIE kroku „Slow engine targets (suite_slow, p6_d4_relief_seeds)” wewnątrz jobu „Native Windows parity, tests, clippy and benchmarks”.
- PRZED: n=9 (runy 52966689200, 52982856603, 52985182628, 53003866027, 53025429063, 53037643924, 53047181933, 53055626117, 53067112124). Mediana 920 s, min 577 s, max 1061 s.
- PO: brak kroku. Zmiana struktury joba (w 570ef9bed job slow jest osobnym jobem windows-slow), nie pomiar.

### K1e. Job `windows-slow` (nazwa w API: „Slow engine targets (suite_slow, p6_d4_relief_seeds), native Windows”, CARGO_BUILD_JOBS: 2 w tym jobie, bez zmiany)
- PRZED success n=4: 53073416824 (72eb26c7e) 811 s; 53095596848 (75dfccb14) 868 s; 53088221780 (b55d7bb76) 909 s; 53120218299 (6a3be04a5, 09:36Z, CARGO_BUILD_JOBS 2, NIE jest potomkiem dbd30bd5e7) 851 s. Mediana 859,5 s, min 811 s, max 909 s.
- PO success n=1: 53128574601 (570ef9bed) 1384 s.
- Czerwone: 53110145066 (8566ec3cb) 1395 s; 53102623723 (7e0ef22df) 1463 s.
- Wartości potwierdzone ponownie z zapisanych danych API (run-<id>.json) przez skrypt liczący completed_at - started_at.

### K1f. Czerwone przebiegi (43 runy failure) i anulowane (39 runów cancelled)
Poziom jobu: 88 rekordów failed job w 46 przebiegach; 82 przebiegi niezielone (43 failure + 39 cancelled), w tym 36 bez failed jobu (źródło: jobs/<run>.json i flogs/<job>.txt; liczenie: `failrecs` 88, `failruns` 46, niezielone 82 z runs-all.json):

Czerwone, przyczyna z logu (plik:linia z logu, sygnatury):
- Disable autocrlf (LF jak na Linuksie), job Windows: 9 jobów w 9 runach (5 runów z równoległym PANIC p6_1d_civ_bonuses.rs:190 w Public parity, 3 runy tylko Windows, 1 run z PANIC w Public parity i autocrlf w Windows). Przyczyna: „An error occurred trying to start process 'C:\Program Files\Git\bin\bash.EXE' with working directory 'D:\a\The-Game\The-Game\rust-port/engine'. The directory name is invalid.” Krok: rust-engine.yml:203 (job parity) i :355 (windows-slow) w a15528ad. Błąd runnera/ścieżki roboczej Windows, nie testu.
- Format check: 10 jobów Public parity z diffem cargo fmt w rust-port/engine/src/domain/barbarians.rs:165 (runy 50608841740 … 50666617245). 14 jobów Windows Format check z `exit code 1` bez zachowanego wiersza „Diff in” — przyczyny NIE USTALONO (nie zbadano dalej).
- Panic testów (plik:linia z logu, pierwszy panic):
  - p6_1d_civ_bonuses.rs:190 — 7 jobów w 7 runach, wszystkie Public parity (runy 50699123907, 50701645625, 50704161172, 50710521728, 50714367117, 50718271996, 50724422894); w części z nich Windows job ma autocrlf
  - bridge_contract.rs:1519/1520/1522/1623/1626 — 12 runów (runy 50810771026 … 51524394030; najczęściej 1522, 5 runów); w każdym runie panic w obu jobach parity
  - p6_repin_d_work_tax_edge.rs:40 — 5 jobów w 3 runach (51204577778: 2 joby, 51279417140: 2 joby, 51293765484: 1 job Public parity)
  - p6_m00_skeleton.rs:143 — 2 joby w 1 runie (50871680208: Public parity i Windows parity)
  - p6_siege_tactics_loop_body_pin.rs:815 — 2 joby w 1 runie (50755325917: Public parity i Windows parity)
  - p6_siege_tactics_inputs_terrain.rs:96 — 2 joby w 1 runie (50741997619: Public parity i Windows parity)
  - assets_manifest.rs:210 — 1 job (50699123907)
  - p6_d4_start_city_names.rs:293 — 4 joby w 2 runach (krok „Slow engine targets (suite_slow, p6_d4_relief_seeds)”): 53102623723 @7e0ef22df i 53110145066 @8566ec3cb; po 2 joby na run: 164438776228 i 164462053799 (Linux), 164438776235 i 164462053806 (native Windows), asercja „start cities differ from web”. W a15528ad ta sama asercja jest w linii 333 (tests/suites/slow.rs:15 includuje plik). Dowód: `gh api repos/maciejsieracki/The-Game/actions/runs/<run>/jobs`, conclusion=failure, odczyt.
- Infrastruktura pobierania: BlobNotFound (XML z Azure) w kroku pobierania/cache, Public parity — 4 joby (50672818338, 50693125159, 50694487138, 50697350095).
- Clippy: 2 runy, 4 joby (51610314403: 2 joby, 50778393185: 2 joby; po 2 na run: Windows i Public parity) — przyczyna NIE ZBADANA w szczegółach.
- Nieustalone: 14 jobów Windows Format check (powyżej) i 2 runy Clippy (4 joby). Wszystkie pozostałe sygnatury wyżej mają przypisany plik:linia.
- Suma sygnatur = 88 rekordów failed job (9 autocrlf + 24 bridge + 5 repin + 2 m00 + 2 siege loop + 2 siege inputs + 1 assets + 7 p6_1d + 4 p6_d4 + 4 BlobNotFound + 10 fmt Public + 14 fmt Windows + 4 clippy = 88).

Anulowane (39 runów):
- 3 runy bez jobów (przyczyna nieznana z API): 53024056486 (9b951a538, 2026-12-31T19:18Z), 53014496656 (546483fb5, 2026-12-31T18:10Z), 50950391761 (01e658ad6, 2026-12-22T02:04Z).
- 36 runów z jobami: w logach jobów widać, w którym kroku job został przerwany (np. All engine targets, Checkout, Free disk space, Benchmark profile compile) i w części logów generyczny marker GitHub „##[error]The operation was canceled.”. Marker mówi, że anulowano, nie kto i dlaczego. Przyczyna NIE USTALONA dla 36 z 36 (nie zbadano, kto/co anulowało; API i logi jej nie podają). Przykłady: 51737137211 (log bez przyczyny, następny przebieg 51739765874 utworzony 06:29:03, anulowanie joba 06:29:07), 51429583979, 50950375836, 50940112319.
- Uwaga o concurrency: w rust-engine.yml (linia 29-31 @a15528ad) grupa to `github.sha` dla gałęzi wip, a `cancel-in-progress` wynosi `github.ref != 'refs/heads/rust-port-wip/...'`, czyli `false`. Przebiegi na wip nie anulują się nawzajem przez concurrency. Nie przypisuję anulowań do concurrency.

## K2. Wniosek

Werdykt: ZA MAŁO DANYCH, BRAK WYKAZANEGO ZYSKU (n=1 po zmianie).

1. Job parity (ta sama kompozycja, z krokiem All engine targets, gdzie działa CARGO_BUILD_JOBS 4): PO 3559 s mieści się w zakresie PRZED (min 2396 s, max 5033 s; mediana 3921,0 s, n=43). Różnica -9,2 % nie jest istotna przy n=1 i tym rozrzucie.
2. Krok traktowany „All engine targets” (tu działa CARGO_BUILD_JOBS 4): PO n=1 2835 s. PRZED n=6 (przebiegi bez kroku Slow engine targets: 53073416824 2806 s, 53088221780 3120 s, 53095596848 3180 s, 53102623723 3105 s, 53110145066 3424 s, 53120218299 3350 s). Mediana PRZED 3150 s, zakres 2806-3424 s. PO mieści się w zakresie PRZED. Brak wykazanego zysku, n=1.
   Całe joby parity dla tej samej kompozycji: PRZED 3648, 3960, 4033, 3917, 4280, 4223 s (mediana 3996,5 s); PO 3559 s.
3. Job windows-slow, CARGO_BUILD_JOBS 2 bez zmiany konfiguracji (kontrola): PO 1384 s vs PRZED mediana 859,5 s (n=4). Job w PO jest o ok. 61 % dłuższy od mediany PRZED. Kontrola jest dwumodalna: przebieg 53120218299 (09:36Z, CARGO_BUILD_JOBS 2, SHA 6a3be04a5) ma 851 s, czyli tę samą konfigurację co PRZED, a przebiegi czerwone mają 1395 i 1463 s. Zmiana czasu kontroli o ok. 60 % bez zmiany konfiguracji pokazuje, że szum runnera jest co najmniej tej samej skali co ewentualny efekt zmiany. Porównanie jest możliwe, ale n jest za małe, żeby je rozstrzygnąć. Możliwe przyczyny szumu (dispatch: równoległe tematy na 4 rdzeniach) nie są potwierdzone danymi.
4. Liczba vCPU runnera: NIEMIERZALNA z logu/API. Logi jobów (windows-slow 164438776235, parity 164519669369) podają obraz windows-2025-vs2026, wersję 20261213.340.1 i Hosted Compute Agent, bez liczby procesorów. Liczba „4 vCPU” w komentarzu workflow to założenie (commit f5e532ecae), nie potwierdzony fakt.
5. Czas CPU (user) z dispatchu: nie mierzony lokalnie (runner zdalny, brak porównywalnych warunków lokalnych). Zapisane jako niewykonane.

Rekomendacja (nie wykonana, bez CI-rerunów): potrzebne kolejne przebiegi na wip po dbd30bd5e7 (rozsądnie 5-10 zielonych), zanim wniosek o zysku lub braku zysku będzie uczciwy.

## K3. Bramki

- `git diff --check ace58ef7248491ab0ec8e76b85c3f3023e9d70b5..HEAD`: pusty wynik, rc=0 (czysto).
- `node tools/i18n/check-new-code-en.mjs --base ace58ef7248491ab0ec8e76b85c3f3023e9d70b5 --head HEAD`: 0 hit(s), 0 warning(s), 0 in-scope added line(s) in 0 file(s), rc=0. Katalog dyspozycje/ jest w EXCLUSIONS (check-new-code-en.mjs, wzorzec ^(gra|dyspozycje|docs)\/).
- Bramki wykonane na HEAD przed dopisaniem tego raportu. Po commicie raportu odpowiedni wynik będzie taki sam, bo commit dotyczy wyłącznie katalogu runu.

## Odpowiedzi na ustalenia FC r1

- Ustalenie 1 (krok vs job): NAPRAWIONE. K1d = krok Slow engine targets w jobie parity (n=9, 920/577/1061). K1e = job windows-slow (n=4 PRZED, mediana 859,5; PO n=1 1384; czerwone 1395 i 1463). Wiersz „n=0 po” dla jobu windows-slow usunięty.
- Ustalenie 2 (+61 % i dwumodalność): NAPRAWIONE w K2 pkt 3. Wniosek „brak dowodu zysku, n=1” zostawiony.
- Ustalenie 3 (cytat linii): NAPRAWIONE. dbd30bd5e7:198; 570ef9bed, f5e532ecae, ace58ef7:199.
- Ustalenie 4 (bramki i anulowania): NAPRAWIONE. Wyniki bramek wpisane w K3. Anulowania: 51737137211 (log bez przyczyny), 53024056486 i 53014496656 (0 jobów, brak logów), 50950391761 (0 jobów) — przyczyny nieustalone. ZMIANY/COMMIT podaje SHA commita tego raportu (pole commit wyniku).
- Ustalenie 5 (przyczyny czerwonych i anulowanych): NAPRAWIONE częściowo, z jawnym zapisem reszty. Czerwone: 43 runy failure, 88 rekordów failed job zbadanych z logów; sygnatury z plik:linia w K1f; nieustalone: 14 jobów Windows Format check i 2 runy Clippy (4 joby). Anulowane: 39 runów, przyczyna anulowania nieustalona (API/logi jej nie podają) dla 39 z 39, w tym 3 bez jobów.
- Ustalenie 6 (pomiar traktowany): NAPRAWIONE w K2 pkt 2.
- Ustalenie 7 (vCPU): NAPRAWIONE, zapisane jako niezmierzalne z logu/API (K2 pkt 4).

## TESTY
- gh run list (124 przebiegi), gh api .../actions/runs/<id>/jobs (88 rekordów failed job w 46 przebiegach (82 przebiegi niezielone, w tym 36 bez failed jobu)), gh api .../actions/jobs/<id>/logs (88 logów failed jobów, 36 logów cancelled jobów w zakresie sprawdzenia przyczyny), odczyt only.
- git diff --check ace58ef7..HEAD: rc=0, czysto.
- check-new-code-en.mjs --base ace58ef7 --head HEAD: 0 trafień, rc=0.
- Nie uruchomiano cargo ani npm.

## BLOKADY
- Liczba vCPU runnera niemierzalna z logu/API.
- Czas CPU (user) nie mierzony (runner zdalny).
- n=1 po zmianie: brak rozstrzygnięcia zysku.
- Przyczyny 36 anulowanych przebiegów nieustalone (API/logi nie podają kto i dlaczego anulował).
- Nieustalone przyczyny: 14 jobów Windows Format check (exit 1 bez wiersza Diff), 2 runy Clippy (4 joby).
- Brak decyzji właściciela w tej rundzie (DECISION_REQUIRED nie wystawiono).

RUNDY: 2/10
NASTĘPNY KROK: Evaluator runda 2 (to samo ID i gałąź) sprawdza ustalenia 1-7 i K1f; potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
