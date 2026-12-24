# 10-operator-r1 — R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224
GOAL: frontend-v2.yml instaluje zależności Chromium tą samą drogą co rust-renderer.yml (playwright-deps.sh + apt-install.sh), bez `--with-deps`; wersja Playwright 1.63.0 bez zmian.
ZMIANY/COMMIT:
- Commit operatora: 8525841b96ee0e59fc68888712324ba2098251fe (gałąź claude-wip/d5-playwright-serwer, baza 39b063ed51748ccc84115e3606d27e9b84abef4a). Raport jest w osobnym commicie następującym po nim.
- Allowlista (3 pliki, `git add` po nazwie):
  - .github/workflows/frontend-v2.yml: krok "Instalacja Playwright" (linie ~171-180): `bash "$GITHUB_WORKSPACE/.github/scripts/playwright-deps.sh" "$PWD/node_modules/playwright/cli.js"`, potem `node "$PWD/node_modules/playwright/cli.js" install chromium` (bez --with-deps); paths push i pull_request (identyczne): + `.github/scripts/apt-install.sh`, `.github/scripts/playwright-deps.sh`; komentarze po angielsku.
  - .github/scripts/apt-install.test.sh: strażnik wszystkich workflow (`--with-deps` albo `apt-get ... install` w linii poleceń, linie-komentarze pomijane).
  - tools/bramki-przed-push.map.json: reguła frontend-v2 (paths guard) + dwa skrypty; workflowy["frontend-v2.yml"].lokalne + "apt-install-test".
- Nie zmieniono: playwright-deps.sh, apt-install.sh (zachowanie rust-renderer.yml bez zmian), gra/, inne workflow, WERSJE.md.

TESTY:
Bramki PRZED (baza 39b063ed5) / PO (8525841b9). Czas: wall / user CPU (sekundy); 4 rdzenie współdzielone z innymi tematami, czasy orientacyjne.
| bramka | PRZED | PO | wynik |
|---|---|---|---|
| `bash .github/scripts/apt-install.test.sh` | 4.52 / 0.22 | 4.26 / 0.26 | PRZED zielony; PO "all tests pass" (z nowym strażnikiem) |
| `shellcheck .github/scripts/*.sh` | 0.11 / 0.07 | 0.10 / 0.09 | zielony |
| `actionlint` | 0.36 / 0.36 | 0.12 / 0.29 | zielony (także run-bloki kroku) |
| `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs` (poz. 69) | 0.24 / 0.07 | 0.08 / 0.08 | 11/11 pass |
| `node --test tools/*.test.mjs` (w tym bramki 49/49) | 2.01 / 0.96 | 0.80 / 0.90 | 137/137 pass |
| `node tools/cargo-locked-check.mjs` | 1.64 / 0.71 | 0.81 / 0.52 | naruszeń=0 |
| `node tools/i18n/check-new-code-en.mjs --mode error --base 39b063ed5` | 0.09 / 0.05 | 0.06 / 0.05 | 0 hit(s) |
| `git diff --check 39b063ed5` | zielony | zielony | — |

Mutacje strażnika S2 (plik przywracany kopią, `cmp` identyczny z oryginałem):
- PRZED (oryginalny workflow z `npx playwright install --with-deps chromium`): FAIL, `frontend-v2.yml:169` — strażnik łapie obecny błąd.
- M1 `install --with-deps chromium` w linii run: FAIL, `:179`, exit 1.
- M2 `sudo apt-get install -y libnss3` w linii run: FAIL, `:178`, exit 1.
- M3 `--with-deps` tylko w komentarzu: PASS (komentarze pomijane).
Mutacje mapy:
- M4 usunięte skrypty z reguły frontend-v2: FAIL, "paths guard gate is selected for ... every path" (1 fail z 49).
- M5 usunięte `apt-install-test` z lokalnych bramek frontend-v2.yml: testy nadal zielone (49/49). Test K2 jest spełniony przez regułę frontend-v2, więc dodanie bramki jest zmianą spójnościową (strażnik obejmuje wszystkie workflow), a nie wymuszeniem testu.

Test kroku (reguła przeciw samooszukiwaniu), wykonany w katalogu tymczasowym z Playwright 1.63.0 zainstalowanym przez `npm install playwright@1.63.0`:
- Ścieżka cli.js: `node_modules/playwright/cli.js` istnieje i działa (`--version` 1.63.0), dry-run `install-deps --dry-run chromium` wypisuje "All system dependencies are installed." (exit 0). Realny skrypt `playwright-deps.sh` z tą ścieżką: exit 0, bez instalacji.
- Ścieżka „brakuje pakietów" przez REALNY Playwright CLI 1.63.0 i realny skrypt, z zaślepionym `sudo`/`apt-get` (shim w katalogu tymczasowym, log wywołań): dry-run wypisał `Missing system dependencies (2):` + `libnss3`, `libzz-fake1`; skrypt wywołał `apt-get -o Acquire::... update`, potem `install -y --download-only --no-install-recommends libnss3 libzz-fake1`, potem `install -y --no-install-recommends libnss3 libzz-fake1`. exit 0. Wynik zgodny z atrapą w teście skryptu.
- PRZED (co robi stary krok): `install-deps chromium` (ta sama ścieżka co `install --with-deps`) z zaślepionym apt-get wysłał `apt-get update` i `apt-get install -y --no-install-recommends <pełna lista>` bezpośrednio na domyślnym mirrorze: bez limitu czasu i bez fallbacku. Ten przebieg to 0.32 s wall w zaślepce; w CI to apt-get z mirrora.
- Krok w całości (komendy z bloku run, katalog tymczasowy, prawdziwy apt-get): `playwright-deps.sh` exit 0 ("All system dependencies are installed."), potem `install chromium` pada na pobieraniu: 403 od proxy sandboxa dla `cdn.playwright.dev` ("request blocked: no rule or allowlist entry"). To blokada sieci sandboxa, nie błąd kroku. Dry-run `install chromium --dry-run` pokazuje te same przeglądarki co `install --with-deps --dry-run` (Chrome for Testing 153, FFmpeg, Chrome Headless Shell).
- Czas dry-runu (orientacyjnie, ten sam kontener): `install --with-deps --dry-run chromium` 2.24 s wall / 1.90 s user; `playwright-deps.sh` przy zainstalowanych pakietach 2.17 s / 1.84 s user.

BLOKADY:
- S5 (przebieg CI po pushu): NIE WYKONANO. Push, PR i rerun CI wykonuje dział; agenci tego nie robią.
- Pełnego pobrania przeglądarki nie da się zamknąć w tym sandboxie: `cdn.playwright.dev` zablokowany przez proxy (403). Krok został zweryfikowany do miejsca pobrania; reszta weryfikowana w CI.

RUNDY: 1/5
NASTĘPNY KROK: Evaluator (11-evaluator-r1.md), potem Obrona/Final Control, zgodnie z obiegiem.
DEPLOY/PUSH: NIE WYKONANO

UWAGI DLA EVALUATORA:
1. Dry-run `install-deps` czyta listy pakietów apt, a w frontend-v2 nie ma `apt-get update` przed krokiem (w rust-renderer.yml listy odświeża wcześniej apt-install.sh). Jeśli listy na runnerze są puste, `apt-get install -s` kończy się kodem 100 (sprawdzone na nieistniejącej nazwie pakietu: "E: Unable to locate package"), Playwright zgłasza błąd, a skrypt kończy się na "cannot read the package list". Krok pada głośno, nie po cichu. Zakładam, że listy są obecne w obrazie ubuntu-latest, tego nie da się sprawdzić tutaj. Dodanie odświeżenia list przed krokiem wymagałoby zmiany poza zakresem S1; nie wprowadzałem go.
2. Trailery commita: w commicie są `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` i `Claude-Session: https://claude.ai/code/session_01Eq7NKJ4o2uizMeoTTyVRJS` zgodnie z atrybucją sesji, a nie literalnie `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Do decyzji Final Control.
