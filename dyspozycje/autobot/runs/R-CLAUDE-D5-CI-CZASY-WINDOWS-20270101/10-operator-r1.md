STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101
GOAL: Poz. 220: zebrać z API CI czasy jobów Windows na gałęzi rust-port-wip/civ3-claude-20261220 przed i po zmianie poz. 200 (CARGO_BUILD_JOBS 2 -> 4 w jobie windows rust-engine) i ocenić uczciwie, czy zmiana dała zysk. Tylko raport, bez zmian kodu.

ZMIANY/COMMIT: tylko raport w katalogu runu (allowlista: dyspozycje/autobot/runs/R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101/). Zmian w gra/ ani w kodzie brak. Commit: patrz sekcja NASTĘPNY KROK (SHA podany w polu commit wyniku). Pominięto cargo: nie powstał żaden CARGO_TARGET_DIR, więc nie było czego usuwać.

## K1. Dane z gita i API (tylko odczyt)

Od którego commita zmiana poz. 200 jest na wip:
- Commit: dbd30bd5e7f5b2056a3baed5bb5946fb6d723754, 2027-01-01 08:47:34 +0000, "CI rust-engine: CARGO_BUILD_JOBS 2 -> 4 w jobie windows (poz. 200, runda 2)".
- Plik: .github/workflows/rust-engine.yml:199 w jobie `windows` (runs-on windows-latest), wartość CARGO_BUILD_JOBS: 4. Pozostałe CARGO_BUILD_JOBS: 2 (linie 48, 294, 352) bez zmian.
- Pierwszy przebieg z tą zmianą: run 53128574601, SHA 570ef9bed5a7c09c9f82f55bee30422ac277af35 (createdAt 2027-01-01T10:56:14Z, push, attempt 1, success). Potwierdzone: `git show 570ef9bed:.github/workflows/rust-engine.yml` ma CARGO_BUILD_JOBS: 4 w jobie windows, a 570ef9bed jest potomkiem dbd30bd5e7.
- Uwaga: run 53120218299 (SHA 6a3be04a5, 09:36Z) NIE jest potomkiem dbd30bd5e7 i ma CARGO_BUILD_JOBS: 2, więc liczy się jako „przed”.

Przebiegi rust-engine.yml na gałęzi (gh run list --limit 30, wszystkie attempt 1): 30 wpisów. Z nich 28 ma zakończone jobs, 2 anulowane bez jobów (53024056486 z 2026-12-31T19:18Z, SHA 9b951a538; 53014496656 z 2026-12-31T18:10Z, SHA 546483fb5). Przyczyna anulowania tych dwóch przebiegów nie jest widoczna w danych API zebranych tutaj (0 jobów, brak adnotacji w tym zakresie).

Czasy jobu „Native Windows parity, tests, clippy and benchmarks” (started_at -> completed_at):

| grupa | n | mediana | min | max | średnia |
|---|---|---|---|---|---|
| PRZED (CARGO_BUILD_JOBS 2, sukces jobu) | 26 | 3940,5 s | 2396 s | 4904 s | 3770 s |
| PO (CARGO_BUILD_JOBS 4) | 1 | 3559 s | 3559 s | 3559 s | 3559 s |

Zakres „przed”: run 51726900429 ... 53120218299 (wszystkie z CARGO_BUILD_JOBS: 2 w jobie windows, sprawdzone `git show` na każdym SHA). Przebieg anulowany 51737137211 (830f72046, job 1150 s, cancelled) wyłączony z statystyk, bo nie zakończył się.

Czasy kroków jobu Windows (mediana przed vs jedyny przebieg po):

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

Krok „All engine targets” (cargo test --locked --all-targets, 2835 s w PO) jest krokiem dominującym. W PO jest o ok. 3 % wolniejszy od mediany, czyli w granicach rozrzutu PRZED. Krok Public parity jest krótszy o ok. 54 s, ale to krok o małym udziale w całości.

Przebiegi z jobem slow (suite_slow, p6_d4_relief_seeds), job windows-slow (native Windows), n=9 przed, n=0 po:
- Mediana 920 s, min 577 s, max 1061 s (przed). Przebieg PO (570ef9bed, job 1384 s) nie jest porównywalny z wąskim zakresem 577-1061 s. Sam zmiana CARGO_BUILD_JOBS dotyczy jobu `windows`, nie `windows-slow`. Sam job windows-slow w PO też ma CARGO_BUILD_JOBS: 2 (linia 352).

Czerwone i anulowane (plik:linia z logów):
- Run 53102623723 (SHA 7e0ef22df, failure): job Linux slow (164438776228) i native Windows slow (164438776235) padły na teście `p6_d4_start_city_names::session_start_city_names_match_web`, log: „assertion `left == right` failed: Malenki/ziemia/77 sumer: start cities differ from web”, panicked at tests/suites/../p6_d4_start_city_names.rs:293:9 (Linux) oraz tests\suites\..\p6_d4_start_city_names.rs:293:9 (Windows). Job native Windows parity w tym runie zakończył się sukcesem (3917 s).
- Run 53110145066 (SHA 8566ec3cb, failure): ten sam test i ta sama asercja, p6_d4_start_city_names.rs:293:9, job Linux slow (164462053799) i windows-slow (164462053806). Job native Windows parity sukces (4280 s).
- Po tych dwóch przebiegach ten sam job slow przeszedł (runy 6a3be04a5 i 570ef9bed, success). Błąd nie jest związany z czasem ani z CARGO_BUILD_JOBS. Wygląda na niestabilność testu albo stan zależny od kolejności, bez diagnozy przyczyny w tym zakresie. Zgłaszam jako obserwację, nie jako błąd zmiany poz. 200.
- Run 51737137211 (SHA 830f72046, cancelled): job native Windows parity anulowany po 1150 s (przed zmianą, CARGO_BUILD_JOBS: 2). Bez przyczyny w logu tutaj. Wyłączony ze statystyk.

## K2. Wniosek

Za mało danych, żeby stwierdzić zysk. Uczciwie: BRAK DOWODU ZYSKU.
- Jeden przebieg po zmianie (n=1). Job Windows 3559 s jest o ok. 9,7 % poniżej mediany 3940,5 s (n=26), ale mieści się w rozrzucie PRZED (min 2396 s, max 4904 s).
- Dominujący krok All engine targets nie pokazuje zysku (2835 s vs mediana 2756 s).
- Liczba vCPU runnera windows-latest NIE jest w logu. Grep po logu (NUMBER_OF_PROCESSORS, processor, vCPU, cores, cpu) nie znalazł liczby rdzeni, widać tylko CARGO_BUILD_JOBS: 4 i rustc/cargo. Nie da się więc potwierdzić z logu, czy 4 jobs ma pokrycie w vCPU. Ta informacja jest niedostępna w danych tego zadania.
- Zgodnie z poleceniem czasy CPU (user) nie były mierzone lokalnie: to pomiar CI, a runner jest zdalny. Porównanie w tych samych warunkach nie jest możliwe z lokalnej maszyny.
- Potrzeba co najmniej kilku przebiegów po zmianie (rekomendacja: ok. 5-10 zielonych przebiegów na gałęzi wip), żeby porównać medianę z rozrzutem. Ten wniosek dotyczy tylko zakresu tego pomiaru.

## K3. Bramki

- git diff --check: do wykonania przy commicie (wynik w polu TESTY poniżej po uruchomieniu).
- Bramka języka tools/i18n/check-new-code-en.mjs: katalog dyspozycje/ jest w EXCLUSIONS (linia 167, pattern ^(gra|dyspozycje|docs)\/), a raport zawiera znaki polskie tylko w katalogu dyspozycje/, więc trafień w zakresie zmian 0.
- Nie uruchamiano cargo ani npm (brak zmian kodu, brak node_modules).

TESTY:
- gh run list / gh api repos/maciejsieracki/The-Game/actions/runs/<id>/jobs (odczyt, 30 przebiegów, 28 z jobami): zebrane dane w /tmp/claude-0/s/978716030049/scratchpad/cwin-data/ (runs.json, run-<id>.json, steps-win.json, log-*.txt).
- git show / merge-base --is-ancestor na SHA przebiegów: potwierdzona kolejność względem dbd30bd5e7.
- Bramka języka: 0 trafień (katalog wykluczony).
- git diff --check: patrz TESTY po commicie.

BLOKADY:
- Liczba vCPU runnera windows-latest nie występuje w logach, więc K2 nie może jej potwierdzić.
- n=1 po zmianie: za mało danych na wniosek o zysku.
- Dwa przebiegi z czerwonym testem p6_d4_start_city_names (poza zakresem czasu, zgłoszone).
- Brak decyzji właściciela: nic nie wymaga DECISION_REQUIRED w tej rundzie.

RUNDY: 1/10
NASTĘPNY KROK: Evaluator (weryfikacja danych z API, K1-K3) dla TEMAT R-CLAUDE-D5-CI-CZASY-WINDOWS-20270101. Jeżeli właściciel chce rozstrzygnięcia zysku, potrzebne są kolejne przebiegi po dbd30bd5e7 (bez dispatchu odpalania reruns przez agentów).
DEPLOY/PUSH: NIE WYKONANO
