# 33 — Final Control, runda 6

STATUS: PASS-WITH-NOTES (defenseNeeded=true: dwie wady lokalnego trybu strażnika, poprawka przed integracją)
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: generatory przeglądarkowe sprawdzane w CI bajt w bajt albo każdy z konkretnym powodem, czemu nie.
RUNDY: 6/10

## ZMIANY/COMMIT

- Stan oceniany: f812b0b0662c1b8c428ecf5e4131d51404eb109e. Final Control nie zmieniał kodu i nie commitował.
- Baza 641d0eda3d i baza r6 213691c81f są przodkami stanu. Merge-base z `rust-port-wip/civ3-claude-20261220` (aaf2a46261): 8634842ed7.
  Próbne `git merge-tree` z wip: bez konfliktu (rc=0). Testów na drzewie po scaleniu nie uruchamiałem.
- Zakres 641d0eda3d..f812b0b066: `.github/scripts/{playwright-deps.sh,apt-install.test.sh}`, `.github/workflows/tools-testy.yml`,
  `tools/fixtures-{generatory,repro}{,.test}.mjs`, katalog runu. Zgodny z allowlistą (skrypt i test rozszerzone dopiskiem r6).
- Zakres r6 (213691c81f..): skrypt, jego test, dopisek, raport operatora.

## Zarzuty

Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (pomiary na f812b0b066)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: spis 12 generatorów i wymagań | `node tools/fixtures-generatory.mjs`: classes BROWSER=12; INVENTORY ma powód przy każdym; test strażnika 15/15 | spełnione |
| K2a: CI instaluje pin Playwright/Chromium i uruchamia generatory | przegląd joba `fixtures-generatory`; `playwright@1.56.1` `install --dry-run chromium`: chromium-1194 i chromium_headless_shell-1194 (141.0.7390.37). Uruchomionych jest 5 z 12, 7 jest OPEN (dopiski r4) | spełnione w zawężonym zakresie r4 |
| K2b: fixtures D1 tylko do odczytu | diff nie zmienia `rust-port/`; `git status` po przebiegu strażnika czysty | spełnione |
| K2c: brak przeglądarki = czerwono w CI | przebieg bez PLAYWRIGHT_BROWSERS_PATH i bez chromium-1194: rc=1 | spełnione |
| K2d: brak przeglądarki lokalnie = NIE SPRAWDZONO | ten sam przebieg: rc=1, `FAIL labels/raster/text/textmix/image` ze stosem `browserType.launch: Executable doesn't exist`; nie ma linii NOT CHECKED dla BROWSER | **niespełnione** |
| K3: bez `playwright install` lokalnie | Final Control użył tylko `install --dry-run`, `install-deps --dry-run` i `npm install` w scratch | spełnione |
| K4: test strażnika | `node --test` po jednym pliku na wszystkich 19 `tools/**/*.test.mjs`: brak czerwonych; generatory 15/15, repro 17/17 | spełnione |
| K4: mutacja | 4 mutacje `playwright-deps.sh` (bez warunku status 0; `(.*)` zamiast listy pakietów; bez kotwicy `^`; gałąź 1.56.1 wyłączona): każda czerwona (rc=1); po przywróceniu `git status` czysty | spełnione |
| K4: actionlint | `actionlint .github/workflows/*.yml` rc=0; `shellcheck` trzech skryptów rc=0 | spełnione |
| K4: KOD-EN | `check-new-code-en.mjs --base 641d0eda3d --head f812b0b066`: 0 hit, 0 warning | spełnione |
| K4: git diff --check | `git diff --check 641d0eda3d f812b0b066` rc=0 | spełnione |
| K4: czas kroku oszacowany | komentarz joba: ok. 9-12 min przy limicie 15; strażnik lokalnie bez pracy przeglądarek: 155 s | spełnione (szacunek) |
| r2: porównanie bajt w bajt, skrypty D1 bez zmian, /opt przez dowiązania | receptury i krok "Symlinks to /opt"; ścieżki `/opt/node22/lib/node_modules` i `/opt/node-tools/node_modules` z generatorów są dowiązane | spełnione (statycznie) |
| r2/r4: płytki fetch pinów jak w poz. 83 | przebieg strażnika pobrał piny, 20 receptur LOCAL/REPIN i 4 CI ok | spełnione |
| r4: maskowanie jawną listą, ref/ rekurencyjnie, równy zbiór plików | `VERSION_FIELDS`, `textMasks`, `textExclusions`, `listFiles`; testy repro 17/17 | spełnione |
| r4: generator bez receptury nie daje kodu 2 | log: 7 linii OPEN, żadna nie trafia do problemów | spełnione |
| r5: job na ubuntu-24.04 z komentarzem; inne joby z pinem 1.56.1 | `runs-on: ubuntu-24.04`; 1.56.1 tylko w tym jobie; frontend-v2 1.63.0, web-compare: gra pinu 1.61.0 | spełnione |
| r6: oba formaty dry-run, nieznany nadal czerwony, test na obu | prawdziwy `install-deps --dry-run chromium` 1.56.1 na Ubuntu 24.04 (root) daje dokładnie listę z próbki testu; wariant `sudo --` zgodny ze źródłem `transformCommandsForRoot`; `apt-install.test.sh`: all tests pass | spełnione |
| r6: dalsze kroki joba pasują do 1.56.1 | `playwright/cli.js` istnieje w paczce; ścieżka `chromium-1194` zgodna z dry-run; headless shell instalowany razem | spełnione (statycznie) |

Niemierzalne lokalnie (potwierdzi dopiero CI): przebieg joba na runnerze (apt, pobranie Chromium 141, dowiązania `sudo`),
zgodność bajtów 5 receptur z Chromium 141 i rzeczywisty czas joba.

## Ustalenia do naprawy

1. `tools/fixtures-generatory.mjs` (`main`, okolice `checkBrowserPrereqs`) i `tools/fixtures-repro.mjs`: K2d niespełnione.
   Bez chromium-1194 strażnik uruchamia 5 receptur BROWSER, kończy je FAIL ze stosem i zwraca 1. Na bazie 641d0eda3d te
   generatory nie były uruchamiane, więc brak przeglądarki nie dawał tam FAIL.
   Poprawka: sprawdzić `checkBrowserPrereqs()` przed recepturami BROWSER; gdy pinu brak, pominąć je, wypisać NOT CHECKED
   z powodem i zwrócić 2 (przy innych problemach 1). W CI kod 2 nadal jest czerwony. Dodać test i poprawić komentarze
   (nagłówek pliku i komentarz joba w `tools-testy.yml`).
2. `tools/fixtures-generatory.mjs`, linia `BROWSER: ... reproduced`: liczy receptury istniejące, nie udane. Zmierzone:
   5 razy FAIL i zaraz potem `BROWSER: 5 reproduced, 7 open (no recipe)`. Fałszywy komunikat, wbrew regule
   "generator nieuruchomiony nie jest zgodny". Poprawka: liczyć tylko wyniki `ok` z receptur BROWSER, resztę podać jako
   failed albo not checked; dodać test.

Poprawka r6 (`playwright-deps.sh`) jest poprawna i nie wymaga zmian.

## TESTY

Jak w tabeli. Cargo i natywna aplikacja Tauri nie były uruchamiane. Tymczasowy worktree i katalogi scratch usunięte.

## BLOKADY

Brak.

## NASTĘPNY KROK

Runda 7: Operator poprawia ustalenia 1 i 2, potem Evaluator i Final Control. Po wypchnięciu pierwszy przebieg CI potwierdza
punkty niemierzalne lokalnie.

DEPLOY/PUSH: NIE WYKONANO
