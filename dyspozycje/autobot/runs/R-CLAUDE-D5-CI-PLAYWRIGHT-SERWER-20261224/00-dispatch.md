# 00-dispatch — R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224

TEMAT: R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224 (niezmienne przez wszystkie rundy)
RUNDA: 1/5
DATA: 2026-12-24
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela wpisana w sesji D5)
MODEL + EFFORT: Operator, Evaluator, Obrona, Final Control — haiku/high (rejestr, sekcja D5)
BAZA: 39b063ed51748ccc84115e3606d27e9b84abef4a
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-playwright-serwer, gałąź claude-wip/d5-playwright-serwer

## WYZWALACZ
Rejestr D5 poz. 52. Krok „Instalacja Playwright” w .github/workflows/frontend-v2.yml (ok. linii 160) woła `npx playwright install --with-deps chromium`, które samo uruchamia apt-get na domyślnym serwerze Ubuntu, bez limitu czasu i bez zmiany serwera. Gdy ten serwer jest wolny, job ginie na limicie 15 minut. Poz. 5 rozwiązała to dla rust-renderer.yml: .github/scripts/playwright-deps.sh pyta Playwright o brakujące pakiety i instaluje je przez apt-install.sh. BAZA = gałąź poz. 69 (ten sam plik workflow); integracja po niej.

## GOAL
frontend-v2.yml instaluje zależności Chromium tą samą drogą co rust-renderer.yml.

## KRYTERIA KOŃCA (binarne)
- S1: krok używa istniejącego .github/scripts/playwright-deps.sh, a potem `playwright install chromium` bez --with-deps; ta sama przypięta wersja Playwright; skrypt bez kopiowania i bez zmiany zachowania dla rust-renderer.yml. Ścieżka do cli.js właściwa dla pakietu `playwright` (w rust-renderer jest inny katalog), sprawdzona uruchomieniem w tym kontenerze.
- S2: w żadnym workflow nie ma `--with-deps` ani bezpośredniego `apt-get install`. Krótki strażnik w istniejącym teście skryptów (.github/scripts/apt-install.test.sh) albo w istniejącym strażniku workflow czerwieni po ich dodaniu; mutacja.
- S3: `paths` frontend-v2.yml obejmują użyte skrypty (.github/scripts/...); identyczne dla push i pull_request; strażnik z poz. 69 zielony.
- S4: mapa bramek i jej test zgodne ze zmianą.
- S5: przebieg CI po pushu przez dział; agenci wpisują NIE WYKONANO; to nie jest powód DECISION_REQUIRED.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Uruchom krok z workflow lokalnie w całości (w katalogu tymczasowym), nie tylko actionlint. Jeżeli kontener ma już wszystkie pakiety, pokaż ścieżkę „brakuje pakietów” istniejącą atrapą z testu skryptu.

## ALLOWLISTA
.github/workflows/frontend-v2.yml (krok instalacji Playwright i `paths`), .github/scripts/** (tylko jeśli konieczne: obsługa ścieżki cli.js, strażnik, testy), tools/bramki-przed-push.map.json i test (poz. 70 zmienia równolegle tę mapę: najmniejsza możliwa zmiana), raporty w runs/<ID>/. Bez innych workflow, kodu gry i gra/.

## BRAMKI
bash .github/scripts/apt-install.test.sh, shellcheck .github/scripts/*.sh, actionlint, node --test tools/*.test.mjs, node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs, tools/cargo-locked-check.mjs, git diff --check, tools/i18n/check-new-code-en.mjs --mode error --base <BAZA>. Kod i komentarze po angielsku. Trailery z argumentów Workflow. Raporty jako .md w runs/<ID>/ (10-operator-r1.md, 11-evaluator-r1.md, 12-obrona-r1.md, 13-final-control-r1.md).

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia) + poprawka; to samo ID i gałąź. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, parity-v2, deployu, zmian w gra/. Agenci nie pushują i nie uruchamiają rerunów CI. Zanim zgłosisz pytanie lub DECISION_REQUIRED, sprawdź web (pin 07d2fbd72: git show/git grep gra/src, gra/data). Jeśli web rozstrzyga, zrób jak w webie i zapisz w raporcie plik:linia; pytanie „czy jak w webie” jest zakazane, także w uwagach „decyzja człowieka”. DECISION_REQUIRED tylko, gdy web nie rozstrzyga albo sprawa jest spoza gry (limit rund, uprawnienia, środowisko, zmiana progu). Cargo: CARGO_INCREMENTAL=0, prywatny CARGO_TARGET_DIR w worktree, usuwany po bramkach. Równolegle działają inne tematy na 4 rdzeniach: czasy porównuj w tych samych warunkach i podawaj też czas CPU (user). Mutacje cofaj przez kopię pliku, nie git checkout.

## DOPISEK DZIAŁU D5 — po Final Control r1 (24.12)

1. Dołączona aktualna gałąź poz. 69 (04e635fda) z poprawką działu, której żaden agent jeszcze nie oceniał: probe odczytów ustawiany przez `env: NODE_OPTIONS: ${{ env.READ_PROBE }}` w dziewięciu krokach node (GitHub odrzuca NODE_OPTIONS w GITHUB_ENV) oraz przepisany test „real workflow: every node step loads the read probe”. Dopisek w runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/00-dispatch.md. CI tej poprawki: job 159699986377 zielony.
2. Final Control rundy 2 ocenia stan połączony: poprawkę z pkt 1 (czy wszystkie kroki node ją mają, czy krok instalacji Playwright słusznie jej nie ma, czy test wykrywa brak) oraz niezmienione kryteria S1–S4.
3. Uwagi 1–3 z FC r1: przyjęte jako notatki, bez zmian.
