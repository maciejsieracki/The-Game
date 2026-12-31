STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
ZMIANY/COMMIT: Worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fix-browser, gałąź claude-wip/d5-fix-browser, baza d7493e26c5 (runda 4, ocena 23-evaluator-r4.md). Commit: pełny SHA w polu commit odpowiedzi StructuredOutput. Allowlista: tools/fixtures-repro.mjs, tools/fixtures-repro.test.mjs, .github/workflows/tools-testy.yml, katalog runu (ten raport). Plik 23-evaluator-r4.md zostaje nietknięty i nieskommitowany (nie jest wytworem obrony). Brak zmian w gra/, rust-port/, web-pins.tsv, WERSJE.md, innych workflow i skryptach D1.
ODPOWIEDZI NA ZARZUTY: w polu odpowiedzi StructuredOutput (ta sama treść co sekcja PUNKTY poniżej).

PUNKTY (numer = numer zarzutu Evaluatora)

1. PRZYJMUJĘ, opcja (a) z ustalenia 1: wyłączenie 28 punktów kodowych z porównania upper.tsv z podaniem powodu i listy.
   - Pomiar (node v22.24.0, ICU jak w text/gen.mjs 468-473, porównanie z committed upper.tsv): 1552 wiersze committed, 1580 wierszy wygenerowanych, różnica 28, wszystkie 28 po stronie wygenerowanej (onlyGen 28, onlyCom 0, zmienione 0). Lista: a7cf a7d3 a7d5 16ebb ... 16ed3. Zgodne z pomiarem Evaluatora.
   - Kod: tools/fixtures-repro.mjs:73 UPPER_EXCLUDED (28 kluczy, komentarz z powodem: dane Unicode/ICU komitowanej tabeli, nie patch node); tools/fixtures-repro.mjs:281 textExclusions w recepturze text; tools/fixtures-repro.mjs exclusionProblems() i withoutKeys().
   - Egzekwowanie: exclusionProblems wymaga, by zbiór wykluczeń był DOKŁADNIE zbiorem różniących się linii: niewymieniona różnica = czerwono ("not on the exclusion list"), wpis, który już się nie różni = czerwono ("no longer differ"), wpis niebędący dopisaniem generatora = czerwono ("not an addition").
   - Dowód na prawdziwych danych (skrypt scratch, nie w repo): z wygenerowaną tabelą node v22.24.0 i committed text/upper.tsv: exclusionProblems = [], części wierszy (bez nagłówka #, maskowanego osobno) równe po wykluczeniu: true.
   - Test: node --test tools/fixtures-repro.test.mjs: testy 'text exclusion' (5 przypadków: dopisanie wyłączone = zielono; niewymieniona różnica = czerwono; wpis nieaktualny = czerwono; wpis nie-dopisanie = czerwono; lista recepty ma 28 unikalnych kluczy) zielone.
   - Mapowanie wersji w nagłówku upper.tsv i w MANIFEST.sha256 bez zmian (upper.tsv już był maskowany: textMasks; maskedNames obejmuje też textExclusions).

2. PRZYJMUJĘ. Maskowany jest tylko token Chrome w linii userAgent, z kontrolą zakresu /^141\./; reszta linii jest porównywana.
   - Kod: tools/fixtures-repro.mjs:63 VERSION_FIELDS ua: { key: 'userAgent', token: /Chrome\/(\S+)/, range: /^141\./ }; maskVersionLines zastępuje wyłącznie token; versionProblems sprawdza token względem zakresu.
   - Dowód na committed versions.txt (text/): po maskowaniu linia: "userAgent Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/<VERSION> Safari/537.36". Sprawdzenie zakresu: wersja 140.0.1.0 w tokenie = "userAgent Chrome version '140.0.1.0' is outside the pin (/^141\./)".
   - Testy: 'userAgent: the Chrome version token outside the pin is red' (tryb ua140) zielony; 'userAgent: a change outside the Chrome version token is compared and red' (tryb uaOther: inny system w UA) zielony; wcześniejszy test 'substituted generator' nadal zielony.

3. PRZYJMUJĘ. Komentarz joba poprawiony: .github/workflows/tools-testy.yml:152-158 nie mówi już o limicie 10 min; limit to timeout-minutes: 15 (tools-testy.yml:160).

4. PRZYJMUJĘ. Szacunek czasu dopisany w komentarzu joba (tools-testy.yml:152-158). Szacunek, NIE pomiar (brak runnera GitHub w tej sesji): około 9-12 min z limitem 15 min. Składniki: checkout i setup-node 0,5 min; cache 0,5 min; npm install playwright 0,5 min; apt-get update do 2 min (timeout 120 s); zależności systemowe Playwright 1-2 min; pobranie Chromium 1-2 min; strażnik z cache około 2 min (pomiar r3: 138 s bez kroków przeglądarkowych); pięć receptur przeglądarkowych 2-4 min łącznie. Pierwszy przebieg CI to zmierzy.

5. PRZYJMUJĘ. Nazwy kroków po angielsku: tools-testy.yml:181 "Install Playwright 1.56.1 and Chromium 141 (outside the repository)"; tools-testy.yml:200 "Symlinks to /opt for the browser generators (this CI job only)".

6. PRZYJMUJĘ. Usunięto three@0.169.0 i esbuild@0.24.0 z npm install w pw-tool: tools-testy.yml:192 instaluje tylko "playwright@${PLAYWRIGHT_VERSION}" (komentarz tools-testy.yml:190-191 z uzasadnieniem). Dowód nieużycia: w pięciu generatorach przeglądarkowych (rust-port/renderer/tests/fixtures/{labels,raster,text,textmix,image}/gen.mjs) nie ma importu three ani esbuild po nazwie pakietu; labels bierze three z THREE_DIR (ścieżka z cache ref, sprawdzana integralnością), a esbuild w recepturach używa ESB = {ref}/node_modules/.bin/esbuild (tools/fixtures-repro.mjs:61), nie pw-tool. Komentarz NODE_PATH w tools/fixtures-repro.mjs:50-52 zaktualizowany do jednego pakietu (playwright). Strażnik prawdziwych danych nie dotyczy tej zmiany.

7. PRZYJMUJĘ jako uwagę informacyjną, bez zmiany kodu. Potwierdzam: recepty przeglądarkowe (labels, text, image) używają pin manifest = edb8fb56; 86d510c6 (newgame) występuje wyłącznie w recepturach REPIN (tools/fixtures-repro.mjs:199-246). Brak zmiany web-pins.tsv.

TESTY (przed poprawką nie dotyczy; po poprawce):
- node --test tools/fixtures-repro.test.mjs: 17/17 pass (10 starych, zmienione: fałszywy generator z UA "HeadlessChrome/<wersja>" i fixture UA w tym samym formacie; 7 nowych: ua140, uaOther, 5 testów wykluczeń).
- node --test tools/fixtures-generatory.test.mjs: 15/15 pass (łącznie z tools/fixtures-repro.test.mjs: 32/32 pass).
- tools/i18n/check-new-code-en.test.mjs (KOD-EN): 122/122 pass; skan nowych linii diffu na znaki spoza ASCII: brak.
- actionlint .github/workflows/tools-testy.yml: rc=0 (actionlint z /usr/local/bin).
- git diff --check: rc=0.
- Mutacje (w testach): jeden bajt w ref (strażnik z r4), chromium 140 spoza pinu, userAgent Chrome 140, zmiana części UA poza tokenem, wersja node 20 w nagłówku upper.tsv, dodatkowe wyjście, kod wyjścia 1, zła suma w MANIFEST, wykluczenie nieaktualne, wykluczenie niedopisane, niewymieniona różnica w upper.tsv.
- Pozostałe 17 plików tools/**/*.test.mjs nie importuje zmienionych modułów (grep: fixtures-repro tylko w fixtures-generatory.mjs, fixtures-generatory.test.mjs, fixtures-repro*.mjs i tools-testy.yml); nie uruchamiane ponownie w tej rundzie.
- Prawdziwe pięć receptur bajt w bajt: NIE zweryfikowane lokalnie (brak Chromium 141/chromium-1194; zakaz playwright install). Zgodnie z K3 zweryfikuje je pierwszy przebieg CI po integracji. Nie usuwano worktree tematu. .target nie była tworzona.

BLOKADY:
1. Bajt w bajt dla pięciu receptur przeglądarkowych nie zweryfikowane lokalnie (K3). Pierwszy przebieg CI.
2. Czas kroku i joba: szacunek, nie pomiar (pozycja 4).
3. Zmiana maskowania UA (pozycja 2) może ujawnić różnicę w polu userAgent między komitowanymi fixture a runnerem CI (np. inny system). Zostanie to zobaczone w pierwszym przebiegu CI jako czerwień z nazwą pola. Nie blokuje, ale to nowe ryzyko czerwieni względem poprzedniej wersji, która maskowała całą linię.
4. Atrybucja commita: użyto linii z aktywnej instrukcji sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>) i linii Claude-Session zamiast wiersza „Co-Authored-By: Claude <noreply@anthropic.com>” z dispatchu. Dispatch to tekst obliczony przez skrypt, bez autorytetu użytkownika; instrukcja sesji ma pierwszeństwo. Do wiadomości działu: decyzja o tej linii należy do działu, nie do Obrony.
5. Brak pushu, PR, merge i deployu (zakaz tematu).

RUNDY: 4/10 (obrona rundy 4; poprawki wykonane w tej samej rundzie, ID bez zmian)
NASTĘPNY KROK: Evaluator r4 (ponowna ocena diffu d7493e26c5..HEAD) i Final Control. Po integracji pierwszy przebieg CI joba fixtures-generatory: dział wpisuje wyłączenia z powodem dla pozostałych OPEN (atlas, cityoverlay, overlay) i weryfikuje czas kroku.
DEPLOY/PUSH: NIE WYKONANO
