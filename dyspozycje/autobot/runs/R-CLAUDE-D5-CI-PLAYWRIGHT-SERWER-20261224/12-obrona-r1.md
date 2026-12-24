# 12-obrona-r1 — R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224
GOAL: frontend-v2.yml instaluje zależności Chromium tą samą drogą co rust-renderer.yml (playwright-deps.sh + apt-install.sh), bez `--with-deps`; wersja Playwright 1.63.0 bez zmian.
ZMIANY/COMMIT:
- Poprawka obrony: 7c3eecff04bfc34c1d2825b4541be3fc2c5e20d1 (gałąź claude-wip/d5-playwright-serwer, na 329998045448d571c53d920d6ebdcc746ace98c9). Zmieniony plik: `.github/workflows/frontend-v2.yml` (+4 linie, 3 komentarze po angielsku i 1 polecenie `sudo timeout ... apt-get ... update`, linie 178-181). Bez innych plików.
- Commit raportu: osobny, po poprawce (SHA w polu `commit` wyniku obrony).
- Nie zmieniono: playwright-deps.sh, apt-install.sh, apt-install.test.sh, tools/bramki-przed-push.map.json, gra/, inne workflowy, WERSJE.md.

## Odpowiedzi na zarzuty Evaluatora

1. PRZYJMUJĘ — zarzut trafny; naprawione w 7c3eecff.
   - Dowód przyczyny (Playwright 1.63.0, `npm install playwright@1.63.0` w katalogu tymczasowym): `reportMissingDependenciesLinux` w `playwright-core/lib/coreBundle.js` (linia 32107) wywołuje wyłącznie `apt-get install -s --no-install-recommends ...`, bez `update`. Ścieżka instalacji (`installDependenciesLinux`) dopisuje `apt-get update`, a dry-run go nie robi.
   - Reprodukcja regresji: z pustymi listami i pustym stanem dpkg (`APT_CONFIG` wskazujące puste katalogi) `node cli.js install-deps --dry-run chromium` kończy się kodem 1 bez linii „Missing system dependencies”, z `E: Unable to locate package ...`. `playwright-deps.sh` w tych warunkach kończy się: `::error::playwright-deps: cannot read the package list from 'install-deps --dry-run'`, exit 1. Stare `install --with-deps` wykonywało update i przechodziło. Przy nieaktualnych, ale obecnych listach dry-run poprawnie wypisuje brakujące pakiety (exit 1 obsłużony przez skrypt), więc regresja dotyczy wyłącznie pustych list.
   - Poprawka: `.github/workflows/frontend-v2.yml:181`, przed `playwright-deps.sh` (linia 182):
     `sudo timeout --kill-after=10 120 apt-get -o Acquire::Retries=3 -o Acquire::http::Timeout=30 -o Acquire::https::Timeout=30 update || echo "::warning::apt-get update did not finish in 120 s, the package lists may be stale"`
   - Dlaczego tak: limit czasu 120 s + 10 s zachowuje cel tematu (brak nieograniczonego apt na domyślnym mirrorze). Błąd odświeżenia nie przerywa kroku: przy nieaktualnych listach dry-run i tak działa, a `apt-install.sh` odświeża listy ponownie z fallbackiem mirrora; przy pustych listach `playwright-deps.sh` pada głośno z komunikatem.
   - Dowód mechanizmu: to samo polecenie `update` (te same opcje) z listami w pustym katalogu tymczasowym zakończyło się kodem 0 (2.3 s wall); następnie dry-run wypisał `Missing system dependencies (148):` i listę pakietów, czyli listy są czytelne dla skryptu.
   - Dowód składni: `actionlint` exit 0; `apt-install.test.sh` „all tests pass”; `shellcheck .github/scripts/*.sh` exit 0.
   - Mutacja S2 po poprawce: dopisanie `sudo apt-get install -y libnss3` w linii `run` (przed `install chromium`) → guard FAIL „direct package install” z numerem linii; plik przywrócony kopią, `cmp` identyczny, guard ponownie zielony. Nowa linia `update` nie trafia w regułę `apt-get[^#]*install`, bo nie zawiera słowa `install` (komunikat ostrzeżenia też go nie zawiera).
   - Ograniczenie: pełnego przebiegu w CI nie da się tu wykonać (patrz pozycja 3). Poprawka zweryfikowana komponentami, nie w runnerze ubuntu-latest.

2. PRZYJMUJĘ — zarzut nie wskazuje defektu, tylko potwierdza brak innych (ponowne bramki po poprawce, commit 7c3eecff):
   - `git diff --check 329998045448d571c53d920d6ebdcc746ace98c9 HEAD`: exit 0.
   - `bash .github/scripts/apt-install.test.sh`: „apt-install: all tests pass”, exit 0 (w tym strażnik S2 po wszystkich workflowach).
   - `shellcheck .github/scripts/*.sh`: exit 0. `actionlint .github/workflows/*.yml`: exit 0.
   - `node --test tools/*.test.mjs`: pass 137, fail 0 (w tym bramki mapy).
   - `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: pass 11, fail 0.
   - `node tools/cargo-locked-check.mjs`: exit 0.
   - `node tools/i18n/check-new-code-en.mjs --mode error --base 329998045448d571c53d920d6ebdcc746ace98c9`: 0 hit(s), 4 in-scope added line(s) in 1 file(s) checked (po commicie).
   - S3: bloki `paths` nie zmieniane w tej poprawce; push i pull_request nadal identyczne (zmiana dotyczy tylko kroku `run`).

3. DO DECYZJI CZŁOWIEKA — sam fakt blokady nie jest defektem (zgodnie z zarzutem), ale decyzja o sposobie domknięcia S5 i pełnego pobrania Chromium leży po stronie działu.
   - Potwierdzenie blokady środowiska: `curl -I https://cdn.playwright.dev/` → HTTP 403 z agent proxy („no rule or network setting allows this host”). Pełnego pobrania Chromium nie wykonano; krok zweryfikowany do miejsca pobrania (dry-run i `install chromium --dry-run` w 10-operator-r1).
   - S5 (przebieg CI po pushu): NIE WYKONANO. Agenci nie pushują i nie uruchamiają reruns CI (dispatch, granice §9). Decyzja, kiedy dział to uruchamia, należy do człowieka.

## Zdarzenia uboczne (do wiadomości Final Control)

- Przez pomyłkę w mojej weryfikacji uruchomiłem `playwright-deps.sh` z konfiguracją APT, w której stan dpkg był pusty, a wariant „real lists” nie wyłączył tej konfiguracji. Skrypt wykonał `apt-install.sh` na hoście sandboxa: `sudo apt-get update` (zmiana wspólnego `/var/lib/apt/lists`) i instalację pakietów (m.in. `libexpat1-dev`, `xvfb`, zależności Chromium). Nie są to pliki repo ani gra/; host to kontener sandboxa, ale inne tematy na tym hoście mogą widzieć zmienione pakiety. Nie cofałem tego.
- Wszystkie późniejsze testy listy: `Dir::State::Lists` przekierowany do katalogu tymczasowego, bez zapisu do `/var/lib/apt/lists`.
- Katalog tymczasowy Playwright 1.63.0 (`scratchpad/pw163-obrona`) usunięty po testach. Cargo nie uruchamiano, katalog `.target` nie powstał.
- Trailery commitów: zastosowano atrybucję z instrukcji systemowej (`Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` oraz `Claude-Session: ...`), a nie literalnie `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Do decyzji Final Control, czy to akceptowalne.

## TESTY

Po poprawce (commit 7c3eecff), wyniki dokładne:
- `bash .github/scripts/apt-install.test.sh`: all tests pass, exit 0
- `shellcheck .github/scripts/*.sh`: exit 0
- `actionlint .github/workflows/*.yml`: exit 0
- `node --test tools/*.test.mjs`: pass 137 / fail 0
- `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: pass 11 / fail 0
- `node tools/cargo-locked-check.mjs`: exit 0
- `git diff --check 329998045448d571c53d920d6ebdcc746ace98c9 HEAD`: exit 0
- `tools/i18n/check-new-code-en.mjs --mode error --base 329998045448d571c53d920d6ebdcc746ace98c9`: 0 hit(s)
- Mutacja S2 (`sudo apt-get install -y libnss3` w kroku): FAIL z numerem linii, plik przywrócony i zweryfikowany `cmp`.
- Reprodukcja regresji (puste listy): playwright-deps.sh exit 1, „cannot read the package list”. Po odświeżeniu listami: dry-run czyta listę (148 pakietów).
- Pełny krok w CI: NIE WYKONANO (blokada 403 cdn.playwright.dev; S5 poza zakresem agentów).

## BLOKADY

- S5 (CI po pushu): NIE WYKONANO; decyzja dla działu.
- Pobranie Chromium: zablokowane przez proxy (403 dla cdn.playwright.dev).
- Brak dostępu do runnera ubuntu-latest: nie da się potwierdzić, czy listy apt są puste na obrazie. Poprawka chroni przed tym przypadkiem, ale nie dowodzi, że przypadek występuje.

RUNDY: 1/5
NASTĘPNY KROK: Final Control (13-final-control-r1.md) na commicie 7c3eecff + commit raportu; potem integracja po poz. 69, jeśli Final Control przyjmie.
DEPLOY/PUSH: NIE WYKONANO
