# 13-final-control-r1 — R-CLAUDE-D5-CI-REPIN-RENDER3-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-REPIN-RENDER3-20261231
GOAL: wpiąć verify:repin-render3 (+ :mutate) w job frontend-v2 z pobraniem refów webu; K1–K3 z 00-dispatch.md.
STAN ZBADANY: 6325e7477202b90685d2ac19dfc8787bf6fba00e (gałąź claude-wip/d5-ren3), baza merge-base = 41ff601ac5 (zgodna z BAZA w dispatchu).
RUNDA: 1/10

ZMIANY/COMMIT (zakres = allowlista)
- git diff --stat 41ff601ac5 6325e74772: 6 plików, 157+/3-.
  - .github/workflows/frontend-v2.yml (allowlista: workflow): nowy krok "Weryfikator repin render-3" z run-logged.sh, env NODE_OPTIONS probe, pull_request.paths i push.paths (po 6 wzorców), nagłówek linie 15-16.
  - tools/bramki-przed-push.map.json (allowlista: tools/**): bramka frontend-v2-repin-render3, reguła odczytów, wpis w frontend-v2.yml.
  - src-tauri/frontend-v2/tools/verify-repin-render3-scope.mjs (allowlista: src-tauri/frontend-v2/tools/**): flaga --require-web (SKIP -> FAIL).
  - dyspozycje/autobot/runs/R-CLAUDE-D5-CI-REPIN-RENDER3-20261231/ (katalog runu).
- Poza allowlistą: brak. gra/: brak zmian. WERSJE.md: brak zmian. package.json: brak zmian. git diff --check: czysto.
- Commit przez FC: nie wykonano. Kod nie był poprawiany.

ZARZUTY (rozstrzygnięcie)
1. NAPRAW. Zarzut potwierdzony przed poprawką: odwrócony dowód (usunięcie 6 wzorców z obu triggerów, 12 linii) daje check-frontend-ci-paths.mjs --dynamic: "not covered by paths: 324", rc 1. Po poprawce (stan 6325e74772): "not covered by paths: 0", "check-frontend-ci-paths: ok", rc 0. Wzorce w pull_request.paths (linie 37-42) i push.paths (linie 69-74) są identyczne; nagłówek linie 15-16. Poprawka jest zgodna z odpowiedzią obrony.
2. NAPRAW. Brak dowodu strażnika u Operatora został uzupełniony w obronie i zweryfikowany przeze mnie: probe na verify:repin-render3 --require-web + verify mutate (log z obu kroków, 2481 linii, 1241 unikalnych odczytanych plików) i check-frontend-ci-paths --dynamic rc 0. Uwaga (nie blokuje): liczba "1336 wpisów" z obrony nie została odtworzona; ja zmierzyłem 1240 wpisów dla samego verify i 2481 linii dla verify+mutate. Liczba zależy od zestawu kroków; w raporcie obrony należy podać zestaw, z którego pochodzi 1336, albo poprawić liczbę.

POMIARY K1–K3 (kryteria końca z 00-dispatch.md; 00-dispatch.md na 6325e74772 ma tylko RUNDA 1/10 i K1–K3, bez dopisków rund)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: oba polecenia w frontend-v2.yml przez run-logged.sh | grep kroku "Weryfikator repin render-3": `run-logged.sh verify-repin-render3 npm run verify:repin-render3 -- --require-web` i `run-logged.sh verify-repin-render3-mutate npm run verify:repin-render3:mutate`; actionlint .github/workflows/*.yml rc 0 | spełnione |
| K1b: pobranie obiektów git (czysty płytki klon) | `git init` + `git fetch --depth=1 file:///home/user/The-Game 6325e74772`, checkout; `git fetch --depth=1` pinów 86d510c667 i 9b019a7d89 (oba cat-file: commit); `verify-repin-render3-scope.mjs --require-web` -> "OK (9 plików webu, 3 kotwic Rust)" rc 0; `--self-test` -> "30/30 zabitych, negatywy 6/6" rc 0. Dodatkowo fetch obu pinów z origin GitHub `--depth=1` rc 0 | spełnione (uwaga: commit 6325e74772 nie jest na origin, więc klon testowany lokalnym remote file://) |
| K1c: bez pobrania krok czerwieni, nie pomija | ten sam klon bez pinów: "SKIP C2 ... (--require-web: SKIP = FAIL)", "verify-repin-render3-scope: FAIL (1)", rc 1 | spełnione |
| K2a: bramka lokalna w tools/bramki-przed-push.map.json | wpis frontend-v2-repin-render3 (polecenia: verify --require-web i :mutate) + reguła odczytów i wpis w "frontend-v2.yml" lokalne; `node --test tools/bramki-przed-push.test.mjs` (z katalogu repo) -> 73/73 pass, rc 0 | spełnione |
| K2b: strażniki zielone (web pins, reads, logi, wyzwalacze) | web pins: `node tools/check-web-pins-ci.mjs --job frontend-v2 --log <pins-log>` -> "every pin named by a git call is listed", rc 0 (950 git calls, 912 z pinem). Odczyty: `check-frontend-ci-paths.mjs --dynamic <reads-log>` -> "407 outside frontend-v2; not covered by paths: 0", "ok", rc 0. Wyzwalacze: `node --test tools/check-frontend-ci-paths.test.mjs` (z src-tauri/frontend-v2) -> 11/11 pass | spełnione |
| K3a: actionlint | `actionlint .github/workflows/*.yml` rc 0 (actionlint 1.7.12) | spełnione |
| K3b: tools/**/*.test.mjs zielone | root tools: `node --test` na 26 plikach -> 891/891 pass, 0 fail. src-tauri/frontend-v2/tools: 36 plików po `npm ci` (60 pakietów) -> 351 testów, 346 pass, 0 fail (5 nie-pass bez fail; nie zbadano, z jakiego powodu). Bez npm ci 35 testów padało na brak esbuild (ERR_MODULE_NOT_FOUND), co jest środowiskowe | spełnione |
| K3c: mutacja czerwieni | `verify-repin-render3-scope.mjs --self-test` -> "30/30 zabitych, negatywy 6/6", rc 0 | spełnione |
| K3d: merge-tree z wip bez konfliktów | `git merge-tree --write-tree HEAD origin/rust-port-wip/civ3-claude-20261220` rc 0, 0 wierszy "conflict" | spełnione |

NIEMIERZALNE (osobno)
- Pełny przebieg frontend-v2.yml na GitHub: niemierzalny z tej sesji, bo commit 6325e74772 nie jest na origin (push zakazany dla FC). Zmierzone zastępniki: klon lokalny, pobranie pinów z origin, actionlint, testy i strażniki lokalnie.
- Pełny zestaw testów frontend-v2 (tools + src) i Cargo: nie są kryteriami tego tematu i nie były uruchamiane w tym przebiegu (FC nie uruchamiał natywnej aplikacji Tauri; CARGO_TARGET_DIR nie powstał).

UWAGI (bez blokady integracji)
- N1: liczba 1336 z obrony nie odtworzona (patrz zarzut 2).
- N2: rozszerzenie paths o src-tauri/src/** i rust-port/{renderer,client,i18n,view-model,spike-gpu-embed}/src/** oznacza, że każda zmiana tych katalogów uruchamia job frontend-v2. To wymóg strażnika (bez wyjątków), a nie błąd; koszt CI zauważony do wiadomości orkiestratora.
- N3: flaga --require-web nie ma testu jednostkowego; zachowanie zweryfikowane ręcznie (K1c). Rozważyć test regresyjny w kolejnej paczce.
- N4: dyspozycja wymaga "usuń Cargo target po bramkach": Cargo nie był uruchamiany, więc nic nie usunięto; node_modules w worktree FC usunięto razem z worktree.

OBRONA: defenseNeeded = false. Brak ustaleń do naprawy przed integracją.

SPRZĄTANIE
- Worktree FC /tmp/claude-0/s/978716030049/scratchpad/fc-I-REPIN-RENDER3-20261231-r1 usunięty (git worktree remove --force; git worktree prune). Pliki tymczasowe w scratchpad usunięte.
- Worktree wt-ren3 nie zmieniony, poza tym raportem (plik nieśledzony w katalogu runu).

BLOKADY: brak.
RUNDY: 1/10.
NASTĘPNY KROK: integracja przez orkiestratora (poza FC); READY_FOR_DEPLOY dopiero po integracji. Bez push/merge/PR w tym temacie.
DEPLOY/PUSH: NIE WYKONANO
