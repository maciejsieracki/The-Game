STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
ZMIANY/COMMIT: Worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fix-browser, gałąź claude-wip/d5-fix-browser (baza: commit 0114f75675, instrukcja r4). Commit: patrz pole commit w StructuredOutput. Allowlista tematu: tools/fixtures-*.mjs i testy, .github/workflows/tools-testy.yml, katalog runu. Zmienione pliki:
- tools/fixtures-repro.mjs: pięć receptur BROWSER (labels, raster, text, textmix, image) z layout "fixtures" (generator uruchamiany w scratch-kopii katalogu fixtures, assets dowiązane do repo, wyjścia zapisywane w scratch); wyjścia z końcowym "/" (ref/, input/) porównywane rekurencyjnie, zbiór plików równy; pola versionFields (versions.txt: node, chromium, userAgent maskowane, wartości sprawdzane względem pinu node 22.x i chromium 141.x; playwright NIE maskowany) i textMasks (nagłówek upper.tsv: "; node vX" maskowany z kontrolą zakresu); MANIFEST.sha256 porównywany po maskowaniu linii plików maskowanych; NODE_PATH jako jeden katalog (domyślnie /opt/node22/lib/node_modules, nadpisywalny FIXTURES_BROWSER_NODE_PATH; textmix buduje ścieżkę require z NODE_PATH); kroki labels/text/image działają w katalogu pina (runIn 'pin', git show w repozytorium pina pobranym płytko).
- tools/fixtures-generatory.mjs: klasa BROWSER z receptą nie jest już błędem pokrycia; siedem BROWSER bez receptury wypisane jako OPEN z powodem; usunięty bezwarunkowy kod 2 (NOT CHECKED) dla BROWSER; kod 2 tylko przy niedostępnym pinie/zależności receptury; brak pinu przeglądarki (PLAYWRIGHT_BROWSERS_PATH) nadal czerwono (K2).
- tools/fixtures-repro.test.mjs (nowy): 10 testów na podstawionym generatorze (patrz TESTY).
- .github/workflows/tools-testy.yml: tylko komentarze job fixtures-generatory (bez zmiany kroków; kroki instalacji, dowiązań /opt i uruchomienia z r3 zostają).
- dyspozycje/autobot/runs/R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231/22-operator-r4.md (ten raport).
Nie zmieniono: gra/, rust-port/ (poza odczytem fixtures), web-pins.tsv, WERSJE.md, inne workflow, rust-port/renderer/tests/fixtures/*/gen.mjs i danych wyjściowych.
Dopisek r4 (a)-(d) wykonany: (a) wersje maskowane listą pól i sprawdzane względem pinu; MANIFEST po maskowaniu; (b) porównanie rekurencyjne (ref/, input/); (c) piny edb8fb56 pobierane płytkim fetch w jobie jak receptury REPIN, bez zmian web-pins.tsv; (d) generatory bez receptury (OPEN) nie dają kodu 2.
Pokrycie: labels (pin edb8fb56, kopia golden.tsv jako wejście), raster (bez pinu), text (pin edb8fb56, textMask upper.tsv), textmix (bez pinu), image (pin edb8fb56, wyjście input/).
OPEN (7, bez receptury, z powodem w INVENTORY): atlas/gen.sh, atlas/gen.ts, atlas/gen_gl.mjs, cityoverlay/gen.mjs, cityoverlay/gen.ts, overlay/gen.mjs, overlay/gen.ts.
TESTY:
- node --test tools/fixtures-generatory.test.mjs: 15/15 pass (testy bez zmian; test 15 rekonstruuje kamerę z pinu, więc pobieranie pinów działa tu).
- node --test tools/fixtures-repro.test.mjs: 10/10 pass. Podstawiony generator (FAKE_GEN, bez przeglądarki) przechodzi przez tę samą ścieżkę: zielony przy maskowanych wersjach node i chromium; mutacje: jeden bajt w ref/a.rgba -> czerwono z nazwą pliku; odsłonięta linia playwright -> czerwono; chromium 140 spoza pinu -> czerwono "outside the pin"; dodatkowy plik wyjściowy -> "output set differs"; generator kończy się kodem 1 -> "step failed" z komunikatem; zła suma sha ref w MANIFEST -> czerwono; wersja node 20 w nagłówku upper.tsv (textMask) -> czerwono "outside the pin"; recepta BROWSER bez layout fixtures -> czerwono w pokryciu.
- Wszystkie 19 plików tools/**/*.test.mjs, każdy osobnym node --test (jak job tools-testy): 19/19 pass.
- tools/i18n/check-new-code-en.test.mjs (KOD-EN): 122/122 pass. Komentarze nowego kodu po angielsku.
- actionlint .github/workflows/tools-testy.yml: rc=0 (actionlint 1.7.12). git diff --check: rc=0.
- Test na podstawionej przeglądarce/skrypcie: patrz wyżej (FAKE_GEN). Pięć prawdziwych receptur NIE zostało zweryfikowane bajt w bajt (wymaga Chromium 141 z chromium-1194; zakaz playwright install).
- POMIAR ORIENTACYJNY, NIE DOWÓD (lokalnie: /opt/node22 z playwright 1.63.0, przeglądarka Chrome 159 / chromium z /opt/pw-browsers; wyjścia tylko w scratch, repo nietknięte). Trzy skrypty uruchomione przez runner (runReproduction only=[...]):
  * labels, image, textmix: zbiór wyjść zgodny co do pliku, generatory przeszły do końca, poza liniami wersji wszystkie bajty zgodne z committed (orientacyjnie). Różnica playwright 1.63.0 vs 1.56.1 w versions.txt jest oczekiwana (nie maskujemy playwright).
  * raster: zbiór zgodny; różnią się piksele ref/x_arc_partial.rgba i colors.tsv (oraz MANIFEST przez nie). Przyczyna prawdopodobnie inna wersja Chromium; nie jest dowodem.
  * text: zbiór zgodny; nagłówek upper.tsv po maskowaniu zgodny; CIAŁO upper.tsv różni się w 28 punktach kodowych (np. a7cf: committed brak wpisu, lokalnie a7cf->a7ce; 16ebb: committed brak, lokalnie ->16ea0). Lokalne Node v22.22.0 ma ICU 78.3; committed nagłówek podaje też v22.22.0, więc różnica to dane Unicode/ICU, której maska wersji nie obejmuje. Generator nie jest zmieniany (poza zakresem).
  * Ten sam uruchomiony przebieg: raster i text zgłaszają chromium 159 spoza pinu (kontrola zakresu działa, zgodnie z oczekiwaniem).
BLOKADY:
1. Bajt w bajt dla pięciu receptur nie jest zweryfikowany: brak Chromium 141 (chromium-1194) lokalnie; K3 to przyjmuje. Zweryfikuje to pierwszy przebieg CI.
2. PRZEWIDYWANA CZERWIEŃ w CI dla receptury text: upper.tsv (28 punktów kodowych, dane ICU, patrz TESTY). Nie wykluczono tego pliku po cichu: to decyzja działu po pierwszym przebiegu CI (wyłączyć upper.tsv z powodem i zmierzonym ICU albo zmienić generator/fixture poza tym tematem). Do decyzji działu.
3. Czas kroku i całego joba nie zmierzony (brak runnera GitHub); szacunek: instalacja Playwright i Chromium plus pięć przebiegów przeglądarkowych, do sprawdzenia przez pierwszy przebieg.
4. Brak pushu, PR i merge (zakaz tematu). Zadanie nie wymagało zmian w Rust ani w cargo; .target nie była tworzona.
5. Stopka commita: użyto atrybucji Haiku 5.5 z instrukcji sesji (Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com>) oraz linii Claude-Session; wiersz z dispatchu (Co-Authored-By: Claude <noreply@anthropic.com>) pominięto jako sprzeczny z instrukcją sesji.
RUNDY: 4/10
NASTĘPNY KROK: Evaluator i Final Control: przegląd diffu (allowlista, dopisek r4 (a)-(d), mutacje w tools/fixtures-repro.test.mjs). Po scaleniu do wip (osobna autoryzacja) pierwszy przebieg CI joba fixtures-generatory; dział wpisuje wyłączenia z powodem (przewidywane: text/upper.tsv) i decyduje o pozostałych siedmiu OPEN.
DEPLOY/PUSH: NIE WYKONANO
