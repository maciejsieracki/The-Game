STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
RUNDA: 5/10 (Operator)
BAZA ZAKRESU R5: 9d01e5aa3ff6558b491cc90e32ff2f1d797c764b

ZMIANY/COMMIT: jedna zmiana w .github/workflows/tools-testy.yml, job `fixtures-generatory`: `runs-on: ubuntu-latest` zamienione na `runs-on: ubuntu-24.04`, z komentarzem po angielsku (runda 5, przyczyna: ubuntu-latest = 26.04, którego Playwright 1.56.1 nie obsługuje; run 52895116274). Zmiana w 7 liniach (6 dodanych, 1 usunięta). Allowlista: .github/workflows/tools-testy.yml i katalog runu. Commit: patrz sekcja końcowa (SHA w raporcie zwrotnym orkiestratora). Brak zmian w gra/, rust-port/, web-pins.tsv, WERSJE.md, skryptach D1 ani w innych workflow.

Przegląd pozostałych kroków joba na ubuntu-24.04 (odczyt kodu, nie przebieg):
- actions/checkout@v5, actions/setup-node@v5 (node 22), actions/cache@v4: wieloplatformowe, bez zależności od wersji OS.
- npm install playwright@1.56.1 w ${runner.temp}/pw-tool: bez zależności od OS.
- sudo timeout ... apt-get update: działa na 24.04 (apt, sudo na obrazie runnera).
- playwright-deps.sh: pyta Playwright (install-deps --dry-run chromium), instaluje brakujące pakiety przez apt-install.sh. Dla ubuntu24.04-x64 Playwright 1.56.1 ma wpis (sprawdzone w paczce playwright-core@1.56.1, lib/server/registry/index.js: "ubuntu24.04-x64" dla chromium, headless-shell i tip-of-tree). Dla 26.04 wpisu brak, stąd czerwień z run 52895116274.
- install chromium, test -d chromium-1194: bez zmian.
- Dowiązania /opt (sudo ln -sfn): bez zmian; ścieżki używane przez generatory nie zależą od wersji OS.
- node tools/fixtures-generatory.mjs: bez zmian.

Inne joby repo z pinem Playwright: w .github/workflows nie ma drugiego joba z 1.56.1 (grep PLAYWRIGHT_VERSION i "1.56"). Są jednak inne joby Playwright na `ubuntu-latest`, które po przejściu latest na 26.04 mają to samo ryzyko, ale NIE są zmieniane (poza zakresem r5: „popraw tylko ten job"):
- .github/workflows/frontend-v2.yml, job frontend-v2 (linia 87, runs-on: ubuntu-latest): playwright@1.63.0 i playwright-deps.sh (linia 214). Ryzyko: install-deps dla 26.04 przy 1.63.0 nie zostało sprawdzone (w tej rundzie brak danych o wspieranych wersjach dla 1.63.0).
- .github/workflows/rust-renderer.yml, job web-compare (linia 195, ubuntu-latest): playwright-deps.sh przy playwright-core z pinu (linia 253). Ryzyko jak wyżej.
Zalecenie dla działu: sprawdzić w osobnym temacie, czy 1.63.0 i pin playwright-core obsługują ubuntu26.04-x64; jeśli nie, te joby też przypiąć do ubuntu-24.04 (poza tym tematem).

TESTY:
- actionlint .github/workflows/tools-testy.yml: rc=0.
- git diff --check: czysto (rc=0).
- node --test tools/*.test.mjs tools/**/*.test.mjs (node v22.24.0, lokalnie): tests 788, pass 788, fail 0, cancelled 0, skipped 0, todo 0. Uwaga: to przebieg lokalny, nie dowód zachowania joba na runnerze.
- Test strażnika dla samego runs-on nie dodano: zmiana to jedna wartość z komentarzem; actionlint sprawdza składnię, a poprawność OS potwierdza dopiero pierwszy przebieg CI joba fixtures-generatory (K2: CI jest dowodem). Nie uznano za zasadne dokładanie testu, który tylko powtarzałby literał z pliku.
- Nie uruchamiano Chromium ani playwright install lokalnie (zakaz K3). Nie uruchamiano natywnej aplikacji Tauri. Cargo nie było używane (brak zmian w Rust), więc CARGO_TARGET_DIR nie dotyczy.

BLOKADY: brak. Zielony przebieg joba fixtures-generatory na ubuntu-24.04 (w tym bajt-w-bajt 5 receptur z Chromium 141 i czas kroku) jest niemierzalny lokalnie i zostaje do pierwszego przebiegu CI, zgodnie z dopiskiem r3 (c).

RUNDY: 5/10. Ponowne wejście: po pushu tematu przez dział, z czerwonym/zielonym wynikiem joba fixtures-generatory.
NASTĘPNY KROK: Evaluator (weryfikacja zmiany w .github/workflows/tools-testy.yml i raportu), następnie Final Control; integracja dopiero po decyzji właściciela. Dział: po wypchnięciu sprawdzić przebieg joba fixtures-generatory na 24.04 i zanotować czas kroku.
DEPLOY/PUSH: NIE WYKONANO
