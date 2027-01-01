STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CLEAN-BINARIES-BRAMKA-20270101
GOAL: Poz. 245: tools/clean-test-binaries.test.sh jest poza lokalną bramką tools-testy-wszystkie. Dodać go do bramki (i do CI, jeśli tam go brak) albo zapisać powód, dla którego ma zostać poza.
ZMIANY/COMMIT: 21f28ca734 (gałąź claude-wip/d5-clbn, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-clbn). Allowlista: tools/** i .github/workflows/tools-testy.yml (allowlista runu), zmieniono dwa pliki:
  - tools/bramki-przed-push.map.json: workflow "tools-testy.yml" → "lokalne": ["tools-testy-wszystkie", "clean-test-binaries-testy"] (poprzednio tylko ["tools-testy-wszystkie"]).
  - tools/README.md: wiersz tabeli dla tools-testy.yml, kolumna "Bramki lokalne" uzupełniona o clean-test-binaries-testy (liczba rozbieżności 2 bez zmian).
  .github/workflows/tools-testy.yml NIE zmieniano: krok CI już istnieje (patrz K1). Brak zmian w gra/.

K1 (stan wyjściowy, plik:linia):
  - CI: .github/workflows/tools-testy.yml:170-181, krok "Test clean-test-binaries.sh (as root; a SKIP fails the step)", uruchamia `bash tools/clean-test-binaries.test.sh` przez sudo; SKIP w logu = czerwono (linia 180-183).
  - Lokalnie: tools/bramki-przed-push.map.json:88-94, bramka "clean-test-binaries-testy" (istniała, ale NIE była w "lokalne" workflowu tools-testy.yml, mapa linia 896-897; tools-testy-wszystkie w linii 11 nie obejmuje pliku .sh, glob to *.test.mjs).
  - Pomiar PRZED (uid 0, te same zmienne CARGO_*): `bash tools/clean-test-binaries.test.sh` → "== wynik: 85 ok, 0 FAIL, 0 SKIP", exit 0; real 14.733 s, user 8.308 s, sys 2.421 s. Log: /tmp/claude-0/s/978716030049/scratchpad/clbn-logs/przed-test.log

K2 (po zmianie, kontrola negatywna):
  - Bramka lokalna wpięta w workflow tools-testy.yml w mapie (commit 21f28ca734); bramka uruchamia ten sam plik co CI.
  - Kontrola negatywna: kopia skryptu z dopisanym na początku `echo MUTANT; exit 1` (CLEAN_SCRIPT=/tmp/.../clbn-mut/clean-test-binaries.sh), `bash tools/clean-test-binaries.test.sh` → "== wynik: 46 ok, 39 FAIL, 0 SKIP", exit 1. Czerwieni się, gdy test nie przechodzi. Log: /tmp/claude-0/s/978716030049/scratchpad/clbn-logs/negatywna.log
  - Ograniczenie (udokumentowane już w mapie, tylkoCI): uruchomiona jako zwykły użytkownik lokalna bramka daje SKIP testów root i nadal zwraca exit 0; pełna kontrola root robi tylko CI. Nie zmieniano tego zachowania (poza zakresem celu).

K3:
  - tools/*.test.mjs (pętla jak w bramce tools-testy-wszystkie, 27 plików): loop fails=0. Czas pod obciążeniem hosta (inne tematy na 4 rdzeniach): real 2m54.8 s, user 1m03.0 s, sys 24.9 s. Log: /tmp/claude-0/s/978716030049/scratchpad/clbn-logs/po-loop.log
  - tools/bramki-przed-push.test.mjs: 89 tests, 89 pass, 0 fail.
  - tools/test-sh-uruchomione.test.mjs: 7 tests, 7 pass, 0 fail.
  - tools/i18n/*.test.mjs: 136 pass, 0 fail.
  - Pomiar PO clean-test-binaries: 85 ok, 0 FAIL, 0 SKIP; real 14.606 s, user 8.269 s, sys 2.660 s (PRZED: 14.733 s / 8.308 s / 2.421 s; różnica w szumie, zmiana nie dotyka skryptu).
  - git diff --check d39dbc684a..HEAD: czysty (exit 0).
  - Bramka języka: node tools/i18n/check-new-code-en.mjs --base d39dbc684a → "new-code-en: 0 hit(s); 0 warning(s); 0 in-scope added line(s)" (zmiany to JSON i Markdown, bez nowego kodu).
  - JSON mapy parsuje się poprawnie.
  - Cargo: prywatny CARGO_TARGET_DIR=.../wt-clbn/.target usunięty po bramkach (rm -rf). Testy clean-test-binaries nie budują nic poza cargo w tym katalogu.

BLOKADY: brak. Uwaga: lokalna bramka clean-test-binaries-testy jest wykonywana jako zwykły użytkownik, więc testy root są SKIP i nie są pełną kontrolą (jak w mapie, tylkoCI). Kontrola root pozostaje w CI.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator (haiku/medium) weryfikuje K1-K3 na commicie 21f28ca734 i wynikach powyżej; potem Final Control. Bez integracji i bez pushu.
DEPLOY/PUSH: NIE WYKONANO
