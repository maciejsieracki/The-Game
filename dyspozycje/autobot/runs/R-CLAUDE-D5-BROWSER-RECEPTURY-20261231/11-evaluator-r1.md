STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BROWSER-RECEPTURY-20261231
GOAL: Poz. 158: uruchomić 5 receptur BROWSER z tools/fixtures-repro.mjs (labels, raster, text, textmix, image) na dostępnym Chromium z /opt/pw-browsers; wynik albo dokładna przyczyna, czego nie da się uruchomić.
ZMIANY/COMMIT: ocenia commit a9a0c318e3 (claude-wip/d5-browser-rec). Diff od bazy 6ee5349a65: 2 pliki, oba w katalogu runu — 00-dispatch.md (+25, commit 16687c823f) i 10-operator-r1.md (+45, commit a9a0c318e3). Allowlista zachowana: brak zmian w tools/, fixtures, gra/ ani innych plikach repo. Ten raport (11-evaluator-r1.md) zapisany jako niezacommitowany plik w worktree tematu; evaluator nic nie commitował ani nie poprawiał.
TESTY:
- Zakres diffu: `git diff --stat 6ee5349a65 a9a0c318e3` → 2 pliki w runie; zgodne z allowlistą.
- K3 `git diff --check 6ee5349a65 a9a0c318e3`: rc=0 (czysto). Operator odłożył K3 do commita; evaluator sprawdził na commicie.
- Świeży worktree evaluatora (--detach a9a0c318e3, usunięty po ocenie). Ponowne uruchomienie 5 receptur przez kopię drivera operatora z ścieżkami przepiętymi na worktree evaluatora, PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, NODE_PATH=/opt/node22/lib/node_modules, wynik:
  - labels: ok=false, compared=52; jedyny problem: labels/versions.txt (Chromium 159.0.8154.112 poza /^141\./; userAgent; bajt 28).
  - raster: ok=false, compared=46; problemy: raster/MANIFEST.sha256 (bajt 151), raster/colors.tsv (bajt 4996), raster/ref/x_arc_partial.rgba (bajt 3496), raster/versions.txt (bajt 28).
  - text: ok=false, compared=44; tylko versions.txt.
  - textmix: ok=false, compared=31; tylko versions.txt.
  - image: ok=false, compared=59; tylko versions.txt.
  - wall 27,6 s dla całości; cpu user 350 ms, sys 359 ms (procesy potomne Node/Chromium poza tym licznikiem).
  Wynik zgodny z raportem operatora co do przyczyn i liczby problemów. Fixtures nie zmienione (potwierdzone diffem commitu).
- colors.tsv:117 (raster/colors.tsv w repo, commit 6ee5349a65): `rgb(1 2,3)` → `1<TAB>#010203<TAB>1,2,3,255` — zgodne z opisem operatora (w Chromium 159 generator daje 0,0,0,0).
- Pin w repo (tools/fixtures-generatory.mjs:109-114): playwright 1.56.1, Chromium 141.0.7390.37, build chromium-1194 — zgodne z raportem. /opt/pw-browsers zawiera chromium-1243 i chromium_headless_shell-1243, brak chromium-1194 — zgodne.
- Nie zweryfikowano liczby 46 bajtów różnicy w x_arc_partial.rgba (wygenerowany plik nie został zachowany w katalogu roboczym); operator podał pierwszy bajt różnicy 3496, który evaluator potwierdził.
- Guard checkBrowserPrereqs został świadomie pominięty przez driver (runReproduction bezpośrednio). Operator to opisał w raporcie (sekcja „ZMIANY W PROCESIE URUCHOMIENIA”); evaluator uznaje to za zgodne z K1/K2, bo wynik jest jawnie oznaczony jako niezgodny z pinem.
BLOKADY: brak chromium-1194 w /opt/pw-browsers (pin); zielony wynik receptur wymaga instalacji pinowanej przeglądarki albo decyzji właściciela o nowym pinie. Brak blokad procesu dla samej oceny.
RUNDY: 1/10
NASTĘPNY KROK: (a) poprawka wyłącznie opisowa w 10-operator-r1.md: liczby „compared” są liczbą plików łącznie z versions.txt, a nie „52 pozostałe pliki” (labels: 51 pozostałych zgodnych + versions.txt; text/textmix/image analogicznie: compared−1 zgodnych); (b) decyzja właściciela: zainstalować chromium-1194 zgodnie z pinem i ponowić, albo zmienić pin receptur BROWSER na Chromium 159 / Playwright 1.63.0 (zmiana pinu wymaga osobnej decyzji). Po wyborze: Final Control na tym samym ID.
DEPLOY/PUSH: NIE WYKONANO

FINDINGS (nit, nie blokuje wyniku):
1. dyspozycje/autobot/runs/R-CLAUDE-D5-BROWSER-RECEPTURY-20261231/10-operator-r1.md, sekcja TESTY, akapit labels: „Pozostałe 52 pliki zgodne bajt po bajcie” — błędna liczba; compared=52 zawiera versions.txt, więc zgodnych jest 51. Oczekiwana poprawka: „51 pozostałych plików zgodnych”.
2. Ten sam plik, pozycja text/textmix/image: „compared=N” bez liczby zgodnych; dodać jawnie N−1 zgodnych plików, żeby czytelnik nie mylił liczby porównanych z liczbą zgodnych.
3. Ten sam plik, sekcja K3: „do wykonania przy commicie raportu” — po commicie wynik należy wpisać do raportu (evaluator: git diff --check rc=0).
4. Ten sam plik, raster: „x_arc_partial.rgba: różni się 46 bajtów z 16384” — liczba nieodtworzona przez evaluatora; albo podać sposób pomiaru (cmp -l | wc -l), albo oznaczyć jako niezweryfikowane.
