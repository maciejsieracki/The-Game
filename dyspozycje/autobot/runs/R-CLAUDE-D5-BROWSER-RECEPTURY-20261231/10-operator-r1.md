STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BROWSER-RECEPTURY-20261231
GOAL: Poz. 158: uruchomić 5 receptur BROWSER z tools/fixtures-repro.mjs (labels, raster, text, textmix, image) na dostępnym Chromium z /opt/pw-browsers; wynik albo dokładna przyczyna, czego nie da się uruchomić.
ZMIANY/COMMIT: allowlista (katalog runu): dyspozycje/autobot/runs/R-CLAUDE-D5-BROWSER-RECEPTURY-20261231/10-operator-r1.md. Brak zmian w tools/fixtures-repro.mjs (opcja wskazania przeglądarki niepotrzebna: generatory używają domyślnej ścieżki Playwright przez PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers). Brak zmian w fixtures, gra/ i innych plikach repo. Commit: SHA z `git log -1` w worktree tematu (commit tylko raportu).
BAZA: 16687c823f (claude-wip/d5-browser-rec, dispatch) na 6ee5349a65.

PRZED (pomiar):
- Bramka przeglądarki (tools/fixtures-generatory.mjs, checkBrowserPrereqs): BLOKADA: "chromium-1194 not found in /opt/pw-browsers (playwright 1.56.1)". Na maszynie są chromium-1243 (Chrome for Testing 159.0.8154.112) i chromium_headless_shell-1243; brak chromium-1194 (pin: Chromium 141.0.7390.37, playwright 1.56.1).
- Playwright dostępny w NODE_PATH=/opt/node22/lib/node_modules: 1.63.0 (node v22.24.0).
- Guard (fixtures-generatory) w tym stanie wyłącza receptury BROWSER jako NOT CHECKED; nie uruchamiano go, bo zadanie wymaga wyniku receptur.

ZMIANY W PROCESIE URUCHOMIENIA:
- Driver poza repo: scratchpad/d5-browser-rec-driver.mjs wywołuje runReproduction({only: [5 receptur BROWSER], root: rust-port/renderer/tests/fixtures, cacheDir: scratchpad/d5-browser-ref-cache, work: scratchpad/d5-browser-work}) z PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers. Pin pliki pobrane przez git (git archive płytkiego fetchu pinów) i three@0.169.0 / esbuild@0.24.0 z npm (integralność zgodna z README).
- Kopia do porównania rastra (poza repo): scratchpad/d5-raster-layout/... (gen.mjs z repo, NODE_PATH jak wyżej).

PO (pomiar, ta sama maszyna, równoległe tematy na 4 rdzeniach):
- Wynik runReproduction: 5/5 receptur uruchomiono (wszystkie generatory zakończyły się kodem 0, bez błędu uruchomienia przeglądarki).
- Czas: wall 33,3 s dla całego runu w driverze; czas per receptura (ms): labels 4606, raster 848, text 2484, textmix 928, image 1444. Czas CPU (user/sys) driver-procesu 374/341 ms; czas procesów potomnych (node generatorów, Chromium) nie jest w tym liczniku — podaję czasy wall per receptura.
- Raster osobno (regeneracja w układzie scratch, czas ok. kilku sekund wall).

TESTY (wyniki per receptura, K1):
- labels: ok=false, compared=52 (porównane pliki łącznie z versions.txt; zgodnych 51). Różnice: versions.txt (chromium 159.0.8154.112 poza zakresem /^141\./; userAgent Chrome token j.w.; linia playwright 1.63.0 vs 1.56.1 porównywana bajt po bajcie, bajt 28). 51 pozostałych plików zgodnych bajt po bajcie (MANIFEST po zamaskowaniu).
- text: ok=false, compared=44 (zgodnych 43 = 44 − versions.txt). Ta sama przyczyna: versions.txt (Chromium 159 poza 141; playwright 1.63.0). Pozostałe wyjścia zgodne (w tym upper.tsv po wyłączeniu 28 kodów ICU, bez nowych różnic).
- textmix: ok=false, compared=31 (zgodnych 30 = 31 − versions.txt). Ta sama przyczyna: versions.txt.
- image: ok=false, compared=59 (zgodnych 58 = 59 − versions.txt). Ta sama przyczyna: versions.txt.
- raster: ok=false, compared=46. Przyczyny:
  a) versions.txt: Chromium 159 poza 141; playwright 1.63.0 vs 1.56.1 (wersja przeglądarki, nie kod).
  b) colors.tsv:117 (wiersz "rgb(1 2,3)"): zgodnie z zapisem w repo `1	#010203	1,2,3,255` (alpha 1, RGBA 1,2,3,255); w Chromium 159 `0	#010203	0,0,0,0`. Składnia rgb() z mieszanymi separatorami jest w Chromium 159 traktowana jako niepoprawna, w 141 akceptowana. To różnica zachowania przeglądarki między wersjami (K2), nie błąd fixtures ani generatora.
  c) ref/x_arc_partial.rgba: różni się 46 bajtów z 16384 (rasteryzacja łuku częściowego, Chrome 159 vs 141). Sposób pomiaru (obrona r1): wygenerowany plik zachowany w `/tmp/claude-0/s/978716030049/scratchpad/d5-keep-work/S/layout/rust-port/renderer/tests/fixtures/raster/ref/x_arc_partial.rgba` (przebieg driverem z kopią tools/fixtures-repro.mjs bez usuwania wyjścia, tylko recepta raster); `cmp -l <wygenerowany> <ref> | wc -l` = 46; pierwszy różny bajt: offset 3496 (0-indexed), wartości 344/347 (ósemkowo z cmp, bajt 3497). Liczba 16384 = rozmiar obu plików. MANIFEST.sha256 różni się tylko tam, gdzie zmieniły się pliki z punktów a)-c).
- Fixtures NIE były zmieniane, aby pasowały (K2). Różnice są wyjaśnione przyczynami z wersji przeglądarki i Playwright.

K1 (wynik per receptura): labels – niezgodna (versions.txt: przeglądarka/Playwright poza pinem); text – niezgodna (versions.txt); textmix – niezgodna (versions.txt); image – niezgodna (versions.txt); raster – niezgodna (versions.txt + colors.tsv:117 + ref/x_arc_partial.rgba, różnice rasteryzacji/parsowania koloru w Chromium 159). Żadnej receptury nie uznaję za zgodną, bo pin przeglądarki (chromium-1194) nie jest dostępny; nie ma receptury „nie uruchomiona”, bo każda uruchomiła się do końca.
K2: spełnione – fixtures nie zmieniane; różnice opisane powyżej jako wynik wersji przeglądarki (Chromium 159 / Playwright 1.63.0 zamiast 141 / 1.56.1).
K3: git diff --check 6ee5349a65 a9a0c318e3 → rc=0 (wynik evaluatora r1, potwierdzony w obronie r1; po commicie obrony wynik `git diff --check 6ee5349a65 HEAD` w 12-obrona-r1.md).

BLOKADY:
- Brak chromium-1194 w /opt/pw-browsers (pin). Zielony wynik receptur wymaga zainstalowania przeglądarki pinowanej (chromium-1194 / playwright 1.56.1) albo decyzji właściciela o akceptacji Chromium 159 / Playwright 1.63.0 jako nowego pinu. Instalacja (playwright install) jest poza zakresem tego tematu i nie była wykonana.
- Nie uruchamiano natywnej aplikacji Tauri, nie robiono npm run build/dev w gra/, nie instalowano node_modules frontendu (nie było potrzeby).

RUNDY: 1/10 (ten raport). Po 10 rundach LIMIT — nie dotyczy.

NASTĘPNY KROK: decyzja właściciela (poza zakresem operatora): (1) zainstalować chromium-1194 zgodnie z pinem, po czym ponownie uruchomić driver albo tools/fixtures-repro.mjs; albo (2) zmienić pin receptur BROWSER na Chromium 159 / Playwright 1.63.0 (zmiana progu i pinu — wymaga osobnej decyzji). Po wyborze: Evaluator i Final Control na tym samym ID.

DEPLOY/PUSH: NIE WYKONANO
