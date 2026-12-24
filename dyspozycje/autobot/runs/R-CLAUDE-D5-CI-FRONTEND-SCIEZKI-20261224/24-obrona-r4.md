# 24-obrona-r4 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku czytanego przez kroki frontend-v2.yml uruchamia ten workflow, a test to pilnuje. Runda 4 obrony: usunięcie zastępowania NODE_OPTIONS, korekta liczb z raportu operatora, udokumentowanie reguł strażnika (przodkowie, nieistniejące ścieżki).
BAZA: 5c88ba20cc31f67729a7f70e91678d65e5a0f82c (commit oceniany przez Evaluatora r4)
COMMIT OBRONY: 806767f8b (kod, workflow, strażnik, test) + commit tego raportu (pełny SHA w polu `commit` wyniku)

## ZMIANY/COMMIT

Allowlista (`git add` konkretnych plików, bez `-A`):
- `.github/workflows/frontend-v2.yml`: krok „Start the read log of the node steps" przeniesiony za „Instalacja zaleznosci frontendu" (npm ci) i zapisuje do `$GITHUB_ENV` zmienne `CI_PATHS_PROBE_LOG` oraz `NODE_OPTIONS` z dopisanym `--import` sondy (linie 79–90). Usunięte bloki `env:` z `NODE_OPTIONS`/`CI_PATHS_PROBE_LOG` z 9 kroków node. Krok końcowy `Check the reads of the node steps against paths` zostawiony z jawnym `CI_PATHS_PROBE_LOG` (linie 198–202). `paths` bez zmian (15 wpisów, push = pull_request).
- `src-tauri/frontend-v2/tools/check-frontend-ci-paths.mjs`: komentarze z uzasadnieniem dwóch wyjątków przy warunkach z linii 68 i 74 (przodkowie frontend-v2; nieistniejące ścieżki). Logika bez zmian.
- `src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: test „absent path" rozdzielony i dopasowany do udokumentowanej reguły; dodany test „plik pod przodkiem jest odczytem"; dodany test workflow „no step replaces NODE_OPTIONS".
- `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/24-obrona-r4.md`: ten raport.
- Nie zmieniano: probe, probe-hooks, `tools/bramki-przed-push.map.json`, `gra/`, pliku wyjątków (usuniętego w r4). `23-evaluator-r4.md` jest nieśledzony w worktree i nie należy do tej rundy; nie został dodany do commita.

## ODPOWIEDZI

1. PRZYJMUJĘ — zastępowanie NODE_OPTIONS usunięte. Dowód:
   - `.github/workflows/frontend-v2.yml:79–91`: `NODE_OPTIONS=${NODE_OPTIONS:+$NODE_OPTIONS }--import=$GITHUB_WORKSPACE/src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs >> "$GITHUB_ENV"` (wartość ambientowa zostaje z przodu).
   - `grep -n 'NODE_OPTIONS\|CI_PATHS_PROBE_LOG' .github/workflows/frontend-v2.yml`: zostały tylko linie 82 (komentarz), 88–89 (zapis do GITHUB_ENV) i 201–202 (krok końcowy). Żaden krok node nie ma już `env: NODE_OPTIONS`.
   - Symulacja kroku z `env -i` i `GITHUB_ENV` z pliku: zapis `NODE_OPTIONS=--use-openssl-ca --max-old-space-size=8192 --import=…/check-frontend-ci-paths.probe.mjs`. Następnie `node --test src/main.newgame-error.test.mjs` z tym środowiskiem: `# tests 21 / # pass 21 / # fail 0`, rc=0 (wcześniej OOM przy zastąpieniu). Log sondy: 1990 linii. Strażnik `--dynamic` na tym logu (uruchomiony z sondą w środowisku): `repo files read outside frontend-v2: 50; not covered by paths: 0`, `ok`.
   - Test `real workflow: no step replaces NODE_OPTIONS…` (`check-frontend-ci-paths.test.mjs`): na poprzedniej wersji workflow (`git show 5c88ba20c:.github/workflows/frontend-v2.yml`) regex `^\s+NODE_OPTIONS:` trafia (true), czyli test czerwieniłby się; na nowej wersji zielony.
   - Korekta `22-operator-r4.md:99` (BLOKADA 2): zdanie „poprawka jest zrobiona" było nieprawdziwe. Poprawka jest w tym commicie (806767f8b). Nadal nie sprawdzono, czy runner GitHub ustawia ambientowe NODE_OPTIONS; poprawka działa w obu przypadkach.

2. PRZYJMUJĘ — liczby F1 przeliczone. Metoda: pierwsze rodzice, ostatnie 100 commitów od tipu gałęzi `origin/rust-port-wip/civ3-claude-20261220`; dla każdego commitu `git diff --name-only c^ c`; dopasowanie wzorców `paths` przez `globToRegExp` ze skryptu (semantyka GitHub: `**` przez `/`, `*` w jednym segmencie). Skrypt: `/tmp/claude-0/s/978716030049/scratchpad/obrona-r4/measure.mjs`. Wzorzec metody odtwarza liczby Evaluatora na tipie `c6906a4c3` (23 → 36, względem r3 34 → 36), więc metoda jest zgodna z oceną.

   | tip gałęzi wip | przed D5 (8f365db53, 8 wpisów) | r3 (dddb61c1b, 26 wpisów) | r4 (5c88ba20c, 15 wpisów) |
   |---|---|---|---|
   | `c6906a4c3` (tip z oceny r4) | 23 | 34 | 36 |
   | `d86cc2de0` (aktualny origin, pobrany teraz) | 22 | 33 | 35 |

   - Przyrost względem przed D5: +13 na obu tipach. Na `d86cc2de0` te 13 to: 9 tylko przez `.github/workflows/**` (f97088a64, d1ec66c5e, db1b72243, 0120eb318, cd9674686, cdc84f39c, 3264ae0c5, 96355669a, d001530e9), 2 tylko przez `src-tauri/src/gpu3d/*.rs` (89503c1c8, b40cf0f4c), 2 mieszane (63f633d5b, fd0740bcd). Zgodne z podziałem Evaluatora 9/2/2.
   - Przyrost względem r3 (dddb61c1b): +2 na obu tipach, oba gpu3d-only (89503c1c8, b40cf0f4c).
   - Koszt 9 uruchomień od `.github/workflows/**` nie wynika z wyboru globu: `tools/check-dom-harness-ci.test.mjs` i `check-frontend-ci-paths.test.mjs` czytają pliki workflow, więc zmiana któregokolwiek z nich jest odczytem testu (F1). Lista 12 plików dałaby te same uruchomienia.
   - Errata do `22-operator-r4.md:47`: „przed 37, po 40 (+3, wszystkie trzy to commity gpu3d: 89503c1c8, b40cf0f4c, 8e1077256)” nie odtwarza się na żadnym z dwóch tipów. Commit 8e1077256 nie należy do 100 ostatnich pierwszych rodziców ani jednego z tipów (`git rev-list --first-parent -100 <tip>` go nie zawiera), więc nie może być jednym z trzech. Teza „wszystkie trzy gpu3d” jest błędna.

3. PRZYJMUJĘ — obie reguły opisane w kodzie z uzasadnieniem:
   - `check-frontend-ci-paths.mjs:64–68` (przodkowie frontend-v2): komentarz wyjaśnia, że ancestry nie jest odczytem treści; narzędzia sondują je do szukania `package.json`/`tsconfig.json`, a plik otwarty pod przodkiem ma własny wpis w logu. Gdyby przodek liczyć jako odczyt, `walkFiles` objąłby cały `src-tauri` (gpu3d, pozostałe źródła) i wymagał wpisów, których żaden krok nie czyta. Test: `checkLog: a file that a step opens below an ancestor…` — plik `src-tauri/src/other.rs` czerwieni (uncovered = [src-tauri/src/other.rs]), sam katalog `src-tauri` nie (touched = 1).
   - `check-frontend-ci-paths.mjs:70–74` (nieistniejące ścieżki): sonda loguje każde `existsSync`/`statSync`, w tym wyszukiwania nieobecnych plików konfiguracyjnych w górę drzewa. Dowód w sandboxie: `existsSync(<repo>/NOT-A-FILE-XYZ.md)`, `existsSync(<repo>/src-tauri)` i `statSync` na `tsconfig.json` w górę drzewa trafiły do logu (zrzut: `<repo>/src-tauri/frontend-v2/tsconfig.json`, `<repo>/src-tauri/tsconfig.json`, `<repo>/tsconfig.json`, …). Liczenie ich jako odczytów czerwieniłoby każdy PR dodający taki plik, bez czytania treści. Rejestrowanie sond istnienia odrzucone z tego powodu.
   - Jawne ograniczenie w komentarzu: krok, którego zachowanie zależy od nieobecnego pliku repo (sprawdzenie istnienia, potem gałąź), nie jest łapany; taki plik trzeba wpisać do `paths` ręcznie z uzasadnieniem.
   - Testy: `check-frontend-ci-paths.test.mjs` — `absent path … lookup, not a read` (errors = [], touched = 1), `file below ancestor … is a read` (ancestor dir nie jest odczytem). Wynik: 11/11.

## TESTY I BRAMKI

- `node --test tools/check-frontend-ci-paths.test.mjs` (frontend-v2): 11/11 pass (przed: 8/8). Pierwsze uruchomienie dało 2 czerwone, bo testy zakładały pusty zbiór odczytów; poprawiono test, nie regułę (pusty zbiór to błąd z założenia strażnika).
- `node --test tools/bramki-przed-push.test.mjs` (root): 46/46 pass.
- `actionlint .github/workflows/frontend-v2.yml`: rc=0.
- `git diff --cached --check` przed commitem: rc=0.
- `tools/i18n/check-new-code-en.mjs --base 5c88ba20c --head HEAD --mode error`: 0 trafień, 50 linii w 3 plikach. `--base dddb61c1b`: 0 trafień, 265 linii w 5 plikach.
- `npm run typecheck` (frontend-v2): rc=0. `npm run check` (frontend-v2): rc=0 (verify-pin-copies, verify-repin-*, verify-port-completeness).
- Pełny krok „Testy” (711 testów) nie został powtórzony: zmiana workflow nie zmienia listy testów ani ich środowiska poza NODE_OPTIONS, a NODE_OPTIONS sprawdzono w teście newgame-error.
- Cargo: nie dotyczy zakresu, nie uruchamiano; katalog `.target` nie powstał. Natywnej aplikacji Tauri nie uruchamiano.

## BLOKADY

- F6 (przebieg CI po pushu): NIE WYKONANO (brak pushu, zgodnie z dispatchem).
- Atrybucja commita: commity zawierają `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` zgodnie z atrybucją systemową, a nie `Co-Authored-By: Claude <noreply@anthropic.com>` z dispatchu. Ta sama różnica jest w commicie Operatora r4. Decyzja dla Final Control, czy zostawić.
- Flake `src/main.mapState.test.mjs:554` (NOTY Evaluatora r4): poza zakresem tej rundy, nie zmieniano. Decyzja Final Control.
- Na runnerze GitHub nie sprawdzono, czy NODE_OPTIONS jest ustawione; poprawka działa w obu przypadkach.
- Odczyty spoza node (git, esbuild, Chromium) nadal nie są pokryte probą; bez zmian względem r4.

## RUNDY

4/5 (obrona r4). Po tej obronie zostaje 1 runda (5/5).

## NASTĘPNY KROK

Ponowna ocena Evaluatora (ten sam ID, ta sama gałąź) na commicie 806767f8b i commicie tego raportu. Przy PASS: Final Control.

DEPLOY/PUSH: NIE WYKONANO
