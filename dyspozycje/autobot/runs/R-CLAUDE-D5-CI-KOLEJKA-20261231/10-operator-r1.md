STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-KOLEJKA-20261231
GOAL: Poz. 174: zmierzyć czas oczekiwania jobów w kolejce (renderer, MSRV, lint i inne) na gałęzi rust-port-wip/civ3-claude-20261220, ustalić przyczynę i zaproponować skrócenie bez utraty pokrycia.
ZMIANY/COMMIT: Brak zmian w workflowach, tools/ i gra/. Dodany tylko raport 10-operator-r1.md w katalogu runu (allowlista: katalog runu). SHA commita raportu: patrz pole commit w odpowiedzi strukturalnej. Baza 4d028de011, HEAD worktree 5063852e3f.
TESTY: Brak uruchomień cargo i npm (zgodnie z dispatchem nie było potrzeby zmian kodu). Pomiar: gh api (wyłącznie odczyt REST) na ostatnich 40 zakończonych przebiegach gałęzi rust-port-wip/civ3-claude-20261220 (numery 395-431, 375-393 oraz 336, 296, 307, 369, 391, 398 itd.; zakres czasu 2026-12-31 19:18 - 22:37 UTC). Dane surowe: /tmp/claude-0/s/978716030049/scratchpad/kolejka/runs.tsv, jobs.tsv, toolsruns.tsv, skrypt stats.py. Czas CPU (user) nie jest dostępny przez API i nie został zmierzony; czasy są z API (created/started/completed), nie z lokalnych pomiarów, więc nie są porównywane w tych samych warunkach obciążenia lokalnego.

## K1: pomiar (czas w kolejce = started_at - created_at joba; czas pracy = completed_at - started_at)

Próba: 40 przebiegów (wszystkie zakończone na gałęzi). Joby zmaterializowane: 32 joby z 14 przebiegów. 26 z 40 przebiegów (wszystkie "Tools tests", ponad połowa z nich) zostało anulowanych zanim powstał jakikolwiek job (0 jobów). Ich czasu w kolejce nie da się zmierzyć z API.

| Job (workflow) | n | Kolejka mediana / max | Praca mediana / max | Runner |
|---|---|---|---|---|
| Public parity, tests, clippy and benchmarks (rust-engine) | 1 | 1808 s / 1808 s | 2583 s / 2583 s | ubuntu-latest |
| Native Windows parity, tests, clippy and benchmarks (rust-engine) | 1 | 434 s / 434 s | 3682 s / 3682 s | windows-latest |
| civ-desktop on MSRV 1.88 (msrv) | 1 | 3642 s / 3642 s | 233 s / 233 s | ubuntu-latest |
| MSRV 1.88 check (rust-port/view-model) (rust-lint) | 1 | 3505 s | 64 s | ubuntu-latest |
| MSRV 1.88 check (rust-port/renderer/tools/web_compare/engine_inputs) (rust-renderer) | 1 | 3456 s | 92 s | ubuntu-latest |
| Declaration guard (msrv) | 1 | 3093 s | 57 s | ubuntu-latest |
| MSRV 1.88 check (rust-port/client) | 1 | 2669 s | 94 s | ubuntu-latest |
| civ-i18n (fmt, test, clippy) (rust-lint) | 1 | 2232 s | 57 s | ubuntu-latest |
| Shared direct dependency versions match across lockfiles (cargo-locked/tauri) | 1 | 1989 s | 46 s | ubuntu-latest |
| Lint added lines for Polish letters (blocking) (code-language) | 1 | 1825 s | 159 s | ubuntu-latest |
| gpu3d tests on lavapipe (serial, no skip) (rust-renderer) | 1 | 1735 s | 1162 s | ubuntu-latest |
| Guard - test steps after a lint step still run | 1 | 1738 s | 54 s | ubuntu-latest |
| civ-engine on MSRV 1.88 (msrv) | 1 | 1186 s | 129 s | ubuntu-latest |
| cargo check --locked on Windows (tauri-windows-check) | 1 | 744 s | 251 s | windows-latest |
| Typecheck i harness:mapa-duza (frontend-v2) | 1 | 318 s | 743 s | ubuntu-latest |
| bridge contract (bridge-contract) | 1 | 251 s | 669 s | ubuntu-latest |
| Tools tests (node --test ...) (tools-testy) | 7 | 342 s / 2153 s | 127 s / 132 s | ubuntu-latest |
| Fixture generators (byte for byte) (tools-testy) | 7 | 54 s / 1820 s | 219 s / 232 s | ubuntu-24.04 |

Uwaga o próbie: n=1 dla większości jobów, więc mediana i maksimum są w praktyce tą samą pojedynczą wartością. Zestawienie pokazuje rząd wielkości (kilkaset do ponad 3600 s w kolejce), nie stabilny rozkład.

Wnioski liczbowe: w 14 przebiegach z zmaterializowanymi jobami mediana kolejki dla jobów MSRV i lint wynosi ponad 1800 s; dla "Tools tests" (uruchamianego na każdym push) mediana 342 s, a maks. 2153 s. Dla jobów z rust-engine czas pracy jest dominujący (2583 s i 3682 s), a sam job nie jest długo w kolejce (434-1808 s).

Tempo: na gałęzi 56 przebiegów w 3 h 19 min (od przebiegu 375 o 20:16 do 430 o 22:33 UTC), czyli ok. 17 przebiegów na godzinę. Każdy push uruchamia od ~8 do ~10 workflowów.

## K2: przyczyna oczekiwania

1. Limit równoległych jobów runnerów (ustalone pośrednio, nie bezpośrednio): w obrębie jednego commita joby z różnych workflowów (rust-engine, msrv, rust-lint, rust-renderer, tools-testy, frontend-v2) startują jednocześnie, bez zależności needs. Brak `needs:` w workflowach (grep po .github/workflows, bez rust-engine.yml i z nim: wynik pusty). Kolejka rośnie więc z liczbą równoległych przebiegów na tej samej puli runnerów (wiele tematów D5 działa równolegle na tej samej gałęzi). Limit puli dla organizacji nie jest widoczny przez API i nie jest ustalony; nazywam to niezmierzonym.
2. Długie joby rust-engine zajmują runnery: rust-engine.yml:36 (timeout-minutes: 90, "Public parity..." run 2583 s) i rust-engine.yml:172-173 (Windows parity, run 3682 s, windows-latest). Każdy push dokłada ~1 h 40 min pracy runnerów samego rust-engine.
3. Anulowania: 26 z 40 przebiegów (wszystkie "Tools tests") ma conclusion=cancelled bez jobów, a zakończenie każdego z nich pokrywa się z utworzeniem następnego przebiegu w tej samej grupie concurrency z dokładnością do 1-2 s (przykłady: przebieg 395 anulowany 21:20:40, przebieg 397 utworzony 21:20:38; przebieg 420 anulowany 22:06:52, przebieg 422 utworzony 22:06:51; przebieg 430 anulowany 22:37:06, przebieg 53049580233 utworzony 22:37:05). To wskazuje na concurrency cancel-in-progress.
   SPRZECZNOŚĆ DO WYJAŚNIENIA: tools-testy.yml:47-49 (grupa tools-testy-${{ github.workflow }}-${{ github.ref }}, cancel-in-progress: ${{ github.ref != 'refs/heads/rust-port-wip/civ3-claude-20261220' }}) przy ref tej gałęzi powinien dać false, czyli bez anulowania. Ten sam wzór jest w pozostałych workflowach (np. actionlint.yml:30, msrv.yml:40, rust-engine.yml:28). Nie ustaliłem z API, dlaczego wyliczenie daje true (inny ref w zdarzeniu push, inna wersja pliku w commicie uruchomienia albo anulowanie zewnętrzne). Tego nie da się ustalić bez logu uruchomienia; nazywam to niewyjaśnionym.
4. Fixture generators i Tools tests są na ubuntu-24.04 / ubuntu-latest bez limitów własnych (brak strategy.max-parallel w tools-testy.yml; w msrv.yml:182-183 fail-fast: false dla matrycy libs, bez max-parallel) — matryca libs (msrv.yml:178-206) i rust-lint wstawiają wiele równoległych jobów na tym samym typie runnera.

## K3: propozycje (BEZ zmian w tym przebiegu)

Zgodnie z K3 zmiany w workflowach są dozwolone tylko, gdy nie zmniejszają pokrycia i nie zmieniają progów. Żadna z poniższych propozycji nie spełnia tego bez dalszej weryfikacji, więc nic nie zmieniłem. Actionlint i tools/**/*.test.mjs nie były uruchamiane (brak zmian).

P1 (najwyższy priorytet, bez utraty pokrycia): wyjaśnić przyczynę anulowań z K2 pkt 3. Jeśli concurrency ma nie anulować na gałęzi wip (intencja z tools-testy.yml:49), to 26 anulowań w tym przebiegu to koszt wyliczony w wyniku. Zysk: zwolnienie kolejki dla przebiegów, które faktycznie się kończą. Koszt: brak; zmiana tylko wyrażenia concurrency. Nie oszacowano liczbowo (wymaga logu anulowania).

P2 (proponowane, do decyzji po P1): "Tools tests" uruchamia się na każdym push i pull_request bez paths (tools-testy.yml:1-7, z uzasadnieniem w komentarzu). Zmiana na paths zmniejszyłaby liczbę przebiegów, ale komentarz świadomie tego nie robi, bo testy czytają pliki w całym repo. Propozycja: nie zmieniać bez zmiany tej decyzji. Zysk: ok. 127 s pracy na przebieg; koszt: możliwe pominięcie testu przy nowym odczycie pliku.

P3 (rust-engine.yml, tylko propozycja, bo trwa tam osobne scalenie): "Native Windows parity" (3682 s) i "Public parity" (2583 s) to ponad 6200 s pracy na jeden push. Propozycja: przenieść część kroków benchmark/clippy-slow do osobnego workflowu uruchamianego tylko na wybranych zdarzeniach. Koszt: utrata pokrycia na push, jeśli nie zostanie zachowane w innym miejscu; wymaga decyzji właściciela i nie jest zmianą bez utraty pokrycia.

P4 (zmniejszenie liczby przebiegów): 56 przebiegów w 3 h 19 min na jednej gałęzi. Propozycja: nie zmieniać w tym temacie; to skutek tempa pushy, nie konfiguracji.

## Ograniczenia pomiaru

- gh auth status zgłasza błąd logowania (GH_TOKEN), ale wywołania REST działają; użyto tylko GET.
- Brak logów uruchomień, więc przyczyny anulowań i limitu puli runnerów nie są potwierdzone źródłowo.
- Próba n=1 dla większości jobów; wartości max i mediana w praktyce się pokrywają.

BLOKADY: Brak blokad technicznych. Nieustalone: limit równoległych jobów organizacji; mechanizm anulowań (K2 pkt 3, sprzeczność z tools-testy.yml:49).
RUNDY: 1/10
NASTĘPNY KROK: Runda 2 (dla Operatora po Evaluatorze): ustalić mechanizm anulowań (P1) przez wpisy runów/logi, a przed zmianą workflowów potwierdzić, że pokrycie i progi zostają. P3 jako propozycja dla właściciela.
DEPLOY/PUSH: NIE WYKONANO
