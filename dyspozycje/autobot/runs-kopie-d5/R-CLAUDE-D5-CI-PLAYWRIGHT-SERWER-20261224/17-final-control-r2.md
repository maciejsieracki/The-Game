# 17 Final Control r2 — R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224
GOAL: frontend-v2.yml instaluje zależności Chromium tą samą drogą co rust-renderer.yml (playwright-deps.sh + apt-install.sh), bez `--with-deps`.
ZMIANY/COMMIT: stan fd892f9fc35664e0e882a821ada9fc9caafcade2 (lokalnie gałąź claude-wip/d5-playwright-serwer; na origin: rust-port-wip/claude-d5-playwright-serwer-fc). Baza przyjęta przez FC: 04e635fda (gałąź poz. 69). Zakres 04e635fda..HEAD = 8 plików, wszystkie w allowlisce: .github/workflows/frontend-v2.yml, .github/scripts/apt-install.test.sh, tools/bramki-przed-push.map.json, 5 plików w dyspozycje/autobot/runs/R-CLAUDE-D5-CI-PLAYWRIGHT-SERWER-20261224/. gra/: 0 zmian. Poza tematem: diff względem 39b063ed5 (21 plików) zawiera 14 plików wniesionych przez 04e635fda (gpu3d, runy D2, ZADANIA-DZIALOW). Dispatch podaje BAZA 39b063ed5, a w tym samym dokumencie „BAZA = gałąź poz. 69”; do rozstrzygnięcia przy integracji.
TESTY: patrz tabela K1 niżej. Lokalnie zielone: apt-install.test.sh (exit 0), shellcheck .github/scripts/*.sh (exit 0), actionlint .github/workflows/*.yml (exit 0), node --test tools/*.test.mjs (137/137), node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs (11/11), tools/cargo-locked-check.mjs (naruszeń=0), git diff --check (exit 0), tools/i18n/check-new-code-en.mjs --mode error (0 trafień przy obu bazach). Mutacje (w tymczasowym worktree, cofnięte, worktree usunięty): M1 usunięcie NODE_OPTIONS z kroku „Testy frontend-v2” → test 11 CZERWONY; M2 `install --with-deps` w kroku Playwright → apt-install.test.sh FAIL (exit 1); M3 krok `run: node tools/...` bez zmiennej → test strażnika ZIELONY (luka, patrz zarzut 1).
BLOKADY: (1) S5: run „Frontend v2” dla fd892f9 (id 51666097320) w chwili pomiaru in_progress; nie czekano. (2) Pełny lokalny przebieg kroku (pobranie Chromium przez `cli.js install chromium`) nie wykonany w tym kontenerze. (3) Treść uwag FC r1 znajduje się w katalogu raportów, którego FC nie czyta, więc uwagi 1–3 oceniono tylko przez diff. Żadna blokada nie wymaga DECISION_REQUIRED.
RUNDY: 2/5 (ostatni werdykt FC r1 nieczytany z powodu zakazu; werdykt tej rundy: PASS-WITH-NOTES)
NASTĘPNY KROK: orkiestrator czeka na wynik runu „Frontend v2” dla fd892f9; przy zielonym wyniku i rozstrzygniętej bazie (39b063ed5 czy 04e635fda) integracja. FC nie integruje.
DEPLOY/PUSH: NIE WYKONANO

## Rozstrzygnięcia zarzutów

### Zarzut 1 (poprawka poz. 69: probe odczytów przez env kroku) — ODDAL
- Kompletność: w workflow jest 9 kroków uruchamiających `node --test` lub `npm run` (Testy, check, harness:i18n, typecheck:harness, harness:i18n:mutate, harness:newgame-rust-path, typecheck, harness:mapa-duza, harness:newgame); każdy ma `env: NODE_OPTIONS: ${{ env.READ_PROBE }}`. Dziesiąte wystąpienie tego ciągu to komentarz nagłówkowy. Krok „Instalacja Playwright” uruchamia `node …/cli.js`, ale bez zmiennej; nie czyta plików repo (pracuje w `$RUNNER_TEMP/pw-tool`, a `playwright-deps.sh` wywołuje tylko `install-deps --dry-run` i `apt-install.sh`). Jest to rozumowanie, nie pomiar śladu systemowego. Krok strażnika końcowego też bez zmiennej, celowo (czyta log i workflow).
- Skutki uboczne: step-level `NODE_OPTIONS` zastępuje wartość runnera w tych 9 krokach. Wartości runnera nie zmierzono (log CI jej nie pokazuje). Brak sygnału regresji: job 159699986377 (SHA 04e635fda, te same 9 kroków) zakończył się `success`, a log strażnika: `repo files read outside frontend-v2: 234; not covered by paths: 0`. Pomiar dotyczy 04e635fda; między 04e635fda a fd892f9 kroki node się nie zmieniły.
- Test: M1 potwierdza, że usunięcie zmiennej z jednego kroku czerwieni test „real workflow: every node step loads the read probe”.
- Uwaga (nit, nie blokuje): filtr testu `/\bnode --test |\bnpm run /` nie wykrywa kroków `node <plik>`. M3 pokazuje, że krok `node tools/...` bez zmiennej przechodzi test. Obecny workflow nie ma takiego kroku czytającego repo, ale nazwa testu „every node step” jest szersza niż sprawdzany zakres. Odpowiedź autora jest precyzyjna („node --test albo npm run”), więc teza nie jest fałszywa. Propozycja na później: rozszerzyć filtr o `\bnode ` z jawną listą wyjątków (cli.js Playwright, strażnik końcowy) albo zmienić nazwę testu.

### Zarzut 2 (złożenie z krokiem instalacji Playwright, S1–S4 na stanie połączonym) — ODDAL
- Tezy odpowiedzi są prawdziwe: apt-install.test.sh zielony, actionlint zielony, 137 + 11 = 148 testów narzędzi zielonych.
- S1–S4 spełnione na stanie połączonym (tabela). Otwarte pozostają S1e (pełny przebieg instalacji Chromium tutaj) i S5 (CI w toku), oba opisane w BLOKADACH.
- Uwagi bez poprawki przed integracją:
  - Krok Playwright wykonuje `apt-get update` przed `playwright-deps.sh`, a `apt-install.sh` wykonuje update ponownie (do 130 s dodatkowo przy wolnym lustrze, w jobie z `timeout-minutes: 15`). Uzasadnienie w komentarzu jest zgodne z opisem, koszt czasu do oceny na pierwszym zielonym runie.
  - Mapa bramek: poz. 70 zmienia tę samą mapę (wg dispatchu); konflikt przy integracji nie był mierzony.

## Tabela K1 (kryteria z dispatchu i dopisków rund, mierzone na fd892f9fc35664e0e882a821ada9fc9caafcade2)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| S1a: krok używa playwright-deps.sh, potem `cli.js install chromium` bez --with-deps | frontend-v2.yml L194: `bash "$GITHUB_WORKSPACE/.github/scripts/playwright-deps.sh" "$PWD/node_modules/playwright/cli.js"`; L195: `node "$PWD/node_modules/playwright/cli.js" install chromium`; `grep -n -e '--with-deps' … \| grep -v ':[[:space:]]*#'` → 0 trafień poza komentarzami | spełnione |
| S1b: ta sama przypięta wersja Playwright | `PLAYWRIGHT_VERSION: "1.63.0"`, instalacja `playwright@${PLAYWRIGHT_VERSION}`; `npm install playwright@1.63.0` w katalogu tymczasowym → `node -p` = 1.63.0 | spełnione |
| S1c: skrypt bez kopiowania i bez zmiany zachowania dla rust-renderer | `git diff --quiet 39b063ed5 HEAD -- .github/scripts/playwright-deps.sh .github/scripts/apt-install.sh` → bez różnic; rust-renderer.yml poza diffem; rust-renderer używa `playwright-core/cli.js` (inna ścieżka) | spełnione |
| S1d: ścieżka cli.js właściwa dla pakietu playwright, sprawdzona uruchomieniem w kontenerze | `ls node_modules/playwright/cli.js` → istnieje; `bash .github/scripts/playwright-deps.sh <cli.js>` → „All system dependencies are installed.”, exit 0. Gałąź „brakuje pakietów” nie wystąpiła w kontenerze: pokrywa ją apt-install.test.sh (5 przypadków deps, zielone), a format komunikatu potwierdzono w playwright-core/lib/coreBundle.js (ok. L32121–32125) | spełnione |
| S2: brak --with-deps i bezpośredniego apt-get install w workflow | `grep -n -e '--with-deps' -e 'apt-get[^#]*install' .github/workflows/*.yml \| grep -v ':[[:space:]]*#'` → 0 trafień; `bash .github/scripts/apt-install.test.sh` → „all tests pass”, exit 0; M2 (dodanie `install --with-deps`) → FAIL, exit 1 | spełnione |
| S3a: paths obejmują użyte skrypty, identyczne dla push i pull_request | L35–36 (pull_request) i L54–55 (push): `.github/scripts/apt-install.sh`, `.github/scripts/playwright-deps.sh`; test „real workflow: push and pull_request list the same paths” zielony. Skrypty bash są poza automatycznym strażnikiem (wpisane ręcznie, jak w rust-renderer.yml) | spełnione |
| S3b: strażnik z poz. 69 zielony | `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs` → 11/11 | spełnione |
| S4: mapa bramek i jej test zgodne ze zmianą | map: frontend-v2.yml `lokalne` zawiera `apt-install-test` (L375); bramka `apt-install-test` ma wzorce `.github/scripts/apt-install*.sh` i `playwright-deps.sh` (ok. L230); `node --test tools/*.test.mjs` → 137/137, w tym bramki-przed-push.test.mjs | spełnione |
| S5: przebieg CI po pushu | run „Frontend v2” dla fd892f9: id 51666097320, status in_progress (w sumie 9 runów: 1 completed, 4 in_progress, 4 queued); ostatni zielony job 159699986377 dotyczy 04e635fda | nie rozstrzygnięte (nie czekano; wg dispatchu nie jest DECISION_REQUIRED) |
| Reguła przeciw samooszukiwaniu: krok w całości lokalnie | częściowo: skrypt uruchomiony na prawdziwym cli.js (S1d); apt-get update/install i pobranie Chromium nie uruchomione | nie da się zmierzyć w całości tutaj (patrz niżej) |
| shellcheck .github/scripts/*.sh | exit 0 | spełnione |
| actionlint .github/workflows/*.yml | exit 0, brak wyjścia | spełnione |
| node --test tools/*.test.mjs | 137 testów, 0 niepowodzeń | spełnione |
| node --test check-frontend-ci-paths.test.mjs | 11 testów, 0 niepowodzeń | spełnione |
| tools/cargo-locked-check.mjs | `workflow=12 komend-cargo=49 Cargo.lock=8 naruszeń=0` | spełnione |
| git diff --check 04e635fda HEAD | exit 0 | spełnione |
| tools/i18n/check-new-code-en.mjs --mode error --base 04e635fda | 0 trafień, 27 linii w zakresie | spełnione |
| tools/i18n/check-new-code-en.mjs --mode error --base 39b063ed5 | 0 trafień, 412 linii w zakresie | spełnione |
| Granice: gra/ bez zmian | `git diff --name-only 04e635fda HEAD \| grep -c '^gra/'` → 0 | spełnione |
| Granice: zakres = allowlista | 8 plików w 04e635fda..HEAD, wszystkie w allowlisce | spełnione |
| Dopisek pkt 1: poprawka NODE_OPTIONS w krokach node | 9 kroków z `env: NODE_OPTIONS: ${{ env.READ_PROBE }}`; M1 → test czerwony; job 159699986377 success, log: 234 odczyty poza frontend-v2, 0 niepokrytych | spełnione |
| Dopisek pkt 2: S1–S4 na stanie połączonym | jak wyżej: apt-install.test.sh zielony, actionlint zielony, 148 testów zielonych | spełnione (S1e i S5 otwarte) |

Kryteria, których nie da się zmierzyć, wymienione osobno:
- S1e: pełny przebieg `cli.js install chromium` (pobranie przeglądarki). Powód: nie uruchomiono w tym kontenerze (koszt pobrania i dysku, wspólny limit). Zmierzono tylko ścieżkę i parsowanie.
- S5: wynik CI dla fd892f9. Powód: run w toku w chwili pomiaru, nie czekano.
- Reguła „uruchom krok w całości lokalnie”: jak S1e.
- Dopisek pkt 3 (uwagi FC r1 przyjęte bez zmian): treści uwag nie oceniono, bo katalog raportów nie jest czytany. Zmierzono tylko, że diff nie dotyka kodu poza allowlistą.

## Ustalenia do naprawy przed integracją

Brak (defenseNeeded=false). Nit z zarzutu 1 (zakres filtra testu) i uwagi o czasie kroku oraz o bazie integracji są do decyzji przy integracji lub w kolejnym temacie, nie blokują.
