STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101
GOAL: Poz. 220: zebrać z API CI czasy jobów Windows na gałęzi rust-port-wip/civ3-claude-20261220 przed i po zmianie poz. 200 (CARGO_BUILD_JOBS 2 -> 4 w jobie windows rust-engine) i ocenić uczciwie, czy zmiana dała zysk. Tylko raport, bez zmian kodu.

ZMIANY/COMMIT: Obrona runda 1 (poprawka raportu Operatora wg zarzutów 1-4 Evaluatora). Zmieniony plik: dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101/12-obrona-r1.md (ten raport, pełna wersja poprawiona). Plik 10-operator-r1.md pozostaje bez zmian jako zapis rundy Operatora. Zmian w gra/ ani w kodzie brak. SHA commita obrony: pole commit w wyniku StructuredOutput (commit nie może zawierać własnego SHA w treści pliku). Bazą zmiany jest fa3265b78e. Baza tematu: ace58ef7248491ab0ec8e76b85c3f3023e9d70b5. Pominięto cargo: nie powstał żaden CARGO_TARGET_DIR.

## Odpowiedzi na zarzuty Evaluatora (runda 1)

1. PRZYJMUJĘ — wiersz „job windows-slow, n=9 przed, n=0 po: mediana 920 s, min 577 s, max 1061 s" mieszał dwie rzeczy. Dowód: cwin-data/steps-win.json, krok „Slow engine targets” w jobie „Native Windows parity, tests, clippy and benchmarks” występuje w 9 przebiegach PRZED (53067112124, 53055626117, 53047181933, 53037643924, 53025429063, 53003866027, 52985182628, 52982856603, 52966689200), wartości 1001, 911, 920, 1061, 757, 942, 577, 1008, 752 s; mediana 920 s, min 577, max 1061. W przebiegach PO (od 53073416824 włącznie) krok ten w jobie parity nie występuje, bo slow został wydzielony do osobnego jobu windows-slow. Poprawka: sekcja K1 poniżej rozdziela (a) krok w jobie parity i (b) job windows-slow.

2. PRZYJMUJĘ — zdanie „nie jest porównywalny” usunięte. Job windows-slow w PO (53128574601, 1384 s) ma tę samą konfigurację co kontrola PRZED (CARGO_BUILD_JOBS: 2, dbd30bd5e7 linia 351; 570ef9bed linia 352), więc porównanie jest możliwe i jest wykonane w K1(b). Wynik: 1384 s vs mediana PRZED 859,5 s = +61 % (1384/859,5 = 1,61). Niezmieniona konfiguracja jest tu wolniejsza o tyle, ile wynosi różnica, więc możliwe wyjaśnienia to obciążenie współdzielonego runnera (równoległe tematy) albo szum; n=1 nie pozwala ich rozstrzygnąć. Ta sama przyczyna może wpływać na job parity PO (3559 s, -9,7 % vs mediana), więc ten spadek także nie jest przypisywalny zmianie. Wniosek „brak dowodu zysku, n=1” pozostaje.

3. PRZYJMUJĘ — linia CARGO_BUILD_JOBS: 4 w jobie windows: dbd30bd5e7 = .github/workflows/rust-engine.yml:198 (commit zmiany); 570ef9bed = .github/workflows/rust-engine.yml:199. Sprawdzone: `git show dbd30bd5e7:.github/workflows/rust-engine.yml | grep -n CARGO_BUILD_JOBS` -> 48, 198, 293, 351; `git show 570ef9bed:...` -> 48, 199, 294, 352.

4. PRZYJMUJĘ — wyniki bramek wpisane (patrz TESTY). Pole ZMIANY/COMMIT podaje zawartość zmiany; SHA obrony w wyniku. Uwaga o anulowaniach (nit, dopisane wprost): 51737137211 — log sprawdzony (`gh run view 51737137211 --log`, 4138 linii; grep po cancel/shutdown/lost/operator nie znalazł przyczyny anulowania, trafienia to nazwy testów); 53024056486 i 53014496656 — nie sprawdzono przyczyny: 0 jobów i brak treści logu z `gh run view --log`; adnotacje API zwróciły 404. Przyczyna pozostaje nieustalona.

## K1. Dane z gita i API (tylko odczyt)

Od którego commita zmiana poz. 200 jest na wip:
- Commit zmiany: dbd30bd5e7f5b2056a3baed5bb5946fb6d723754 (2027-01-01 08:47:34 +0000), „CI rust-engine: CARGO_BUILD_JOBS 2 -> 4 w jobie windows (poz. 200, runda 2)”.
- Plik: .github/workflows/rust-engine.yml:198 w dbd30bd5e7 (job `windows`); w 570ef9bed ta sama linia to :199. Pozostałe CARGO_BUILD_JOBS: 2 bez zmian (48, 293/294, 351/352).
- Pierwszy przebieg z tą zmianą: run 53128574601, SHA 570ef9bed5a7c09c9f82f55bee30422ac277af35 (createdAt 2027-01-01T10:56:14Z, success).
- Run 53120218299 (SHA 6a3be04a5) NIE jest potomkiem dbd30bd5e7 (sprawdzone `git merge-base --is-ancestor`) i ma CARGO_BUILD_JOBS: 2, więc liczy się jako PRZED.

Przebiegi rust-engine.yml na gałęzi: 30 wpisów, wszystkie attempt 1. 28 z jobami, 2 anulowane bez jobów (53024056486, 53014496656). Anulowany 51737137211 (830f72046, job parity 1150 s) z jobami, wyłączony ze statystyk.

(a) Job „Native Windows parity, tests, clippy and benchmarks” (started_at -> completed_at):

| grupa | n | mediana | min | max | średnia |
|---|---|---|---|---|---|
| PRZED (CARGO_BUILD_JOBS 2, sukces jobu) | 26 | 3940,5 s | 2396 s | 4904 s | 3770 s |
| PO (CARGO_BUILD_JOBS 4) | 1 | 3559 s | 3559 s | 3559 s | 3559 s |

Przebieg PO dla jobu parity: run 53128574601 (SHA 570ef9bed), success, 3559 s. Spadek -9,7 % vs mediana PRZED, w granicach rozrzutu PRZED.

Kroki jobu parity (mediana PRZED vs PO):

| krok | PRZED n=26 mediana | PO n=1 |
|---|---|---|
| Checkout | 43 s | 27 s |
| Fetch web pin object | 23 s | 23 s |
| Install Rust 1.100.1 with quality tools | 13 s | 14 s |
| Format check (batched) | 19 s | 20 s |
| Public parity and golden vectors | 308 s | 254 s |
| All engine targets | 2756 s (min 1650, max 3535) | 2835 s |
| Clippy | 101 s | 92 s |
| Benchmark profile compile | 286 s | 285 s |

(b) Krok „Slow engine targets (suite_slow, p6_d4_relief_seeds)” WEWNĄTRZ jobu parity (przebiegi PRZED, n=9): mediana 920 s, min 577 s, max 1061 s. W PO ten krok w jobie parity nie występuje (zmiana struktury CI, nie pomiar).

(c) Job `windows-slow` (Slow engine targets, native Windows; CARGO_BUILD_JOBS: 2 w obu wersjach, kontrola):
- PRZED, success, n=4: 53073416824 (811 s), 53095596848 (868 s), 53088221780 (909 s), 53120218299 (851 s); mediana 859,5 s, min 811 s, max 909 s.
- PO, success, n=1: 53128574601 (570ef9bed), 1384 s.
- Czerwone (obie z SHA PRZED zmianą, nie wchodzą do mediany PRZED): 53110145066 (8566ec3cb, 1395 s) i 53102623723 (7e0ef22df, 1463 s). Obie czerwone na teście p6_d4_start_city_names.rs:293:9 (asercja „start cities differ from web”, sumer), zob. ZNANE OBSERWACJE.

Czerwone i anulowane:
- 53102623723 (7e0ef22df, failure): linux-slow i windows-slow padły na `p6_d4_start_city_names::session_start_city_names_match_web` (tests/suites/../p6_d4_start_city_names.rs:293:9). Job parity w tym runie: success (3917 s).
- 53110145066 (8566ec3cb, failure): ten sam test i asercja, linux-slow i windows-slow. Job parity: success (4280 s).
- Po tych przebiegach job slow przeszedł (53120218299, 570ef9bed). Przyczyny błędu nie zdiagnozowano; nie jest to pomiar czasu.
- 51737137211 (830f72046, cancelled): job parity anulowany po 1150 s, przed zmianą (CARGO_BUILD_JOBS: 2). Log sprawdzony (4138 linii): brak przyczyny anulowania w logu.
- 53024056486 (9b951a538) i 53014496656 (546483fb5): cancelled, 0 jobów. Przyczyna NIE SPRAWDZONA (brak treści logu i adnotacji w API).

## K2. Wniosek

BRAK DOWODU ZYSKU. Za mało danych, żeby stwierdzić zysk (n=1 po zmianie, n=26 przed dla jobu parity).
- Job parity PO 3559 s jest o 9,7 % poniżej mediany PRZED (3940,5 s), ale mieści się w rozrzucie PRZED (min 2396 s, max 4904 s). Dominujący krok All engine targets nie pokazuje zysku (2835 s vs 2756,5 s).
- Kontrola: job windows-slow z niezmienioną konfiguracją (CARGO_BUILD_JOBS: 2) w przebiegu PO wyszedł 1384 s wobec mediany PRZED 859,5 s, czyli +61 %. To możliwy sygnał obciążenia współdzielonego runnera (dispatch: równoległe tematy na 4 rdzeniach) albo szumu. Skoro kontrola była wolniejsza, spadek w jobie parity w tym samym przebiegu nie może być przypisany zmianie bez dodatkowych danych.
- Liczba vCPU runnera windows-latest nie występuje w logu (log runu 570ef9bed: Windows Server 2025, image windows-2025-vs2026 20261213.340.1, Hosted Compute Agent). Nie da się potwierdzić z logu, czy 4 joby mają pokrycie w vCPU.
- Czasy CPU (user) nie były mierzone lokalnie: pomiar jest na zdalnym runnerze CI, bez dostępu do jego CPU time. Porównanie w tych samych warunkach nie jest możliwe z tego środowiska.
- Rekomendacja: co najmniej 5-10 zielonych przebiegów po dbd30bd5e7 (bez rerunów przez agentów), z kontrolą windows-slow w tych samych przebiegach, żeby medianę zmiany porównać z medianą kontroli.

## K3. Bramki

- git diff --check ace58ef7248491ab0ec8e76b85c3f3023e9d70b5..fa3265b78e: czysto (exit 0).
- tools/i18n/check-new-code-en.mjs --base ace58ef7248491ab0ec8e76b85c3f3023e9d70b5 --head HEAD: „0 hit(s); 0 warning(s); 0 in-scope added line(s) in 0 file(s) checked” (katalog dyspozycje/ wykluczony); bramka 0 trafień.
- Nie uruchamiano cargo ani npm (brak zmian kodu, brak node_modules, brak CARGO_TARGET_DIR do usunięcia).

TESTY:
- git diff --check ace58ef7..fa3265b78e: czysto.
- check-new-code-en.mjs --base ace58ef7 --head HEAD: 0 trafień.
- Ancestry: dbd30bd5e7 jest przodkiem HEAD; 6a3be04a5 NIE jest przodkiem dbd30bd5e7 (PRZED); dbd30bd5e7 NIE jest przodkiem 6a3be04a5.
- Kroki i joby z cache (cwin-data: runs.json, run-<id>.json, steps-win.json) zgodne z tabelami K1 (przeliczone ponownie w obronie: mediana 920 / min 577 / max 1061 dla 9 przebiegów; windows-slow PRZED 811, 851, 868, 909 -> mediana 859,5; PO 1384).
- Odczyt GitHub API/CLI wyłącznie; brak rerunów, brak pushy.

BLOKADY:
- Liczba vCPU runnera nie występuje w logach: K2 nie potwierdzone.
- n=1 po zmianie: brak dowodu zysku.
- Kontrola windows-slow w PO +61 % vs mediana PRZED: nierozstrzygnięte (możliwe obciążenie runnera lub szum).
- Przyczyna anulowania 53024056486 i 53014496656: nie sprawdzono (0 jobów, brak logu).
- Czerwone testy p6_d4_start_city_names (53102623723, 53110145066): poza zakresem czasu, zgłoszone.
- Brak decyzji właściciela: nic nie wymaga DECISION_REQUIRED w tej rundzie.

## ZNANE OBSERWACJE (poza zakresem czasu)

- p6_d4_start_city_names::session_start_city_names_match_web (tests/suites/../p6_d4_start_city_names.rs:293:9): czerwony w 53102623723 i 53110145066, zielony w 53120218299 i 570ef9bed. Niestabilność lub stan zależny od kolejności, bez diagnozy.

RUNDY: 1/10 (runda obrony 1; poprawka raportu Operatora)
NASTĘPNY KROK: Evaluator runda 2 (to samo ID i gałąź) — weryfikacja poprawek 1-4 i nowych danych windows-slow (K1 b-c, K2).
DEPLOY/PUSH: NIE WYKONANO
