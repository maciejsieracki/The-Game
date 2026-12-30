STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-MSRV-RENDERER-DUBEL-20261230
GOAL: Zmierzyć, co daje powtórka testów MSRV 1.88 renderera, i potwierdzić gotowy wariant skrócony do decyzji. Zakres CI bez zmian.
ZMIANY/COMMIT: Stan oceniany: 7b5332d7ae (gałąź claude-wip/d5-msrv-dubel). Zakres fc3ddfba..7b5332d: wyłącznie katalog runu (00-dispatch.md, 10-operator-r1.md, 11-wariant-V1-msrv-no-run.diff, 12-obrona-r1.md). Brak zmian w .github, tools, src-tauri, gra/. FC nic nie zmienia i nic nie commituje; ten plik (13-final-control-r1.md) to jedyny nowy artefakt, zapisany jako untracked w worktree tematu.
TESTY: patrz tabela K1 poniżej.
BLOKADY: brak blokad technicznych. Ustalenie wymagające poprawy: pełna historia T2 pomija poprzednika joba (MSRV 1.87), patrz ustalenie 1.
RUNDY: 1/5
NASTĘPNY KROK: runda 2 (Operator): uzupełnić T2 o historię joba MSRV 1.87 i przyczynę jego czerwonych przebiegów (albo oznaczyć przyczynę jako niezweryfikowaną), przeliczyć wniosek o utracie pokrycia V1; decyzje właściciela (zarzuty 4 i 6) zostawić jako DO DECYZJI CZŁOWIEKA.
DEPLOY/PUSH: NIE WYKONANO

## Metoda
- Worktree FC: detached 7b5332d7ae, usunięty po zakończeniu. Merge-base z fc3ddfba = fc3ddfba (baza).
- Historia CI: gh api, tylko odczyt, bez rerunów. rust-renderer.yml: 478 zakończonych przebiegów (wszystkie strony API), jobs per przebieg. Dane robocze w katalogu scratchpad (rr-runs.tsv, rr-jobs.tsv, msrv-steps.tsv).
- Odpowiedzi i zarzuty oceniane z treści zlecenia. Katalog raportów (w tym 10-operator-r1.md) nie był czytany, zgodnie z zleceniem. Zgodność treści raportu z poprawkami nie została sprawdzona.

## Ustalenia per zarzut

1. NAPRAW. Potwierdzone na 7b5332d: rust-renderer.yml:128 nazwa kroku linux, :132 cargo test linux; :163 nazwa kroku msrv, :166 cargo test msrv (`cargo test --locked --all-targets --features gpu --no-fail-fast -- --test-threads=1`). Tożsamość: krok msrv to rust-renderer.yml, nie msrv.yml (msrv.yml:45: "The renderer MSRV job (gpu tests) lives in rust-renderer.yml.").

2. NAPRAW (odrzucenie korekty liczb jest uzasadnione). Odtworzone przez gh api: 100 najnowszych zakończonych przebiegów rust-renderer.yml (najnowszy created 2026-12-30T17:00:11Z, najstarszy 2026-12-24T13:47:46Z). Job "MSRV 1.88 build and tests (feature gpu)": 98 jobów = 91 success / 7 cancelled / 0 failure. Poziom workflow: 82 success / 8 cancelled / 10 failure. Liczb 93/7/100 nie odtworzono. Warunek: w raporcie musi być okno i data zapytania albo poprawne liczby (nie sprawdzono treści raportu).

3. NAPRAW dla joba 1.88 (ale patrz ustalenie 1). Historia joba "MSRV 1.88 build and tests (feature gpu)": 126 przebiegów z jobem (od 2026-12-24T00:27:55Z): 119 success / 7 cancelled / 0 failure. Krok "Tests on MSRV with the committed lock...": 121 wierszy kroków, 119 success / 2 cancelled; 5 przebiegów bez wiersza kroku (126-121), czyli krok nieosiągnięty. Zgodne z odpowiedzią.

4. DO DECYZJI CZŁOWIEKA. Nazwa joba rust-renderer.yml:139 "MSRV 1.88 build and tests (feature gpu)" po V1 nie opisuje działania (job tylko kompiluje, bez testów). Diff jej nie zmienia. tools/msrv-spojnosc.test.mjs:52 to dane makeFixture, nie odczyt pliku. Detekcja tools/msrv-spojnosc.mjs:108 (\bMSRV\b) działa dalej. node --test tools/msrv-spojnosc.test.mjs: 24 pass, 0 fail. Test nie wymusza nazwy realnego joba.

5. ODDAL (wyjątek przyjęty, z zastrzeżeniem). W 11-wariant-V1-msrv-no-run.diff linie 6 i 24 to puste linie kontekstowe (pojedyncza spacja). `git diff --check fc3ddfba..7b5332d` zgłasza dokładnie te dwie linie w pliku .diff. Zastosowanie diffa do kopii rust-renderer.yml z fc3ddfba (patch) daje 0 linii z końcowymi spacjami. Format unified diff wymaga takich linii, więc T4 w dosłownym brzmieniu nie jest spełnione dla pliku .diff.

6. DO DECYZJI CZŁOWIEKA. Po V1 nieaktualne są komentarze rust-renderer.yml:43-50 (msrv instaluje Mesa i uruchamia gpu tests na lavapipe), a także :54-61 (msrv job "passed in both attempts"). Diff ich nie zmienia. Nit: komentarz "Variant V1 ... not applied" w diffie trafiłby do pliku po zastosowaniu bez edycji.

## Ustalenie 1 (important) — historia T2 niepełna
Poprzednik joba istniał pod inną nazwą: "MSRV 1.87 build and tests (feature gpu)" w rust-renderer.yml. Dane gh api: 294 wiersze jobów, przedział 2026-10-21T19:53:21Z do 2026-12-24T15:22:01Z. Wynik: 79 failure (pierwszy 2026-11-15T21:25:19Z, ostatni 2026-12-23T03:24:06Z), 209 success, 6 cancelled. Przykładowe failed joby: 132963610475, 132976282356, 132977647933. W każdym czerwonym jobie krok o nazwie "Tests on MSRV with the committed lock" ma conclusion failure. Odpowiedź na zarzut 3 podaje 0 failure tylko dla nazwy 1.88, więc teza "nigdy nie była czerwona z tego powodu" nie jest ustalona. Przyczyna tych 79 czerwonych przebiegów nie jest zweryfikowana (nie czytano logów; odczyt logów dozwolony, rerunów nie). Ma to znaczenie dla decyzji V1: wariant zdejmuje wykonanie testów gpu z joba 1.88, a czerwone przebiegi na 1.87 mogły być wykryte tylko przez ten krok.

## Ustalenia pomocnicze (nie zarzuty)
- Czasy joba (gh api jobs, wall = completed_at - started_at), 4 najnowsze zielone przebiegi: MSRV 1.88: 52797489958 846 s, 52793606651 1078 s, 52791791103 832 s, 52782181469 811 s. Linux ("Format, clippy and tests (no GPU)"): 52797489958 692 s, 52793606651 720 s, 52791791103 922 s, 52782181469 712 s. Czasy kroków nie mierzono. Liczby z dispatchu (ok. 700 s, ok. 501 s) nie są odtwarzane przez te przebiegi (linux 692–922 s). Dispatch podaje, że powtórka jest w msrv.yml. Nieprawda: krok jest w rust-renderer.yml (patrz zarzut 1).
- tools/msrv-spojnosc.mjs na 7b5332d: OK (rc 0). Ten sam skrypt na kopii z zastosowanym V1 (patch): OK (rc 0), 20 pinów (4 MSRV 1.88, 16 CI 1.100.1). YAML z V1 parsuje się (python yaml).

## K1 — kryteria końca (pomiar na 7b5332d)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| T1a: ustalić krok i co uruchamia | sed rust-renderer.yml 128–132, 163–170; msrv.yml:45 | spełnione |
| T1b: czasy z ≥3 przebiegów CI (gh api, odczyt) | gh api runs/<id>/jobs, 4 zielone przebiegi, wartości jak wyżej (czas joba) | spełnione dla czasu joba; czasów kroków nie zmierzono |
| T2a: czy kiedykolwiek czerwona (job 1.88) | gh api, 478 runs, 126 z jobem: 119 success / 7 cancelled / 0 failure | spełnione |
| T2b: historia poprzednika 1.87 (ten sam krok gpu) | gh api, 294 joby, 79 failure w kroku "Tests on MSRV with the committed lock" | niespełnione (brak w odpowiedzi; ustalenie 1) |
| T2c: co powtórka wykrywa, czego nie wykrywa check --all-targets 1.88 ani testy 1.100.1 | analiza w raporcie operatora | nie zmierzono (treść analizy poza zakresem FC: katalog raportów nie czytany) |
| T3a: 2–3 warianty z czasem i utratą pokrycia, rekomendacja | treść raportu | nie zmierzono (jw.) |
| T3b: gotowy diff wariantu w katalogu runu, niezastosowany | patch -p0 na kopii z fc3ddfba: PATCH_OK; YAML OK; node --test 24/0; msrv-spojnosc.mjs rc 0 na HEAD i na V1 | spełnione |
| T4a: brak zmian w .github, tools, kodzie | git diff --name-status fc3ddfba..7b5332d: 4 pliki, wszystkie w katalogu runu | spełnione |
| T4b: git diff --check zielone | git diff --check fc3ddfba..7b5332d: 2 linie (11-...diff:6, :24) | niespełnione dosłownie (wyjątek, zarzut 5) |
| Brak zmian w gra/ i WERSJE.md; brak pushu/PR/merge | git diff --name-status (jw.) | spełnione |

Kryteria nie dające się zmierzyć z pozycji FC (T2c, T3a): treść analizy i rekomendacji jest w raporcie operatora, którego katalog FC nie czyta. Ocenia je Operator w rundzie 2.

## Werdykt
FAIL. Zakres git i odpowiedzi na zarzuty 1, 3, 5 i 2 są zgodne ze stanem repo. Ustalenie 1 (historia T2 bez joba 1.87, 79 czerwonych przebiegów na tym samym kroku gpu) to fałszywa lub niepełna teza, wpływająca na decyzję o V1. Runda 2 powinna ją uzupełnić. Zarzuty 4 i 6 zostają jako DO DECYZJI CZŁOWIEKA.

Sprzątanie: worktree FC usunięty (git worktree prune, lista pusta). Pliki robocze w scratchpad zostają.
