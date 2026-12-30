# 11-evaluator-r1 — R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224
GOAL: frontend-v2.yml instaluje zależności Chromium tą samą drogą co rust-renderer.yml (playwright-deps.sh + apt-install.sh), bez `--with-deps`; wersja Playwright 1.63.0 bez zmian.
ZMIANY/COMMIT: oceniany commit 329998045448d571c53d920d6ebdcc746ace98c9 (gałąź claude-wip/d5-playwright-serwer), baza 39b063ed51748ccc84115e3606d27e9b84abef4a.
- Diff względem bazy: 5 plików. Kod i testy: .github/workflows/frontend-v2.yml, .github/scripts/apt-install.test.sh, tools/bramki-przed-push.map.json. Raporty: runs/R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224/00-dispatch.md, 10-operator-r1.md.
- Allowlista: zgodna. Nietknięte: .github/scripts/playwright-deps.sh, .github/scripts/apt-install.sh, rust-renderer.yml, inne workflow, gra/, WERSJE.md. Brak zmian poza allowlistą.
- Commity: 8525841b9 (kod), 329998045 (raport operatora). Trailery Co-Authored-By/Claude-Session zgodne z atrybucją sesji (dispatch podawał literalny `Claude <noreply@anthropic.com>`; to decyzja FC, nie defekt).

TESTY (własny świeży worktree @329998045, usunięty po ocenie):
- `bash .github/scripts/apt-install.test.sh`: "apt-install: all tests pass", exit 0.
- `shellcheck .github/scripts/*.sh`: exit 0.
- `actionlint .github/workflows/frontend-v2.yml`: exit 0.
- `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: 11/11 pass.
- `node --test tools/*.test.mjs`: 137/137 pass.
- `node tools/cargo-locked-check.mjs`: workflow=12, komend-cargo=49, Cargo.lock=8, naruszeń=0.
- `git diff --check 39b063ed5 HEAD`: exit 0.
- `tools/i18n/check-new-code-en.mjs --mode error --base 39b063ed5`: 0 hit(s), 0 warning(s), mode=error.
- Mutacja strażnika (na kopii pliku, przywrócona, `git diff` czysty): `install --with-deps chromium` w linii run kroku → FAIL "direct package install", frontend-v2.yml:179, exit 1. Strażnik łapie.
- Mutacja mapy (usunięte oba skrypty z reguły frontend-v2, przywrócona kopią): `node --test tools/*.test.mjs` → 1 fail. Reguła paths-guard łapie brak skryptów.
- Ścieżka cli.js: `node_modules/playwright/cli.js` w pakiecie playwright@1.63.0 (scratch) istnieje i działa ("Version 1.63.0").
- Realny `playwright-deps.sh` z tą ścieżką, dry-run na stanie kontenera z zainstalowanymi pakietami: "All system dependencies are installed.", exit 0. Nie instalowano żadnych pakietów apt.
- Pełny krok lokalnie: NIE DA SIĘ zamknąć w tym sandboxie. `playwright install chromium` kończy się "Download failure" dla Chrome for Testing 153; agent-proxy zgłasza `cdn.playwright.dev:443` HTTP 403 (zgodnie z ustaleniem operatora). Krok nie został przeprowadzony end-to-end. To blokada środowiska, nie defekt kodu.

ZGODNOŚĆ Z KRYTERIAMI KOŃCA:
- S1: spełnione w zakresie sprawdzalnym lokalnie (krok używa playwright-deps.sh, potem `install chromium` bez --with-deps; ta sama wersja 1.63.0; skrypty bez zmian; ścieżka cli.js właściwa). Zastrzeżenie: ustalenie 1.
- S2: spełnione. Grep `--with-deps` i `apt-get[^#]*install` po wszystkich .github/workflows/*.yml w commicie daje 0 trafień poza komentarzami (exit 1). Strażnik czerwieni mutację.
- S3: spełnione. Bloki `paths` pull_request i push są identyczne (sprawdzone diffem, po 19 linii każdy); dopisane .github/scripts/apt-install.sh i .github/scripts/playwright-deps.sh, jak w rust-renderer.yml.
- S4: spełnione. Bramka `apt-install-test` zdefiniowana (mapa, linia 46) i użyta w lokalnych bramkach frontend-v2.yml; testy mapy zielone; mutacja czerwona.
- S5: NIE WYKONANO (przebieg CI po pushu wykonuje dział; agenci nie). Nie jest powodem DECISION_REQUIRED.

Zgodność z reguła przeciw samooszukiwaniu: pełny krok nie da się uruchomić lokalnie (ograniczenie sieci, patrz TESTY). Zamiast tego zmierzono wszystkie dostępne fragmenty kroku na realnym Playwright 1.63.0 i realnym skrypcie.

USTALENIA:
1. frontend-v2.yml:178-181 (krok "Instalacja Playwright", linia `bash "$GITHUB_WORKSPACE/.github/scripts/playwright-deps.sh" ...`). Ryzyko regresji względem starego kroku, PLAUSIBLE, nie potwierdzone na runnerze ubuntu-latest.
   Fakt ze źródła: w Playwright 1.63.0 (node_modules/playwright-core/lib/coreBundle.js, `installDependenciesLinux`, linie 32070-32093) gałąź `dryRun` na Linuksie wykonuje tylko `apt-get install -s --no-install-recommends <pakiety>` (`reportMissingDependenciesLinux`, linia 32108), bez `apt-get update`. Stary `install --with-deps` wykonywał `apt-get update` przed instalacją (linia 32090). W frontend-v2 nie ma przed nowym krokiem żadnego odświeżenia list pakietów; w rust-renderer.yml odświeża je apt-install.sh (linia 176) przed playwright-deps.
   Scenariusz awarii: listy pakietów na runnerze są puste lub nieaktualne → `apt-get install -s` zwraca "Unable to locate package" → `install-deps --dry-run` rzuca wyjątek → stdout jest pusty → playwright-deps.sh kończy się "cannot read the package list" (exit 1) i job pada. Stary krok w tym samym runnerze przeszedłby, bo robił update.
   Nie da się tego rozstrzygnąć w tym sandboxie: pakiety chromium są tu już zainstalowane, więc symulacja `apt-get -s` z pustymi listami nie daje błędu. Operator sam to zgłosił jako uwagę 1 i nie rozstrzygnął.
   Oczekiwana poprawka (decyzja Obrony): przed wywołaniem playwright-deps.sh w tym samym kroku odświeżyć listy, np. `sudo timeout --kill-after=10 120 apt-get -o Acquire::Retries=3 update` (bez słowa `install`, więc strażnik S2 nie zareaguje), albo udokumentować dowodem z logu CI, że listy są obecne na ubuntu-latest. Nie zmieniać playwright-deps.sh (zakaz zmiany zachowania rust-renderer.yml).
2. Brak innych defektów w zakresie tematu. Zmiana paths, mapy, strażnika i kroku jest zgodna z dispatchem i z wzorcem rust-renderer.yml.

BLOKADY:
- Pełne pobranie Chromium i przebieg kroku end-to-end lokalnie: niemożliwe, cdn.playwright.dev zablokowany przez proxy (403).
- S5 (CI po pushu): NIE WYKONANO, poza zakresem agentów.

RUNDY: 1/5
NASTĘPNY KROK: Obrona (12-obrona-r1.md), rozstrzygnięcie ustalenia 1 (odświeżenie list przed dry-run albo udokumentowany dowód obecności list); potem Final Control (13-final-control-r1.md).
DEPLOY/PUSH: NIE WYKONANO

Porządki: worktree eval-AYWRIGHT-SERWER-20261224-r1 usunięty; pliki pomocnicze w scratchpad (kopie mutowanych plików, scratch Playwright) usunięte. Nie zmieniono gałęzi claude-wip/d5-playwright-serwer ani żadnego worktree operatora.
