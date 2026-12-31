STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
ZMIANY/COMMIT: stan oceniany 5d2c52b2e79a79e9342179fbc412ab97c6b4b6d0 (gałąź claude-wip/d5-fix-browser), baza 641d0eda3d26824f9006fe7b95e012e5b2e7188f (merge-base potwierdzony), baza rundy 5: 9d01e5aa3ff6558b491cc90e32ff2f1d797c764b. Zakres 641d0eda..HEAD: 15 plików, +1054/-33; wszystkie w allowlisty (tools/fixtures-*.mjs i testy, .github/workflows/tools-testy.yml, katalog runu). Zero ścieżek gra/ i rust-port/. Zakres rundy 5 (9d01e5aa..HEAD): tylko .github/workflows/tools-testy.yml (+6/-1 w kodzie joba) i pliki dyspozycji. git diff --check: czysto. Worktree oceny usunięty.
TESTY: (szczegóły w tabeli K1 poniżej)
BLOKADY: brak blokad w zakresie tematu. Niezmierzalne lokalnie: zielony przebieg joba fixtures-generatory na ubuntu-24.04 z Chromium 141 (potwierdza dział po pushu), czas kroku (szacunek w komentarzu workflow, nie pomiar).
RUNDY: 5/10
NASTĘPNY KROK: Dział po wypchnięciu (decyzja właściciela, poza tym etapem) uruchamia pierwszy przebieg CI joba fixtures-generatory i wpisuje wyłączenia generatorów, które nie dadzą bajtów zgodnych. Brak integracji i brak deployu w tym etapie.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty (wszystkie bez odpowiedzi autora, więc liczą się jako PRZYJMUJĘ, §3c pkt 2)

1. Brak ustaleń wymagających poprawki. Werdykt: ODDAL. Zarzut nie wskazuje wady; pomiary poniżej tego nie podważają.
2. Notatka o innych jobach Playwright na ubuntu-latest. Werdykt: ODDAL (poza zakresem r5, bez zmian). Sprawdzone: npm pack playwright-core@1.61.0 i @1.63.0 zawiera wpisy ubuntu26.04, ubuntu26.04-x64, ubuntu26.04-arm64. Lock gra/package-lock.json (linie 1412, 1426) ma playwright-core 1.61.0. rust-renderer.yml:195 ma runs-on ubuntu-latest. Teza operatora jest prawdziwa. Nie sprawdzałem ponownie linii frontend-v2.yml:87 (playwright@1.63.0 podany w zarzucie).
3. Pełny zestaw tools wymaga globu. Werdykt: ODDAL (teza prawdziwa). Zmierzone: node --test po wszystkich 19 plikach *.test.mjs w tools/ = 788 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo. Samo tools/*.test.mjs = 666 pass, 0 fail.
4. Potwierdzenie działania joba fixtures-generatory na ubuntu-24.04 wymaga pierwszego przebiegu CI po pushu. Werdykt: DO DECYZJI CZŁOWIEKA (dział). Zgodne z dopiskiem r3 (c). Lokalnie niezmierzalne bez Chromium 141; nie jest to wada kodu.

## Tabela kryteriów końca (K1 z dispatchu i dopisków r2–r5)

Mierzone na 5d2c52b2e79a79e9342179fbc412ab97c6b4b6d0.

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1 spis 12 generatorów BROWSER i ich wymagań (INVENTORY w tools/fixtures-generatory.mjs) | grep -c "klass: 'BROWSER'" = 12 (atlas gen.sh, atlas gen.ts, atlas gen_gl.mjs, cityoverlay gen.mjs/gen.ts, image, labels, overlay gen.mjs/gen.ts, raster, text, textmix); każdy z reason. node --test tools/fixtures-generatory.test.mjs: test "inventory lists all 38 generators and 20 helpers" pass; "K1: the 12 BROWSER generators are listed by file, each with a reason and a file on disk" pass; "K1: the browser pin is Playwright 1.56.1 with chromium-1194" pass | spełnione |
| K2 krok CI instaluje pin Playwright/Chromium i uruchamia generatory; D1 tylko do odczytu; brak przeglądarki = czerwono | tools-testy.yml, job fixtures-generatory: kroki "Install Playwright 1.56.1 and Chromium 141" (npm install playwright@1.56.1, playwright install chromium, test chromium-1194), dowiązania /opt, "Reproduce every fixture generator" = node tools/fixtures-generatory.mjs. Testy: "CI generators reproduce the committed fixtures byte for byte, tree unchanged" pass; "K2 preflight: no PLAYWRIGHT_BROWSERS_PATH ... is a problem (never green)" pass; "reproduction without the pin or the network is not checked, never green" pass | spełnione w kodzie; przebieg CI niezmierzony lokalnie |
| K3 lokalnie nie instalować przeglądarek przez playwright install | ls ~/.cache/ms-playwright: brak katalogu. grep "playwright install" w tools/ i tools-testy.yml: tylko "install chromium" w kroku CI. Ja nie uruchamiałem instalacji | spełnione |
| K4 test strażnika, mutacja | node --test tools/fixtures-generatory.test.mjs tools/fixtures-repro.test.mjs: 32/32 pass, w tym "mutation: one byte of a committed LOCAL output changed ... red", "mutation: one byte of a committed ref output is red", "mutation: a changed playwright line (not masked) is red", "mutation: a wrong sha of a ref file in the committed MANIFEST is red" | spełnione |
| K4 actionlint | actionlint .github/workflows/tools-testy.yml: rc=0, bez wyjścia | spełnione |
| K4 node --test tools | wszystkie pliki tools/**/*.test.mjs: 788 pass, 0 fail | spełnione |
| K4 KOD-EN | node tools/i18n/check-new-code-en.mjs --base 641d0eda3d26824f9006fe7b95e012e5b2e7188f --head HEAD: 0 hit, 644 linii, 13 własnych commitów, rc=0; --base 9d01e5aa... --head HEAD: 0 hit, 6 linii, rc=0 | spełnione |
| K4 git diff --check | git diff --check 641d0eda..HEAD: brak wyjścia, rc=0 | spełnione |
| K4 czas kroku oszacowany | W komentarzu workflow: szacunek 9–12 min vs timeout 15 min, wyraźnie oznaczony "NOT MEASURED" | szacunek obecny; pomiar niezmierzalny lokalnie (CI) |
| Rd.3 (a) sudo i dowiązania /opt tylko w jobie CI | Kroki sudo mkdir/ln -sfn w jobie fixtures-generatory; skrypty źródłowe nietknięte (diff nie dotyka gra/ ani rust-port/) | spełnione |
| Rd.3 (b) pin płytkim fetch SHA | fixtures-repro.mjs:323: git fetch --no-tags --depth=1 url sha | spełnione |
| Rd.3 (c) gotowość do pierwszego przebiegu CI | Kod i krok są; przebieg należy do działu | niezmierzalne lokalnie (do decyzji człowieka, zarzut 4) |
| Rd.4 (a) wiersze z wersjami maskowane jawną listą (plik, pole); MANIFEST po maskowaniu | VERSION_FIELDS, textMasks, maskManifest (fixtures-repro.mjs ok. 421–487, 566–569); testy "version string masked", "version field inside a text output ... masked; outside the pin red", "userAgent ... token outside the pin is red" pass | spełnione |
| Rd.4 (b) porównanie rekurencyjne, zbiór plików równy | runRecipe: expected vs generated, "output set differs"; testy "an extra output file is red" pass | spełnione |
| Rd.4 (c) piny edb8fb56 i 86d510c66 płytkim fetch w jobie; web-pins.tsv bez zmian | PIN_NAMES: pin-manifest edb8fb56..., newgame-86d510c...; fetch --depth=1 w fixtures-repro.mjs:323; git diff nie zawiera .github/scripts/web-pins.tsv | spełnione |
| Rd.4 (d) generator bez receptury = OPEN, nie kod 2; job zielony dla receptur | fixtures-generatory.mjs:426 exitCode=2 tylko dla NOT CHECKED (pin/zależność); :444 OPEN wypisywane bez zmiany kodu; :447 exit 1 przy problemie; :450 exit 0. Testy "the five browser recipes run in the fixture layout; the other BROWSER generators are OPEN" pass. Receptury: labels, raster, text, textmix, image (5); OPEN: 7 pozostałych BROWSER | spełnione w kodzie |
| Rd.4 zakres: 5 receptur z testem i mutacją; 7 otwartych spisanych | 5 receptur, testy na podstawionym programie pass; 7 OPEN z powodem w INVENTORY | spełnione |
| Rd.5 runs-on ubuntu-24.04 tylko w tym jobie, z komentarzem po angielsku | tools-testy.yml:164 runs-on: ubuntu-24.04; komentarz :157–162 (po angielsku, z przyczyną); diff rundy 5 zmienia tylko ten job | spełnione |
| Rd.5 playwright 1.56.1 wspiera 24.04 | npm pack playwright-core@1.56.1: wpisy ubuntu24.04-x64 (16), ubuntu24.04-arm64 (11), brak ubuntu26.04 | spełnione |
| Rd.5 inne joby z pinem 1.56.1 mają ten sam problem | grep -rn 1.56.1 w .github/workflows: tylko tools-testy.yml (linie 182, 186, 190 — ten job). Pozostałe trafienia to dokumentacja w rust-port/ i tools/, nie joby | spełnione |
| Rd.5 pozostałe kroki joba działają na 24.04 (node, git, sudo) | actions/setup-node@v5 node 22, actions/checkout@v5, actions/cache@v4, sudo apt-get: standardowe na obrazie ubuntu-24.04 | niezmierzalne lokalnie (przebieg CI na runnerze) |
| Rd.5 test lub strażnik zmiany runs-on, jeśli zasadny | Brak nowego testu; dispatch r5 ujmuje to warunkowo ("jeśli zasadny"). Zmiana to jedna linia z komentarzem, bez logiki do testowania | spełnione (warunkowo) |

## Ustalenia do naprawy
Brak. defenseNeeded=false.

## Notatki (nie wymagają poprawki przed integracją)
- Zielony przebieg CI joba fixtures-generatory na ubuntu-24.04 z Chromium 141 nie został zmierzony (brak runnera i przeglądarki lokalnie). Potwierdzi dział (zarzut 4).
- Szacunek czasu kroku (9–12 min) jest oznaczony w kodzie jako NOT MEASURED. Pierwszy przebieg CI da pomiar.
- Dowiązania /opt i sudo działają tylko w jobie CI. Lokalnie nie były testowane.
- Narzędzia środowiska: wszystkie testy i bramki uruchomione na węźle v22.24.0 (lokalnym); CI używa node 22 z setup-node.

## Sprzątanie
- Worktree oceny /tmp/claude-0/s/978716030049/scratchpad/fc-URES-BROWSER-CI-20261231-r5 usunięty (git worktree remove --force; git worktree list nie zawiera go).
- Katalog npm pack i log testów w scratchpadzie usunięte.
- Nie uruchamiano cargo, więc nie było katalogu .target do usunięcia.
- Worktree wt-fix-browser nietknięty, poza tym ten raport zapisany w jego katalogu runu jako nieśledzony plik.
