STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101
GOAL: Poz. 220: czasy jobów Windows z CI na wip przed i po poz. 200 (CARGO_BUILD_JOBS 2 -> 4), uczciwy wniosek o zysku, tylko raport.
ZMIANY/COMMIT: oceniany commit 157f1acedac0aa22577264063c6278085a19713f (gałąź claude-wip/d5-cwin). Diff względem bazy ace58ef7248491ab0ec8e76b85c3f3023e9d70b5: 6 plików, 386 wstawień, wszystkie w katalogu runu (allowlista OK). Poza allowlistą: brak. gra/ nietknięte. Evaluator niczego nie zmieniał ani nie commitował.
TESTY:
- git diff --check ace58ef7..157f1aced: rc=0, czysto.
- tools/i18n/check-new-code-en.mjs --base ace58ef7 --head HEAD: 0 trafień, 0 in-scope, rc=0.
- Cargo/npm nie uruchamiano (zmiana wyłącznie dokumentacyjna); CARGO_TARGET_DIR nie powstał.
- Niezależne odpytanie GitHub API (tylko odczyt, gh api), dane w scratchpad/evalI-r3-data:
  - 124 przebiegi rust-engine.yml na wip: failure 43, success 42, cancelled 39, run_attempt brak wielokrotnych prób. ZGODNE z raportem.
  - Tylko przebieg 53128574601 (SHA 570ef9bed) ma SHA będące potomkiem dbd30bd5e7 (zmiana poz. 200). Pozostałe 123 przebiegi są przed zmianą. ZGODNE.
  - dbd30bd5e7:198 = CARGO_BUILD_JOBS: 4 (linia w jobie windows); 48, 293, 351 = 2. ZGODNE.
  - Job „Native Windows parity”, success, PRZED: n=43 (41 w success-runach + 2 w 53110145066, 53102623723), mediana 3921 s, min 2396 s, max 5033 s, średnia 3810 s. PO (53128574601): 3559 s. ZGODNE z K1c.
  - Job windows-slow, success, PRZED: n=4 (53073416824 811 s, 53095596848 868 s, 53088221780 909 s, 53120218299 851 s), mediana 859,5 s. PO: 1384 s (+61 %). ZGODNE z K2 pkt 3.
  - Czerwone przebiegi: 88 rekordów failed job w 46 przebiegach; 82 niezielone minus 36 bez failed jobu = 46. ZGODNE.
  - Clippy: 4 failed joby w 2 przebiegach (50778393185: 156698343760, 156698344272; 51610314403: 159520665294, 159520665752). ZGODNE.
  - Format check: 10 jobów Public (diff cargo fmt) + 14 jobów Windows (exit 1 bez Diff). ZGODNE.
  - Sygnatury panic (pierwszy „panicked at” z logów, 88 logów pobranych): p6_1d_civ_bonuses.rs:190 = 7 jobów/7 runów, wszystkie Public parity. ZGODNE. p6_repin_d_work_tax_edge.rs:40 = 5 jobów/3 runy (51204577778: 2, 51279417140: 2, 51293765484: 1). ZGODNE. bridge_contract.rs 1519/1520/1522/1623/1626 = 24 joby w 12 runach. ZGODNE. m00_skeleton, siege_loop_body_pin, siege_inputs_terrain: 2 joby/1 run każdy. ZGODNE. assets_manifest.rs:210 = 1 job. ZGODNE.
  - Autocrlf: 9 jobów/9 runów. ZGODNE. BlobNotFound: 4 joby. ZGODNE co do liczby.
  - Suma: 9 + 24 + 5 + 2 + 2 + 2 + 1 + 7 + 10 + 14 + 4 + 4 + 4(start_city) = 88. Raport K1f podaje start_city jako 2 joby, więc jego lista sumuje się do 86.
  - Czerwone slow-joby p6_d4_start_city_names.rs:293: w runach 53102623723 i 53110145066 są 4 failed joby, nie 2: dwa „Slow engine targets (suite_slow, p6_d4_relief_seeds), Linux” (164438776228, 164462053799) oraz dwa „... native Windows” (164438776235, 164462053806). Oba joby Linux nie są nigdzie wymienione w K1f.
- Nie re-weryfikowano (brak czasu/potrzeby, ryzyko niskie): ID jobów BlobNotFound, nakładanie się 6 z 9 runów autocrlf z p6_1d, czasy czerwonych windows-slow 1395 s/1463 s, n=6 PRZED dla kroku „All engine targets”.

ZNALEZISKA (wada w zakresie K1):
1. [K1, czerwone z przyczyną plik:linia] 14-operator-r2.md, sekcja K1f, punkt „p6_d4_start_city_names.rs:293 — 2 joby windows-slow (53102623723 @7e0ef22df, 53110145066 @8566ec3cb)”. Poprawka: zastąpić liczbą 4 joby (w 2 runach) i wypisać wszystkie 4 ID: 164438776228 i 164462053799 (Slow engine targets, Linux) oraz 164438776235 i 164462053806 (Slow engine targets, native Windows); dopisać, że obie sygnatury są z tą samą asercją „start cities differ from web”. Ta sama poprawka w 18-operator-r3.md, jeśli tam powtórzono liczbę (po zmianie punktu 3 pozycja „p6_d4” w nowym raporcie nie występuje, więc wystarczy 14-operator-r2.md).
2. [K1, spójność sumy] Po poprawce 1 lista K1f w 14-operator-r2.md musi sumować się do 88 rekordów failed job (obecnie 86). Dopisać zdanie: „Suma sygnatur = 88 (9 autocrlf + 24 bridge + 5 repin + 2 m00 + 2 siege loop + 2 siege inputs + 1 assets + 7 p6_1d + 4 p6_d4 + 4 BlobNotFound + 10 fmt Public + 14 fmt Windows + 4 clippy)”.
3. [do notatki, nie do naprawy w tej rundzie] Anulowane przebiegi (39) nadal bez przyczyny w sensie K1 („anulowane ... z przyczyną”). Operator uczciwie zapisał „nieustalone” i zgłosił to w BLOKADACH. To jest blokada do decyzji właściciela, nie defekt raportu, ale FC powinien to zobaczyć jako niespełnione kryterium K1 w części anulowanej.

OCENA KRYTERIÓW:
- K1a (od którego commita, ancestry): spełnione (dbd30bd5e7 przodek 570ef9bed, ace58ef7, a15528ad; jedyny przebieg po zmianie to 53128574601).
- K1b (przebiegi, próby): spełnione (124, attempt 1).
- K1c (czasy przed/po): spełnione, liczby zgodne z API.
- K1d/K1e (krok vs job windows-slow): spełnione co do windows-slow; liczby kroku slow nie re-weryfikowano.
- K1f (czerwone z przyczyną plik:linia): NIE w pełni: 2 czerwone joby Linux slow bez wpisu, liczba start_city błędna (punkt 1 i 2).
- K2 (wniosek uczciwy): zgodny z danymi: ZA MAŁO DANYCH, n=1 po zmianie, brak wykazanego zysku; kontrola windows-slow +61 % wskazuje, że warunki na runnerze były inne. Wniosek nie wymaga zmiany.
- K3 (diff --check, bramka języka): spełnione.

BLOKADY: wg raportu (liczba vCPU niemierzalna z logu, czas CPU nie mierzony, n=1, przyczyny 39 anulowanych nieustalone, przyczyny 14 jobów Windows Format check nieustalone, 2 runy Clippy nieustalone). Evaluator potwierdza, że logi zawierają komentarz „Assumed: windows-latest has 4 vCPU” (f5e532ecae, linia 195), więc „4 vCPU” to założenie, nie fakt. Niezmienione.

Uwaga proceduralna: w worktree wt-cwin są niescommitowane pliki 11-evaluator-r1.md, 13-final-control-r1.md, 15-evaluator-r2.md (poza commitem 157f1aced) oraz ten raport 19-evaluator-r3.md. Nie dodawano ich do żadnego commita.

RUNDY: 3/10
NASTĘPNY KROK: Operator runda 4 (to samo ID, ta sama gałąź) poprawia punkty 1-2 w 14-operator-r2.md (K1f, p6_d4 = 4 joby z ID, suma 88); potem Evaluator r4 i Final Control.
DEPLOY/PUSH: NIE WYKONANO
