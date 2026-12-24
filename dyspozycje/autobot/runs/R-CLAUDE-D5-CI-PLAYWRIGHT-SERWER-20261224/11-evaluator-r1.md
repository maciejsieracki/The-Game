> Zapis działu D5: agent nie zapisał pliku; dosłowna treść pola report z dziennika Workflow.

# 11-evaluator-r1 — R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224
GOAL: frontend-v2.yml instaluje zależności Chromium tą samą drogą co rust-renderer.yml (playwright-deps.sh + apt-install.sh), bez `--with-deps`; wersja Playwright 1.63.0 bez zmian.
ZMIANY/COMMIT: oceniany commit 329998045448d571c53d920d6ebdcc746ace98c9 (gałąź claude-wip/d5-playwright-serwer), baza 39b063ed51748ccc84115e3606d27e9b84abef4a.
- Diff względem bazy: 5 plików. Kod i testy: .github/workflows/frontend-v2.yml, .github/scripts/apt-install.test.sh, tools/bramki-przed-push.map.json. Raporty: runs/R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224/00-dispatch.md, 10-operator-r1.md.
- Allowlista: zgodna. Nietknięte: .github/scripts/playwright-deps.sh, .github/scripts/apt-install.sh, rust-renderer.yml, inne workflow, gra/, WERSJE.md.
- Commity: 8525841b9 (kod), 329998045 (raport operatora). Trailery zgodne z atrybucją sesji (dispatch podawał literalny `Claude <noreply@anthropic.com>`; to decyzja FC, nie defekt).

TESTY (własny świeży worktree @329998045, usunięty po ocenie):
- `bash .github/scripts/apt-install.test.sh`: "apt-install: all tests pass", exit 0.
- `shellcheck .github/scripts/*.sh`: exit 0.
- `actionlint .github/workflows/frontend-v2.yml`: exit 0.
- `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: 11/11 pass.
- `node --test tools/*.test.mjs`: 137/137 pass.
- `node tools/cargo-locked-check.mjs`: naruszeń=0.
- `git diff --check 39b063ed5 HEAD`: exit 0.
- `tools/i18n/check-new-code-en.mjs --mode error --base 39b063ed5`: 0 hit(s).
- Mutacja strażnika (na kopii, przywrócona): `install --with-deps chromium` w linii run → FAIL, frontend-v2.yml:179, exit 1.
- Mutacja mapy (usunięte oba skrypty z reguły frontend-v2): `node --test tools/*.test.mjs` → 1 fail.
- Ścieżka cli.js: node_modules/playwright/cli.js w playwright@1.63.0 działa ("Version 1.63.0").
- Realny playwright-deps.sh z tą ścieżką, dry-run: "All system dependencies are installed.", exit 0. Nie instalowano pakietów apt.
- Pełny krok lokalnie: NIE DA SIĘ. `playwright install chromium` → "Download failure"; agent-proxy: cdn.playwright.dev:443 HTTP 403. Blokada środowiska, nie defekt kodu.

ZGODNOŚĆ Z KRYTERIAMI KOŃCA:
- S1: spełnione w zakresie sprawdzalnym lokalnie. Zastrzeżenie: ustalenie 1.
- S2: spełnione (grep `--with-deps` i `apt-get[^#]*install` po wszystkich workflow: 0 trafień poza komentarzami).
- S3: spełnione (bloki paths pull_request i push identyczne).
- S4: spełnione (bramka apt-install-test zdefiniowana i użyta; mutacja mapy czerwona).
- S5: NIE WYKONANO (przebieg CI po pushu wykonuje dział).

USTALENIA:
1. frontend-v2.yml:178-181 (krok "Instalacja Playwright"). Ryzyko regresji, PLAUSIBLE, nie potwierdzone na runnerze ubuntu-latest.
   Fakt ze źródła: w Playwright 1.63.0 (node_modules/playwright-core/lib/coreBundle.js, installDependenciesLinux, linie 32070-32093) gałąź dryRun na Linuksie wykonuje tylko `apt-get install -s --no-install-recommends <pakiety>` (reportMissingDependenciesLinux, linia 32108), bez `apt-get update`. Stary `install --with-deps` robił `apt-get update` przed instalacją (linia 32090). W frontend-v2 przed nowym krokiem nie ma odświeżenia list; w rust-renderer.yml odświeża je apt-install.sh (linia 176).
   Scenariusz awarii: listy na runnerze puste lub nieaktualne → `apt-get install -s` zwraca "Unable to locate package" → install-deps rzuca wyjątek → stdout pusty → playwright-deps.sh kończy się "cannot read the package list" i job pada. Stary krok przeszedłby.
   Nie rozstrzygnięte w sandboxie (pakiety chromium są tu już zainstalowane).
   Oczekiwana poprawka (decyzja Obrony): odświeżyć listy w tym samym kroku przed playwright-deps.sh, np. `sudo timeout --kill-after=10 120 apt-get -o Acquire::Retries=3 update` (bez słowa install, strażnik S2 nie zareaguje), albo udokumentować dowodem z logu CI, że listy są obecne. Nie zmieniać playwright-deps.sh (zakaz zmiany zachowania rust-renderer.yml).
2. Brak innych defektów w zakresie tematu.

BLOKADY:
- Pełne pobranie Chromium i przebieg kroku end-to-end lokalnie: niemożliwe (cdn.playwright.dev 403 z proxy).
- S5 (CI po pushu): NIE WYKONANO, poza zakresem agentów.

RUNDY: 1/5
NASTĘPNY KROK: Obrona (12-obrona-r1.md), rozstrzygnięcie ustalenia 1; potem Final Control (13-final-control-r1.md).
DEPLOY/PUSH: NIE WYKONANO

Porządki: worktree eval-AYWRIGHT-SERWER-20261224-r1 usunięty; pliki pomocnicze ocen usunięte. Gałęzi claude-wip/d5-playwright-serwer ani worktrees operatora nie zmieniono.
