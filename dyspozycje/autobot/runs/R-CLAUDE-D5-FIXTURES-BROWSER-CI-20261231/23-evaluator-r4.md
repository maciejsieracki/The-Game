STATUS: FAIL
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
ZMIANY/COMMIT: Oceniany commit d7493e26c50e813aa28c88b98ef2f8651e4c7548 (gałąź claude-wip/d5-fix-browser). Ewaluator nic nie zmienił i nie commitował. Diff względem bazy 641d0eda3d26824f9006fe7b95e012e5b2e7188f (10 plików, +663/-30) mieści się w allowliście: .github/workflows/tools-testy.yml; tools/fixtures-generatory.mjs; tools/fixtures-generatory.test.mjs; tools/fixtures-repro.mjs; tools/fixtures-repro.test.mjs (nowy); katalog runu (00-dispatch, 10/14/18/22-operator). Brak zmian w gra/, rust-port/, web-pins.tsv, WERSJE.md, innych workflow. Brak nowych polskich diakrytyków w dodanych liniach kodu i komentarzy (sprawdzone skanem diffu tools/ i .github/).
TESTY:
- Świeży worktree (detached d7493e26c5), usunięty po ocenie.
- node --test każdego z 19 plików tools/**/*.test.mjs osobno (jak job tools-testy): 19/19 zielone. Plik fixtures-generatory.test.mjs: 15 testów; fixtures-repro.test.mjs: 10 testów (zgodne z raportem operatora).
- actionlint .github/workflows/tools-testy.yml: rc=0. git diff --check bazy..HEAD: rc=0.
- Pomiar własny, KLUCZOWY (node v22.24.0, ICU 78.3, Unicode 17.0; to samo JS toUpperCase, którego używa generator text/gen.mjs linie 468-473): porównanie committed text/upper.tsv z wynikiem toUpperCase dla wszystkich punktów kodowych: 1552 wiersze committed, 0 niezgodności w wierszach, ALE 28 punktów kodowych, które dziś zmieniają wielkość liter, nie ma w committed upper.tsv (np. a7cf, 16ebb). Generator zapisuje je do wyjścia, więc bajty treści upper.tsv różnią się od committed. Maska wersji (textMasks, tylko nagłówek "; node vX") tego nie obejmuje. Potwierdza to pomiar operatora (22-operator-r4.md, BLOKADY 2).
- Próba przebiegu prawdziwych receptur bajt w bajt: niewykonalna lokalnie (brak Chromium 141/chromium-1194, zakaz playwright install); zgodnie z K3. Nie zweryfikowano labels, raster, textmix, image bajt w bajt.
- Brak pomiaru czasu: K4 wymaga "czas kroku oszacowany"; raport operatora podaje jedynie jakościowy szacunek bez liczby (patrz ustalenie 4).
- Ścieżka /opt i NODE_PATH przeanalizowana w kodzie: labels/text/image używają git show edb8fb56 w katalogu pina (runIn 'pin', W/pins to repo z płytkim fetch), raster/textmix bez pinu; ścieżka assets (root/../../assets = rust-port/renderer/assets) poprawna; createRequire z NODE_PATH działa dla textmix i labels (THREE_DIR dla labels).
BLOKADY:
1. Receptura text: upper.tsv przewidywalnie czerwona w CI (patrz ustalenie 1). Narusza dopisek r4 (d): job ma być zielony dla generatorów z recepturą.
2. Pięć receptur BROWSER nie zweryfikowane bajt w bajt lokalnie (K3 to dopuszcza; potwierdzi pierwszy przebieg CI po scaleniu, osobna autoryzacja).
RUNDY: 4/10 (ocena rundy 4; wynik FAIL wraca do Operatora z tym samym ID)
NASTĘPNY KROK: Operator r5 usuwa czerwień receptury text przed przebiegiem CI (ustalenie 1), reszta ustaleń wg priorytetu; następnie Evaluator r5 i Final Control. Pierwszy przebieg CI joba fixtures-generatory dopiero po integracji (osobna autoryzacja).
DEPLOY/PUSH: NIE WYKONANO

ANALIZA

Ustalenia (numerowane, od najważniejszego):

1. tools/fixtures-repro.mjs:254-261 (receptura text, textMasks) oraz tools/fixtures-repro.mjs:52-58 (VERSION_FIELDS): dopisek r4 (d) wymaga zielonego joba dla generatorów z recepturą, a receptura text jest czerwona już przy obecnym node 22.x. Oczekiwana poprawka (wybór działu, w allowliście): (a) wyłączyć 28 punktów kodowych zmienionych przez ICU z porównania upper.tsv z podaniem powodu i listy (mierzone: node v22.24.0, ICU 78.3, Unicode 17.0 vs committed), albo (b) przypiąć node w jobie fixtures-generatory do wersji dającej committed bajty (wymaga potwierdzenia pomiarem; zmiana setup-node w .github/workflows/tools-testy.yml), albo (c) wyłączyć upper.tsv z outputs receptury z powodem. Opcja (a) jest najmniej inwazyjna. Samo "zostaje do decyzji działu po pierwszym przebiegu" nie spełnia dopisku r4 (d).

2. tools/fixtures-repro.mjs:58 (versions.txt, keys ['node','chromium','userAgent']): pole userAgent jest maskowane w całości i nie ma dla niego kontroli zakresu, więc wersja Chromium w linii userAgent nie jest sprawdzana względem pinu (sprawdzana jest tylko linia chromium). Oczekiwana poprawka: maskować tylko token wersji w userAgent (np. HeadlessChrome/<VERSION>) i sprawdzać go regułą /^141\./, albo dopisać test na zmianę userAgent. Ryzyko niskie.

3. .github/workflows/tools-testy.yml:152 (komentarz "10 min is the limit for this job") jest nieaktualny: job ma timeout-minutes: 15 (linia 156). Oczekiwana poprawka: zaktualizować komentarz i dopisać oszacowanie czasu przebiegów przeglądarkowych (K4). Nit.

4. K4 wymaga "czas kroku oszacowany": w raporcie operatora brak liczby. Job dodaje pobranie Chromium, apt (do 120 s na update), npm install i pięć przebiegów przeglądarkowych przy limicie 15 min. Oczekiwana poprawka: liczbowy szacunek (na podstawie pomiaru r3 138 s i kroków dodanych w r4) w raporcie albo w komentarzu joba. Ryzyko przekroczenia limitu nieoszacowane.

5. .github/workflows/tools-testy.yml:177, 194 (nazwy kroków po polsku: "Instalacja Playwright 1.56.1 i Chromium 141 (poza repo)", "Dowiazania /opt dla generatorow przegladarkowych (tylko job CI)"): brak diakrytyków, więc skan KOD-EN ich nie łapie, ale reguła "komentarze po angielsku" z dispatchu sugeruje angielskie nazwy. Nit.

6. .github/workflows/tools-testy.yml:184 (npm install "three@0.169.0" "esbuild@0.24.0" w pw-tool): te pakiety nie są przypięte integralnością (prepareRef sprawdza integrity tylko w cache ref). Generatory r4 nie importują three spoza THREE_DIR (labels) ani esbuild, więc to zależność nieużyta. Oczekiwana poprawka: usunąć three i esbuild z instalacji pw-tool albo dodać komentarz, czemu są potrzebne. Nit.

7. Dopisek (c) r4 wymienia piny edb8fb56 i 86d510c66; receptury przeglądarkowe używają tylko edb8fb56 (newgame nie jest potrzebny). Zgodne z kodem, zanotowane jako uwaga, nie wada.

Ocena kryteriów z dispatchu:
- K1 (spis 12 BROWSER z wymaganiami): spełnione, test 46 i 67 zielone.
- K2 (krok CI z pinem Playwright/Chromium, D1 tylko do odczytu, brak przeglądarki = czerwono): kod spełnia (checkBrowserPrereqs, PLAYWRIGHT_BROWSERS_PATH w jobie, test 73). Pierwszy przebieg CI nieweryfikowalny lokalnie.
- K3 (bez playwright install lokalnie, pomiar orientacyjny oznaczony): raport operatora uczciwy; pomiar orientacyjny nie jest traktowany jako dowód.
- K4 (testy, mutacje, actionlint, node --test tools, KOD-EN, diff --check, czas): testy, mutacje (test 115, 121, 127, 133, 143, 155), actionlint i diff --check zielone; czas nieoszacowany liczbowo (ustalenie 4); KOD-EN bez diakrytyków.
- Dopisek r4 (a) maskowanie list pól: spełnione; (b) rekurencja i równość zbioru: spełnione w kodzie (listFiles, expandOutputs); (c) płytki fetch: spełnione; (d) OPEN nie daje kodu 2 i job zielony dla receptur: NIESPEŁNIONE dla text (ustalenie 1).
- Mutacje z raportu operatora zweryfikowane przez uruchomione testy (test 115 jeden bajt ref, 121 playwright odsłonięty, 127 chromium 140, 133 node 20 w upper.tsv, 143 dodatkowy plik, 155 zła suma MANIFEST).

Stan do decyzji działu (nie blokuje tego raportu): czy opcja (a), (b) czy (c) z ustalenia 1; pozostałe 7 generatorów OPEN jest zgodne z decyzją (d).
