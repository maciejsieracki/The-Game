# 00-dispatch — R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231

TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231 (niezmienne przez wszystkie rundy)
RUNDA: 1/10
DATA: 2026-12-31
DOMAIN: INFRA
ŚCIEŻKA: A (Workflow; zgoda właściciela w sesji D5)
MODEL + EFFORT: rundy 1–5 haiku medium, 6–10 sonnet medium
BAZA: 641d0eda3d26824f9006fe7b95e012e5b2e7188f (poz. 83 -fc; zakres diffu licz od tego commitu)
IZOLACJA: worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fix-browser, gałąź claude-wip/d5-fix-browser

## WYZWALACZ
Rejestr D5 poz. 111: 12 generatorów przeglądarkowych z poz. 83 jest niepilnowanych (wymagają Chromium z pinu, chromium-1194 / Playwright 1.56.1).

## GOAL
Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.

## KRYTERIA
- K1: spis 12 generatorów i ich wymagań (z INVENTORY w tools/fixtures-generatory.mjs).
- K2: krok w CI instaluje pin Playwright/Chromium w jobie fixtures-generatory (lub osobnym) i uruchamia je; fixtures D1 tylko do odczytu; brak przeglądarki = czerwono w CI, lokalnie NIE SPRAWDZONO.
- K3: lokalnie nie instaluj przeglądarek przez playwright install; co da się sprawdzić z istniejącą przeglądarką w scratch, opisz jako pomiar orientacyjny, nie dowód.
- K4: test strażnika, mutacja, actionlint, node --test tools, KOD-EN, git diff --check; czas kroku oszacowany.

## ALLOWLISTA
tools/fixtures-*.mjs i testy, .github/workflows/tools-testy.yml, katalog runu.

## PLAN TESTÓW
K4; pierwszy przebieg CI sprawdzi dział po wypchnięciu.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Generator nieuruchomiony nie jest zgodny.

## GRANICE
R-PROC-AUTOBOT §9. Bez merge do wip, PR, deployu, zmian w gra/ i rust-port/. Agenci nie pushują. Komentarze po angielsku.

## DOPISEK 2026-12-31, RUNDA 2 (rozstrzygnięcie działu, sprawa techniczna)
Instalacja pinowanego Playwright/Chromium w CI jest dozwolona (tak już robią frontend-v2.yml i rust-renderer.yml: użyj tego samego sposobu). Zakaz playwright install dotyczy tylko tej maszyny. Job nie może być czerwony po scaleniu z powodu braku kroku: dodaj krok, uruchom 12 generatorów w strażniku i porównuj bajt w bajt; skrypty D1 tylko do odczytu (ścieżki /opt podstaw dowiązaniem lub zmienną w jobie, nie zmianą skryptu). Pełny checkout pinów pobieraj płytko jak w poz. 83. Generator, który na CI nie da bajtów zgodnych, ma być jawnie wyłączony z powodem po pierwszym przebiegu; tego przebiegu dokona dział.

## DOPISEK 2026-12-31, RUNDA 3 (odpowiedzi działu; brak lokalnej przeglądarki NIE jest powodem BLOCK)
(a) Tak: w jobie CI wolno użyć sudo i dowiązań /opt. (b) Pin płytkim fetch SHA jak w poz. 83; receptury BROWSER w tools/fixtures-repro.mjs. (c) Zmiana ma być gotowa do pierwszego przebiegu CI; uruchomi go dział po wypchnięciu i na jego podstawie wpisze wyłączenia. Napisz kod i krok workflow; lokalnie sprawdź to, co się da bez Chromium 141 (budowanie układów scratch, komendy, testy z podstawionym programem w miejsce przeglądarki, actionlint). Możesz orientacyjnie użyć dostępnej przeglądarki w scratch, oznaczając wynik jako nie-dowód. Status PASS-WITH-NOTES z listą tego, co potwierdzi dopiero CI.

## DOPISEK 2026-12-31, RUNDA 4 (decyzje działu i zawężony zakres)
(a) Wiersze z wersjami node/chromium maskuj jawną listą (plik i pole), jak w poz. 83; MANIFEST porównuj po maskowaniu. (b) Porównanie rekurencyjne (ref/ też), zbiór plików równy. (c) Piny edb8fb56 i 86d510c66 pobieraj płytkim git fetch --depth=1 w jobie, tak jak receptury REPIN; bez zmian web-pins.tsv. (d) Generator bez receptury zostaje z powodem „niepilnowany” i NIE daje kodu 2: job ma być zielony dla tych, które mają recepturę.
Zakres tej rundy: receptury dla 5 jednoplikowych: labels, raster, text, textmix, image (gen.mjs), z testem na podstawionej przeglądarce/skrypcie i mutacją. Pozostałe 7 spisz jako otwarte. To nie może być BLOCK: brak Chromium 141 lokalnie jest znany.

## DOPISEK 2026-12-31, RUNDA 5 (czerwone CI)
Run 52895116274 (-fc 9d01e5aa3), job „Fixture generators”: playwright-deps.sh: „BEWARE: your OS is not officially supported … ubuntu26.04-x64 … Cannot install dependencies for ubuntu26.04-x64 with Playwright 1.56.1!”. Runner ubuntu-latest to 26.04. Popraw tylko ten job (np. runs-on: ubuntu-24.04 z komentarzem po angielsku dlaczego), sprawdź, czy pozostałe kroki tego joba działają na 24.04 (node, git, sudo), i czy inne joby repo z pinem 1.56.1 nie mają tego samego. Test lub strażnik, jeśli zasadny. Baza zakresu r5: 9d01e5aa3ff6558b491cc90e32ff2f1d797c764b.

## DOPISEK 2026-12-31, RUNDA 6 (czerwone CI)
Run 52900372881 (-fc 213691c81), job „Fixture generators” na ubuntu-24.04: .github/scripts/playwright-deps.sh kończy się „cannot read the package list from 'install-deps --dry-run'”, bo Playwright 1.56.1 na dry-run wypisuje polecenie „sudo -- sh -c \"apt-get update&& apt-get install -y --no-install-recommends ...\"”, a nie listę „Missing system dependencies”. Skrypt jest wspólny (inne joby, nowsze wersje): obsłuż oba formaty bez osłabiania (nieznany format nadal czerwony) z testem na obu próbkach, albo dla tego joba użyj innej drogi z uzasadnieniem. Sprawdź też dalsze kroki joba, których ten błąd nie dopuścił do wykonania (przeczytaj, czy 1.56.1 i ścieżki pasują). Baza zakresu r6: 213691c81fc161be06a6d4b27595977dd7340a47. Allowlista rozszerzona o .github/scripts/playwright-deps.sh i jego test.
