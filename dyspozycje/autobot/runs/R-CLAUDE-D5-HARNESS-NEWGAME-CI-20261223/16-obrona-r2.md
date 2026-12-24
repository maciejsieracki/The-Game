# 16-obrona-r2 — R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223
GOAL: harness:newgame działa jako krok frontend-v2.yml, albo jest dowiedzione, dlaczego jeszcze nie może.
ZMIANY/COMMIT: poprawka raportu Operatora `dyspozycje/autobot/runs/R-CLAUDE-D5-HARNESS-NEWGAME-CI-20261223/14-operator-r2.md` (4 zarzuty: pełny SHA commita `1c2af4905d72cfa5409cb69a959be6349c994867` w polu ZMIANY/COMMIT, linia `TESTY:` po ZMIANY/COMMIT, przyczyna `webVectorsSha256` oznaczona jako nieustalona bez przypisania do wrappera, usunięte zdanie o wymogu trailera w `00-dispatch.md`) oraz ten plik `16-obrona-r2.md`. Kod (`run-repin-ui2f.mjs:70`, poprawka R2-1 z commita `1c2af4905`), `frontend-v2.yml`, harness, `gra/`, `WERSJE.md` i baza `expected-newgame-diffs.json` nietknięte. Pełny SHA tego commita jest w polu `commit` wyniku (plik nie może zawierać własnego SHA). Baza poprawki: `1c2af4905`. Nieśledzony `15-evaluator-r2.md` nie został dodany do commita.

TESTY (weryfikacja poprawek raportu; bez zmian kodu, więc bez nowych biegów harnessu):
- `git rev-parse 1c2af4905` → `1c2af4905d72cfa5409cb69a959be6349c994867`; ten pełny SHA jest w linii 7 `14-operator-r2.md` (grep: 1 trafienie).
- `grep -c 'SHA w polu\|Najbardziej prawdopodobn\|dispatch wymaga\|Sam `Claude-Session`' 14-operator-r2.md` → 0 (wszystkie zakwestionowane frazy usunięte).
- `grep -n '^TESTY:' 14-operator-r2.md` → linia 8 (nowa linia po ZMIANY/COMMIT, z wynikami PRZED/PO).
- `grep -c 'Co-Authored-By' 00-dispatch.md` w worktree i w `git show 1c2af4905:…/00-dispatch.md` → 0; `git show be1bb4e2b:…/00-dispatch.md` → plik nieobecny w tej bazie.
- `git diff --check` → rc=0.
- `actionlint` i `node --check run-repin-ui2f.mjs` → zweryfikowane w rundzie 2 Operatora (rc=0); w tej rundzie kodu nie zmieniano.
- `ls -d .target` → brak katalogu (Cargo nie był uruchamiany, nic do usunięcia).

ODPOWIEDZI NA ZARZUTY EWALUATORA:
1. PRZYJMUJĘ — pole ZMIANY/COMMIT w `14-operator-r2.md:7` nie podawało SHA. Poprawka: „Commit na gałęzi `claude-wip/d5-harness-newgame-ci`: `1c2af4905d72cfa5409cb69a959be6349c994867`”. Dowód: `grep -n '^ZMIANY/COMMIT' 14-operator-r2.md` zawiera pełny SHA; `git show --stat 1c2af4905` pokazuje `14-operator-r2.md` i `run-repin-ui2f.mjs` (2 pliki, 62 wstawienia, 1 usunięcie).
2. PRZYJMUJĘ — zdanie „dispatch wymaga `Co-Authored-By: Claude <noreply@anthropic.com>`” było nieprawdziwe w odniesieniu do `00-dispatch.md`. Dowód: `grep -c 'Co-Authored-By'` na pliku w worktree i w `1c2af4905` → 0; w `be1bb4e2b` plik w ogóle nie istnieje (Ewaluator napisał „w bazie be1bb4e2b”; poprawnie: pliku tam nie ma). Zdanie usunięto z sekcji Uwagi (`14-operator-r2.md`, linia 47) i zastąpiono stwierdzeniem o wariancie z reguły atrybucji sesji: commit `1c2af4905` ma `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session`. Dowód: `git log -1 --format=%B 1c2af4905` pokazuje oba wiersze. Dopisek rundy (literalny `Co-Authored-By: Claude <noreply@anthropic.com>`) pozostaje rozbieżnością, patrz uwaga A.
3. PRZYJMUJĘ — brakowało etykiety `TESTY:` z kontraktu dispatchu rundy 2. Dodano w `14-operator-r2.md:8` linię bezpośrednio po ZMIANY/COMMIT: PRZED rc=2 `BŁĄD harnessu: Error: Cannot find module '/opt/node-tools/node_modules/playwright'` (`r2-ci/repro-r1-prefix.log`); PO rc=0 `scenariuszy=35 pageerror+console.error=0 oczekiwane=124 known_bug=6 nieoczekiwane=0 nieaktualne=0` (`r2-ci/run-r2-postfix.log`). Dowód: `grep -n '^TESTY:'` → linia 8.
4. PRZYJMUJĘ — przypisanie różnicy `webVectorsSha256` do ścieżki wrappera usunięto. W `14-operator-r2.md:34` przyczyna opisana jako NIEUSTALONA i zależną od środowiska lub uruchomienia. Dowody z logów, które Ewaluator może odtworzyć: `1ac076ca…` w `r2-ci/diag-host-browser.log` (host, `PLAYWRIGHT_DIR` z `/opt/node-tools`, przeglądarka przez wrapper w `/opt/pw-browsers`); `47dafc79…` w `eval-r2-ci/run-host.log` (host, `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers`), w `eval-r2-ci/run-post.log` i w `r2-ci/run-r2-postfix.log` (układ CI-like bez `/opt`, wrapper zastąpiony symlinkiem). Układ z wrapperem dał więc raz jeden hash, raz drugi, a układ bez wrappera dał hash z drugiej grupy. Wrapper nie wyjaśnia różnicy, a źródło `1ac076ca…` nie zostało odtworzone. Dowód: `grep -c 'Najbardziej prawdopodobn'` → 0; `grep -n 'NIEUSTALONA'` → linia 34. Hash nie jest bramką (0 trafień w `expected-newgame-diffs.json`).

UWAGI (bez wymogu obrony, nie zmieniano):
A. DO DECYZJI CZŁOWIEKA — wariant trailera Co-Authored-By. Dopisek rundy 2 podaje literalnie `Co-Authored-By: Claude <noreply@anthropic.com>`. Reguła atrybucji sesji wskazuje `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` + `Claude-Session`. Ten commit Obrony r2 użył wariantu z reguły sesji, tak jak commit `1c2af4905` i Obrona r1; nie dodano drugiej linii `Co-Authored-By`. Rozstrzygnięcie, który wariant obowiązuje w dalszych commitach tematu, należy do właściciela lub Final Control.
B. Ustalenia 5–7 Ewaluatora (przeglądarka z lokalnej kopii `/opt/pw-browsers`, nie z `playwright install` na runnerze; czas joba K3 niezmierzony na runnerze; pin w trzech miejscach) nie były zarzutami i nie zostały zmienione.
C. Przy różnicy hashu: decyzja, czy `webVectorsSha256` ma być bramką, należy do działu (jak w raporcie Operatora); nie blokuje integracji.

BLOKADY: brak blokad technicznych dla poprawek r2. Otwarte: K6 (push i bieg frontend-v2 na GitHub, po osobnej autoryzacji; agenci nie pushują), pomiar czasu joba na runnerze (K3), różnice fontów i przeglądarki CI względem bazy (R2-3, do zmierzenia po K6), decyzja z uwagi A (trailer).

RUNDY: 2/5. Poprzedni werdykt Ewaluatora r2: PASS-WITH-NOTES, defenseNeeded=true (ustalenia 1–4). Obrona r2: wszystkie cztery zarzuty PRZYJĘTE i naprawione w `14-operator-r2.md`. Decyzja właściciela wymagana: tylko uwaga A, nie blokuje Final Control.

NASTĘPNY KROK: Final Control r2 z tym samym ID na commicie tej Obrony r2 (ten SHA podaje pole `commit` wyniku). Integracja przez orkiestratora dopiero po Final Control; K6 po pushu i osobnej autoryzacji.

DEPLOY/PUSH: NIE WYKONANO
