STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
RUNDA: 4/10 (Final Control)

ZMIANY/COMMIT: stan 489f250ee2ab551033e32979d8073e65a87ad258 (claude-wip/d5-fix-browser), baza 641d0eda3d26824f9006fe7b95e012e5b2e7188f jest przodkiem HEAD. Zakres diffu (11 plików) mieści się w allowliście: .github/workflows/tools-testy.yml, tools/fixtures-generatory.mjs (+test), tools/fixtures-repro.mjs (+test), katalog runu R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231. Brak zmian w gra/, rust-port/, web-pins.tsv, WERSJE.md, innych workflow. `git diff --check` czysty. Brak commitów przez FC; worktree /tmp/claude-0/s/978716030049/scratchpad/fc-URES-BROWSER-CI-20261231-r4 użyty do pomiarów i usunięty (git status czysty przed usunięciem).

TESTY (pomiary na 489f250):
- `node --test tools/*.test.mjs`: 666 testów, 666 pass, 0 fail (18 plików).
- `node --test tools/fixtures-generatory.test.mjs tools/fixtures-repro.test.mjs`: 32/32 pass.
- `actionlint .github/workflows/tools-testy.yml`: rc=0.
- `node tools/i18n/check-new-code-en.mjs --base 641d0eda... --head HEAD --mode error`: 0 trafień, 638 dodanych linii w 5 plikach.
- Lokalny przebieg strażnika `node tools/fixtures-generatory.mjs` bez PLAYWRIGHT_BROWSERS_PATH: rc=1. Inwentarz 58 skryptów (38 generatorów, 20 helperów), 4 CI ok, 15 LOCAL + 7 REPIN ok (21 receptur, bajt w bajt), 5 receptur BROWSER FAIL z powodu braku chromium-1194 (czerwono, nie zielono), komunikat "PLAYWRIGHT_BROWSERS_PATH is not set", 7 OPEN wypisanych z powodami, "BROWSER: 5 reproduced, 7 open". Czas 158 s.
- Niezależny pomiar zarzutu 1 (node v22.24.0, toUpperCase wszystkich punktów kodowych vs rust-port/renderer/tests/fixtures/text/upper.tsv): committed 1552 wierszy, wygenerowane 1580, tylko-wygenerowane 28 (a7cf a7d3 a7d5 16ebb...16ed3), tylko-w-committed 0, różnice wartości 0.
- Mutacje (na prawdziwych danych, bez zmian w repo): exclusionProblems z listą bez jednego wpisu = 1 problem; z dopisanym nieistniejącym kodem 1234 = 1 problem; z dodatkową niewymienioną różnicą = 1 problem; prawdziwa lista = []. versionProblems dla UA z HeadlessChrome/140.0.7339.16 = czerwono; maskVersionLines maskuje tylko token wersji, zmiana poza tokenem (Safari2) zostaje porównywana.
- Testy jednostkowe mutacji w tools/fixtures-repro.test.mjs i fixtures-generatory.test.mjs (wymienione w pliku) są zielone.

KRYTERIA KOŃCA (K1): tabela pomiarów

| Kryterium (źródło) | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 spis 12 generatorów i wymagań z INVENTORY (dispatch) | `grep -c "klass: 'BROWSER'" tools/fixtures-generatory.mjs` = 12; wpisy z powodem i plikiem; guard: "BROWSER: 5 reproduced, 7 open" | spełnione |
| K2 krok CI instaluje pin Playwright 1.56.1/Chromium i uruchamia generatory (dispatch) | tools-testy.yml:176-215: npm install playwright@1.56.1, install chromium, test -d chromium-1194, node tools/fixtures-generatory.mjs; actionlint rc=0 | spełnione (kod); wykonanie w CI niemierzalne lokalnie, patrz sekcja NIEMIERZALNE |
| K2 brak przeglądarki = czerwono (dispatch) | lokalny przebieg bez przeglądarki: rc=1, 5 błędów receptur BROWSER, błąd preflight | spełnione |
| K2 fixtures D1 tylko do odczytu (dispatch) | strażnik hashuje drzewo przed i po (snapshotTree/changedKeys); git status czysty po lokalnym przebiegu | spełnione |
| K3 brak playwright install lokalnie (dispatch) | nie uruchomiono playwright install ani npm ci; przeglądarki nie instalowano | spełnione |
| K4 test strażnika, mutacja (dispatch) | 32/32 testy fixtures, mutacje powyżej | spełnione |
| K4 actionlint (dispatch) | rc=0 | spełnione |
| K4 node --test tools (dispatch) | 666/666 | spełnione |
| K4 KOD-EN (dispatch) | 0 trafień | spełnione |
| K4 git diff --check (dispatch) | czysto | spełnione |
| K4 czas kroku oszacowany (dispatch) | tools-testy.yml:152-155 estymata 9-12 min, oznaczona "NOT MEASURED", limit 15 min (linia 160) | spełnione (szacunek jawnie oznaczony) |
| r2: /opt przez dowiązania, bez zmiany skryptów D1 (dopisek r2) | tools-testy.yml:200-209 (ln -sfn do /opt, bez zmiany skryptów); playwright-deps.sh nietknięty | spełnione |
| r2: piny płytkim fetch jak w poz. 83 (dopisek r2) | tools/fixtures-repro.mjs:316-330 fetchPins: fetch --depth=1 po SHA | spełnione |
| r2: 12 generatorów w strażniku (dopisek r2) | zawężone przez r4 (d): 5 receptur + 7 OPEN, lista OPEN wypisana | spełnione (zakres r4 nadrzędny) |
| r2: job nie czerwony po scaleniu z powodu braku kroku (dopisek r2) | krok istnieje; wynik CI niemierzalny lokalnie | NIEMIERZALNE lokalnie, patrz sekcja NIEMIERZALNE |
| r3 (a)(b): sudo i /opt dozwolone w jobie (dopisek r3) | tools-testy.yml:199-209 | spełnione |
| r3 (c): gotowe do pierwszego przebiegu, actionlint, PASS-WITH-NOTES (dopisek r3) | actionlint rc=0; uwagi w tej sekcji | spełnione |
| r4 (a) wiersze node/chromium maskowane jawną listą (plik+pole), MANIFEST po maskowaniu (dopisek r4) | fixtures-repro.mjs:59-65 VERSION_FIELDS; maskManifest w runRecipe | spełnione |
| r4 (b) porównanie rekurencyjne, ref/ też, zbiór plików równy (dopisek r4) | listFiles rekurencyjne (fixtures-repro.mjs:389); outputs 'ref/' w 5 recepturach; "output set differs" | spełnione (kod) |
| r4 (c) piny edb8fb56 i 86d510c66 płytkim fetch, bez zmian web-pins.tsv (dopisek r4) | web-pins.tsv nie w diffie; PIN_NAMES.manifest=edb8fb56; newgame=86d510c66 tylko w REPIN | spełnione |
| r4 (d) generator bez receptury = OPEN z powodem, nie kod 2, job zielony dla receptur (dopisek r4) | main() nie dodaje OPEN do problems; wypisane 7 OPEN; kod 2 tylko przy NOT CHECKED | spełnione (kod); zielony job niemierzalny lokalnie |
| r4 zakres: 5 receptur (labels, raster, text, textmix, image) z testem na podstawionym programie i mutacją (dopisek r4) | 5 recipes w RECIPES z layout 'fixtures'; testy 'substituted generator' i 'mutation' zielone | spełnione |
| r4 pozostałe 7 BROWSER spisane jako otwarte (dopisek r4) | OPEN: atlas/gen.sh, atlas/gen.ts, atlas/gen_gl.mjs, cityoverlay/gen.mjs, cityoverlay/gen.ts, overlay/gen.mjs, overlay/gen.ts | spełnione |

NIEMIERZALNE (lokalnie, z powodu braku runnera GitHub i Chromium 141):
1. Zielony przebieg jobu fixtures-generatory w CI oraz bajt-w-bajt zgodność 5 receptur przeglądarkowych z Chromium 141 (pierwszy przebieg CI).
2. Rzeczywisty czas kroku w CI (estymata 9-12 min, limit 15 min).
3. Zgodność 28 punktów upper.tsv na wersji node 22.22.0, z której pochodzi nagłówek committed. Zmierzono tylko na v22.24.0 (dostępna lokalnie). Dopisek kodu (linie 66-72) mówi o pomiarze operatora na v22.22.0, nieweryfikowanym tutaj.

ZARZUTY (rozstrzygnięcie per numer):
1. NAPRAW. Opcja (a) wdrożona: UPPER_EXCLUDED (fixtures-repro.mjs:73), textExclusions (:281), exclusionProblems, withoutKeys. Niezależnie zmierzone: 28 różnic wyłącznie po stronie wygenerowanej, zbiór równy liście. Test "text exclusion" zielony.
2. NAPRAW. VERSION_FIELDS (fixtures-repro.mjs:63) ua: maskowany tylko token, zakres /^141\./ sprawdzany, reszta linii porównywana. Mutacja 140 = czerwono, zmiana poza tokenem = czerwono.
3. NAPRAW. Komentarz joba (tools-testy.yml:152-160) mówi o timeout-minutes 15. Brak "10 min" w pliku (grep).
4. NAPRAW. Szacunek czasu w komentarzu joba (tools-testy.yml:152-158), oznaczony jako nieskierowany pomiar.
5. NAPRAW. Nazwy kroków po angielsku (tools-testy.yml:181, :200). Skan KOD-EN: 0 trafień.
6. NAPRAW. npm install tylko playwright@1.56.1 (tools-testy.yml:192), uzasadnienie w komentarzu (:190-191). Potwierdzone: pięć gen.mjs przeglądarkowych importuje playwright przez createRequire; labels bierze three z THREE_DIR; esbuild w recepturach to {ref}/node_modules/.bin/esbuild.
7. ODDAL. Uwaga informacyjna, nie wada. Potwierdzone: receptury BROWSER używają edb8fb56 (labels, text, image) lub nie mają pinu (raster, textmix); 86d510c6 tylko w recepturach REPIN. Bez zmiany kodu.

USTALENIA DO NAPRAWY PRZED INTEGRACJĄ: brak.

UWAGI (PASS-WITH-NOTES, nie wymagają poprawki przed integracją):
- Pięć receptur BROWSER jest zweryfikowanych tylko przez podstawiony program i mutacje; prawdziwa zgodność z Chromium 141 wymaga pierwszego przebiegu CI (wskazane przez dział w dopisku r3).
- Lista 28 punktów jest zależna od ICU wersji Node 22.x; setup-node node-version: 22 jest płynny. Odchylenie w runnerze daje czerwień (exclusionProblems), nie zielony wynik. Zgodne z zamierzeniem, ale warto obserwować pierwszy przebieg.
- Zaleca się w pierwszym przebiegu CI odnotować czas kroku i uzupełnić szacunek.

RUNDY: 4/10. Dalszy obieg: integracja orkiestratora (nie FC) po decyzji działu.
NASTĘPNY KROK: integracja orkiestratora po decyzji właściciela; pierwszy przebieg CI jobu fixtures-generatory (dział) mierzy punkty z sekcji NIEMIERZALNE.
DEPLOY/PUSH: NIE WYKONANO
