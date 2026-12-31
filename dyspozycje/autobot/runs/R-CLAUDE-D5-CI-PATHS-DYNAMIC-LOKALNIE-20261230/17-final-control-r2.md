STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PATHS-DYNAMIC-LOKALNIE-20261230
GOAL: Brak ścieżki w paths frontend-v2.yml daje czerwoną bramkę lokalnie, przed pushem (bramka frontend-v2-testy-node z sondą odczytów i check --dynamic).
ZMIANY/COMMIT: Stan zmierzony na 40a9e683f1ca98e9d6e9888af940828f63343e9a (gałąź claude-wip/d5-ci-paths). Merge-base z 71d046e13083278fadfc99db270205dfd1a17260 = 71d046e13 (zgodnie z dispatchem). Diff względem bazy: 15 plików, 663 insertów, 3 usunięcia. Zakres: katalog runu D5-CI-PATHS, tools/bramki-przed-push.map.json (poz. 98), oraz src-tauri/frontend-v2/src/viewRefresh.fixture.mjs (z merge a798de1, poz. 101; patrz zarzut 1). Własne commity tematu 171c5b58b1..40a9e683f1 (bez merge) dotykają tylko katalogu runu i map.json. Brak zmian w gra/, workflow, tools/*.mjs. git diff --check względem 71d046e13: czysto.
TESTY: Pomiary na świeżym worktree (detached, npm ci w src-tauri/frontend-v2, worktree usunięty na końcu).

Tabela kryteriów końca (dispatch K1-K5 + dopisek r2):

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1: bramka frontend-v2-testy-node uruchamia testy node z sondą odczytów (jak krok CI), potem check --dynamic; brak narzędzi = NIE SPRAWDZONO | Wykonano polecenie z tools/bramki-przed-push.map.json (bramki.frontend-v2-testy-node) w src-tauri/frontend-v2: RC=0. Wynik: Testy: 87 plików; tests 820, pass 814, fail 0, skipped 6; Sonda odczytow: 85441 wpisow; check-frontend-ci-paths: repo files read outside frontend-v2: 113; not covered by paths: 0; check-frontend-ci-paths: ok | spełnione |
| K2: usunięcie src-tauri/src/lib.rs z paths (obie gałęzie) czerwieni bramkę; przywrócenie zielono | Na logu z pełnej bramki (85441 wpisów, zawiera odczyt src-tauri/src/lib.rs przez src/controller/saveSlots.test.mjs) uruchomiono check --dynamic po usunięciu wpisu z frontend-v2.yml (linie 23 i 49): RC=1, "not covered by paths: 1", "read outside paths: src-tauri/src/lib.rs". Po przywróceniu pliku (cp z kopii, git status czysty): RC=0 "not covered by paths: 0". Uwaga: mutacja sprawdzona przez check na logu pełnej bramki, bez drugiego pełnego przebiegu testów | spełnione |
| K3: zmierzony czas; bramka długa (--pelne) jeśli ponad kilka sekund; bez podwójnego uruchamiania testów | real 2m33s, user 4m31s, sys 36s. Bramka oznaczona jako długa (tylko --pelne, plan: NIE URUCHOMIONO bez --pelne). Brak dubla: polecenie wyklucza tools/check-frontend-ci-paths.test.mjs (grep -v), który biegnie w frontend-ci-sciezki-testy (11/11 zielone) | spełnione |
| K4: pusty albo brakujący log sondy = czerwono lub NIE SPRAWDZONO | Pusty log: check --dynamic RC=1 ("no reads outside frontend-v2 recorded: the probe or its log is broken"). Brakujący log: RC=1 ("probe log missing"). Log w bramce to mktemp (zawsze istnieje), pusty wynik daje czerwono przez check | spełnione |
| K5: node --test tools/*.test.mjs tools/i18n/*.test.mjs; strażniki workflow; actionlint; KOD-EN z --base 71d046e13; git diff --check zielone | tools testy: RC=0, tests 706, pass 706, fail 0. Testy bramek (tools/bramki-przed-push.test.mjs, tools/gpu3d-filtr.test.mjs): 89/89. Strażnik frontend-ci-sciezki-testy (tools/check-frontend-ci-paths.test.mjs): RC=0, 11/11. actionlint .github/workflows/*.yml: RC=0, bez wyjścia. KOD-EN: `node tools/i18n/check-new-code-en.mjs --mode error --base 71d046e13083278fadfc99db270205dfd1a17260 ...`: RC=0, new-code-en: 0 hit(s), 0 warning(s). git diff --check 71d046e13: RC=0 | spełnione |
| r2: pełna bramka frontend-v2-testy-node z sondą zielona bez podnoszenia limitu sterty | Polecenie bramki nie zawiera max-old-space ani max_old (grep: 0 trafień w map.json); przebieg na domyślnym limicie sterty: RC=0 (patrz K1) | spełnione |
| r2: zmierz czas | 2m33s real (patrz K3) | spełnione |

Kryteria niemierzalne lokalnie (wymienione osobno):
- Kroki CI frontend-v2.yml bez odpowiednika lokalnego: harness:mapa-duza i harness:newgame wymagają Chromium/Playwright; sonda pinów (WEB_PINS_PROBE) i check-web-pins-ci: poza zakresem K1 (tak deklaruje opis bramki). Powód: środowisko bez przeglądarki i bez wymogu K1; nie zmierzone.
- Rzeczywisty run CI (paths w GitHub Actions): nie mierzony, poza zakresem lokalnym.
- Natywna aplikacja Tauri: nie uruchamiana (zgodnie z dispatchem).

BLOKADY: brak. Brak odpowiedzi na zarzuty (dispatch), więc każdy zarzut traktowany jak PRZYJMUJĘ; poniżej orzeczenia wobec faktycznego stanu.

ORZECZENIA PER ZARZUT:
1. NAPRAW (zapis w allowliście/rejestrze, bez zmiany kodu). src-tauri/frontend-v2/src/viewRefresh.fixture.mjs nie figuruje w allowliście dispatchu r1 i zmienia się w HEAD względem 71d046e13 (+4/-1). Źródło potwierdzone: merge a798de1eea (rodzice 171c5b58b1 i f0bd76b659, gałąź poz. 101 FRONT-TEST-OOM). Własne commity tematu tego pliku nie dotykają. Dopisek r2 wybrał wariant B i wskazał poz. 101 jako naprawę, ale nie rozszerzył allowlisty o ten plik (rozszerzenie dotyczy tylko scenariusza "nadal OOM"). Naprawa: orkiestrator zapisuje w rejestrze/dispatchu, że plik wchodzi z merge poz. 101 (zakres poz. 101, nie tego tematu) albo dopisuje go do allowlisty. Nie blokuje K1-K5 ani integracji tego tematu, bo treść pliku pochodzi z poz. 101 i była mierzona w bramce.
2. NAPRAW (wykonane w 40a9e683f1). Zarzut dotyczył opisu bramki (map.json:206) w starszej wersji. Obecny opis jest zgodny z faktem: krok CI w .github/workflows/frontend-v2.yml (find src tools -name '*.test.mjs' | sort, bez wykluczenia) nie wyklucza check-frontend-ci-paths.test.mjs, lokalna lista go pomija. Nic więcej do zrobienia.
3. NAPRAW (wykonane w 40a9e683f1). Opis bramki mówi, że sonda pinów (WEB_PINS_PROBE) jest poza bramką. Sprawdzone: polecenie ustawia tylko NODE_OPTIONS z READ probe i CI_PATHS_PROBE_LOG. Nic więcej do zrobienia.
4. ODDAL. Teza, że ścieżka z spacją zepsuje NODE_OPTIONS, nie potwierdza się dla użytego zapisu. Polecenie ustawia NODE_OPTIONS="--import=\"$(pwd)/tools/...probe.mjs\"" (cudzysłów w wartości). Test z katalogiem "sp ace" i tym samym zapisem: Node załadował sondę (PROBE-LOADED, RC=0). Zmiana nie jest potrzebna.

Dodatkowa obserwacja (bez wpływu na werdykt): polecenie zmienia set -eo pipefail na set -uo pipefail. Błąd testów zachowuje kod wyjścia (test_rc), a check --dynamic i tak biegnie. Zachowanie poprawne.

RUNDY: 2/10 (runda r2 tego tematu; poprzednia runda 1 zakończyła się BLOCK wg dopisku).
NASTĘPNY KROK: Orkiestrator decyduje o wpisie allowlisty/rejestru dla viewRefresh.fixture.mjs (zarzut 1). Bez zmian kodu w tym temacie. Integracja i decyzja o merge poza zakresem FC.
DEPLOY/PUSH: NIE WYKONANO
