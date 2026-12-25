# 18-operator-r3 — R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224
GOAL: zmiana każdego pliku czytanego przez kroki frontend-v2.yml uruchamia ten workflow, a test pilnuje tego na przyszłość (poprawki ustaleń Final Control r2: F1–F5).
ZMIANY/COMMIT: gałąź claude-wip/d5-frontend-sciezki, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-frontend-sciezki, commit tej rundy: na gałęzi claude-wip/d5-frontend-sciezki, po 5716ae503 (pełny SHA w polu `commit` odpowiedzi strukturalnej).
Allowlista użyta: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/tools/check-frontend-ci-paths.{mjs,test.mjs,exceptions.json}`, nowe `src-tauri/frontend-v2/tools/check-frontend-ci-paths.probe.mjs` i `…probe-hooks.mjs`, `tools/bramki-przed-push.map.json`, `tools/bramki-przed-push.test.mjs`, raport w `runs/…/`. Bez zmian w gra/, testach frontendu poza strażnikiem, krokach Playwright, pinach. Odstępstwo od allowlisty (do decyzji FC): w kroku „Testy frontend-v2” dopisano `env` (probe), a po nim nowy krok kontroli odczytów; patrz BLOKADY.

## Wyniki per ustalenie

### F1 — plik spoza paths z dynamicznego pomiaru (tools/cargo-locked-check.mjs)

Pomiar źródła probe'a (nie odtworzono):
- strace całego kroku „Testy” na HEAD 5716ae503 (r3): 693 testy, 692 pass, 0 fail; zdarzeń z nazwą `cargo-locked-check` = 0.
- strace na 2886ad4c8 (r2, osobny worktree, usunięty po pomiarze): 688 testów, 687 pass, 0 fail; zdarzeń = 0.
- probe węzłowy (nowy, poniżej) na finalnym stanie: 702 testy, 701 pass, 0 fail; odczytów tego pliku = 0.
- strace na finalnym stanie: 702 testy, 701 pass, 0 fail; zdarzeń = 0.
Wniosek: pliku nie dotyka żaden test kroku (nie ustalono źródła ustaleń FC). Trzy wiersze fixture z r3 (linie ~491, 492, 507 testu strażnika) nazywają plik tylko w ciągach i kluczach fixture; po poprawce F2 nie tworzą odczytu. Plik dodano do `paths` (oba wyzwalacze) i do wzorców reguły mapy jako środek ostrożności; zakres dodania nie zmienia liczby uruchomień w ostatnich 100 commitach (delta 0, patrz F4).

Poprawka mechanizmu (zamiast samego wpisu):
- `tools/check-frontend-ci-paths.probe.mjs` (nowy): ładowany w kroku testów przez `NODE_OPTIONS=--import=./tools/check-frontend-ci-paths.probe.mjs` i `CI_PATHS_PROBE_LOG`; opakowuje `existsSync`, `statSync`, `lstatSync`, `accessSync`, `readFileSync`, `openSync`, `readdirSync` (+ `syncBuiltinESMExports`) i rejestruje hook ładowania modułów ESM.
- `tools/check-frontend-ci-paths.probe-hooks.mjs` (nowy): hook `load` zapisuje każdy moduł `file:`.
- `tools/check-frontend-ci-paths.mjs --dynamic <log>` (nowy tryb): każdy istniejący plik repo spoza src-tauri/frontend-v2 z logu musi być w paths; pusty zbiór odczytów = błąd. Brakujące ścieżki (ENOENT) nie są odczytem — tak samo jak w skanerze statycznym; są raportowane jako `absent`.
- Krok CI „Check test reads against paths (dynamic probe log)” po kroku testów uruchamia `--dynamic`.
- Testy (`check-frontend-ci-paths.test.mjs`): realny workflow ma probe i krok kontrolny i ma w paths `tools/cargo-locked-check.mjs`; log z plikiem spoza paths = czerwień, z paths = zieleń; katalog liczony po plikach; pusty log = czerwień; prawdziwy proces potomny z probe'em rejestruje `existsSync`, `readFileSync` i import ESM; proces bez odczytów = czerwień.

Tabela porównawcza (pkt 1 i 5 FC), finalny stan, zbiory identyczne:

| Miara | Liczba plików | Różnica względem statycznego |
|---|---|---|
| Statyczny skaner (`reads` w `scanCi`) | 153 (w tym gra/: 65) | — |
| Probe węzłowy, istniejące pliki spoza frontend-v2 | 153 (gra/: 65) | 0 (zbiory równe) |
| strace całego kroku, istniejące pliki spoza frontend-v2 (bez .git, katalogi rozwinięte) | 153 (gra/: 65) | 0 (zbiory równe) |
| Probe: ścieżki nieistniejące (ENOENT, nie są odczytem) | 361 | informacyjnie |
| strace: wszystkie różne ścieżki repo spoza frontend-v2 (w tym nieistniejące) | 168 | informacyjnie |

Plik `tools/cargo-locked-check.mjs` nie występuje w żadnej z trzech miar.

### F2 — nierozstrzygnięte argumenty procesów i ponowne przypisania let

Zmiany skanera:
- argumenty `execFile`, `execFileSync`, `spawn`, `spawnSync`, `exec`, `execSync`, `fork` importowane z `node:child_process` (także przez przestrzeń nazw) są oceniane jak argumenty API plików; każdy element tablicy argumentów osobno; literały, `process.execPath` i obiekty opcji pominięte; wartość nieznana = `unresolved`. Lokalna funkcja `exec(` i metoda `re.exec(` nie są brane pod uwagę.
- `let`/`var` przypisywane ponownie (`x = …`, `x += …`) są nierozstrzygalne: każdy odczyt przez nie = `unresolved`.

Repro z FC:
- (a) `const script = […].join('/'); execFileSync('node', [script]); readFileSync(…)` — teraz czerwień „not resolved by the scanner … script” bez wpisu; zielona z wpisem i celem w paths; czerwona z celem spoza paths.
- (b) `let target = '…ok.mjs'; target = […].join('/'); readFileSync(target)` — teraz czerwień „… target” bez wpisu; zielona/czerwona jak wyżej.
- Kontrole negatywne: literały, `process.execPath`, nazwa o znanej wartości (`const tool = join(ROOT,…)`) i `let` bez ponownego przypisania nie są nierozstrzygnięte.

Wpisy wyjątków (414 → 443, +29): 22 miejsca w narzędziach i testach frontendu, które przekazują `git show <pin>:…`/`git archive`/`ls-tree` (cel `pin`), listy argumentów (cel `none`, `tmp`, `outside`) i skrypty z `contentGates` (cel `…/tools/dom-harness`); 2 w samym strażniku (`path.resolve(text)`, `logPath`); 4 w teście strażnika i 1 w probe (`fileURLToPath(target)`). Każdy ma powód ≥ 40 znaków.

Liczba nierozstrzygniętych miejsc (z wyjątkami): 531 → 565; skaner zgłasza 0 naruszeń.

### F3 — reguła mapy i bramka lokalna dla frontend-v2.yml

- Reguła „frontend-v2.yml” w `tools/bramki-przed-push.map.json` ma teraz 27 wzorców, równych 27 literalnym wpisom `paths:` workflow (zbiory równe). Poprzednio było 23 wzorce; raport r2 podał 26 — błędna liczba, poprawiona. Dopisano: `.github/workflows/frontend-v2.yml`, `src-tauri/frontend-v2/**`, `locales/**`, `tools/cargo-locked-check.mjs`. Dwa ostatnie nie wybierały bramki `frontend-ci-sciezki-testy` (sprawdzone `planGates`); pierwszy wybiera ją teraz również dla samego workflow.
- Usunięto nieaktualny wpis `wyjatki.sciezki` dla frontend-v2.yml (test K2 wymagał tego po pokryciu przez regułę).
- Wpis `rozbieznosci` dla nowego kroku `node tools/check-frontend-ci-paths.mjs --dynamic` (log powstaje tylko w CI).
- Testy `tools/bramki-przed-push.test.mjs` (+2): bramka `frontend-ci-sciezki-testy` jest wybierana dla samego workflow i dla każdej ścieżki z `paths:` (próbka z `sampleFromGlob`); bramka jest w `workflowy.frontend-v2.yml.lokalne`.

### F4 — odtworzenie liczb (SHA podane)

Metoda: `git rev-list --first-parent -n 100 <SHA>`; dla każdego commita `git diff --name-only --no-renames <pierwszy rodzic> <commit>`; trafienie = co najmniej jeden plik pasujący do któregokolwiek glob `paths:` (`globToRegExp` z bramki). Liczby z tego przebiegu:

| Rewizja (`first-parent`, 100) | Stare paths (290eb9f81, 8 globów) | Paths r3 (5716ae503, 26 globów) | Paths finalne (27 globów) |
|---|---|---|---|
| 711e49bd (SHA z FC) | 23/100 | 37/100 (delta +14) | 37/100 (delta 0) |
| 769e8837e (bieżący FETCH_HEAD gałęzi rust-port-wip/civ3-claude-20261220) | 22/100 | 34/100 | 34/100 |

Liczby 24→38 z poprzedniej odpowiedzi nie odtwarzają się; poprawne dla 711e49bd to 23→37. gra/** dokłada 0 (zgodnie z FC); cargo-locked-check.mjs dokłada 0 w tych 100 commitach.

### F5 — gra/ i tabela

- Pomiar gra/: statycznie 65 plików, dynamicznie (probe) 65, strace 65; ten sam zbiór; wszystkie w paths (`gra/**`). Odczyty gra/ przez `git show/archive/ls-tree/cat-file` pozostają odnotowane jako pin (`pinRefs`), nie jako odczyty dysku.
- Tabela porównawcza — patrz F1.

## TESTY

Bramki (w worktree, finalny stan; wszystkie komendy z własnego worktree):
- `node --test src-tauri/frontend-v2/tools/check-frontend-ci-paths.test.mjs`: 49/49 pass (było 40).
- `node --test tools/bramki-przed-push.test.mjs`: 46/46 pass.
- `node tools/check-frontend-ci-paths.mjs`: `files scanned: 452; reads outside frontend-v2: 153; unresolved calls (with exceptions): 565` → ok.
- `node tools/check-frontend-ci-paths.mjs --dynamic <log>` na logu probe'a całego kroku testów: 153 odczyty, 0 niepokrytych → ok.
- Pełny krok „Testy frontend-v2” z probe'em (`find src tools -name '*.test.mjs'` + `node --test`): 702 testy, 701 pass, 0 fail, 1 pominięty (baseline 693/692/0/1 pominięty — różnica = 9 nowych testów strażnika).
- `actionlint -no-color .github/workflows/*.yml`: exit 0.
- `node tools/cargo-locked-check.mjs`: naruszeń 0, exit 0; `node --test tools/cargo-locked-check.test.mjs`: 18/18.
- `git diff --check`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --mode warn --base 290eb9f81…`: 0 trafień, exit 0.
- `npm run typecheck` (frontend-v2): exit 0.
- `npm run check` (frontend-v2): exit 0 (pinami z lokalnej bazy obiektów; `npm ci` nie było potrzebne, node_modules istniały).
- Mutacje (ręcznie, na kopii workflow, przywrócone i sprawdzone `cmp`): usunięcie `tools/cargo-locked-check.mjs` z paths → test realnego workflow czerwony; usunięcie `--import` probe’a z kroku testów → czerwień; usunięcie kroku kontroli `--dynamic` → czerwień; usunięcie `src-tauri/src/gpu3d/testdata/**` → test mutacji zielony (strażnik czerwony); odczyt pliku spoza paths w fixture (testy F1/F2) → czerwień; push ≠ pull_request → czerwień (istniejący test).

Nie uruchamiano natywnej aplikacji Tauri ani cargo; CARGO_TARGET_DIR nie był tworzony.

## BLOKADY

- Źródło probe'a z FC nie zostało odtworzone (ani w strace r2, ani r3, ani w finalnym probe). Zabezpieczenie: wpis w paths + kontrola dynamiczna w CI, która czerwieni się przy każdym odczycie spoza paths.
- Odstępstwo od allowlisty workflow: poza `paths` i krokiem nowego testu dopisano `env` (probe i `CI_PATHS_PROBE_LOG`) w kroku „Testy frontend-v2” oraz krok kontroli dynamicznej. Bez tego F1 nie ma pomiaru w CI. Do decyzji FC.
- Krok kontroli dynamicznej i probe nie zostały przepuszczone przez CI GitHub (F6: NIE WYKONANO — po pushu przez dział).
- Trailer commita: dispatch podał `Co-Authored-By: Claude <noreply@anthropic.com>`; zgodnie z ustawieniem atrybucji sesji użyto `Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>` (oba pozostałe wiersze jak w dispatchu).
- Incydent w worktree: podczas ręcznego sprawdzenia probe'a omyłkowo usunięto katalog `gra/` w worktree tematu (`rm -rf` na złej ścieżce); przywrócono `git checkout -- gra` z indeksu; `git status` dla `gra/` czysty, zawartość jak w commicie.
- Pozostaje niezcommitowany plik `dyspozycje/autobot/runs/R-CLAUDE-D5-CI-FRONTEND-SCIEZKI-20261224/15-evaluator-r2.md` (cudzy, nie dodawany).
- Tymczasowy worktree `wt-r2` (2886ad4c8) został usunięty po pomiarze; worktree tematu nie usunięto.

## RUNDY

3/5 (r3). Brak LIMIT-5-EXCEEDED.

## NASTĘPNY KROK

Final Control r3 (weryfikacja tego commita i tabeli F1/F4). Po FC: integracja orkiestratora; CI po pushu wymaga osobnej autoryzacji (F6).

DEPLOY/PUSH: NIE WYKONANO
