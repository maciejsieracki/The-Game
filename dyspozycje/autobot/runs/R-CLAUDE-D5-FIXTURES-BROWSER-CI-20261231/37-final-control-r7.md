# 37-final-control-r7 — R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
ZMIANY/COMMIT: stan 26bcce9bab4f2c1f36d970ec3a52f1821650d1e3 (claude-wip/d5-fix-browser), baza 641d0eda3d (przodek HEAD). Poza katalogiem runu 7 plików: .github/scripts/apt-install.test.sh, .github/scripts/playwright-deps.sh, .github/workflows/tools-testy.yml, tools/fixtures-generatory{,.test}.mjs, tools/fixtures-repro{,.test}.mjs. Zgodne z allowlistą (z rozszerzeniem z dopisku r6). Brak zmian w gra/ i rust-port/. merge-base z origin/rust-port-wip/civ3-claude-20261220 (ac9b30ae4d): 8634842ed; symulacja scalenia (git merge-tree) bez konfliktów, kod 0. Final Control nie zmienił kodu i nie commitował.
RUNDY: 7/10
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty
Brak zarzutów, więc nie ma orzeczeń NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA.

## Kryteria końca (pomiar na świeżym worktree 26bcce9b)

| Kryterium | Pomiar (polecenie i wynik) | Wynik |
|---|---|---|
| K1: spis 12 generatorów i wymagań | INVENTORY w tools/fixtures-generatory.mjs; uruchomienie strażnika: klasy {"BROWSER":12,"LOCAL":15,"REPIN":7,"CI":4}, każdy wpis BROWSER ma pole reason | spełnione |
| K2: CI instaluje pin Playwright/Chromium i uruchamia | odczyt tools-testy.yml, job fixtures-generatory: playwright@1.56.1, playwright-deps.sh, install chromium, test katalogu chromium-1194, dowiązania /opt, node tools/fixtures-generatory.mjs; actionlint kod 0. `install --dry-run chromium` 1.56.1: build 1194, chromium 141.0.7390.37 | spełnione (przebieg CI niewykonany, patrz niżej) |
| K2: fixtures D1 tylko do odczytu | git diff 641d0eda3..HEAD bez rust-port/; strażnik porównuje drzewo fixtures przed i po | spełnione |
| K2: brak przeglądarki = czerwono w CI, lokalnie NIE SPRAWDZONO | strażnik z PLAYWRIGHT_BROWSERS_PATH bez buildu: exit=2, "NOT CHECKED (BROWSER not checked: labels, raster, text, textmix, image)", "BROWSER: 0 reproduced, 0 failed, 5 not checked, 7 open"; 20 pozostałych receptur wykonanych (24 linie ok) | spełnione |
| K3: bez playwright install na tej maszynie | Final Control: tylko npm install playwright@1.56.1 w scratch i `--dry-run`; żadnych przeglądarek nie pobrano. Pomiar orientacyjny niżej oznaczony jako nie-dowód | spełnione |
| K4: testy strażnika, node --test tools | node --test tools/*.test.mjs: 669/669 pass, 0 fail, 37 s | spełnione |
| K4: testy tylko w podkatalogach tools/ | job tools-testy uruchamia tools/**/*.test.mjs; Final Control mierzył tylko tools/*.test.mjs oraz KOD-EN osobno | spełnione w zakresie zmienionych plików (oba pliki testów strażnika leżą w tools/) |
| K4: mutacje | M1 wybór receptur, M2 exit 2, M3 licznik BROWSER, M4 porównanie bajtów, M5 kotwica wzorca 1.56.1, M6 warunek statusu: wszystkie 6 dały exit 1; po każdej przywrócono plik (git status czysty) | spełnione |
| K4: actionlint | actionlint .github/workflows/*.yml: kod 0; shellcheck trzech skryptów: kod 0 | spełnione |
| K4: KOD-EN | check-new-code-en.mjs --mode error --base 641d0eda3d: 0 hit(s), 790 linii, 7 plików | spełnione |
| K4: git diff --check | git diff --check 641d0eda3..HEAD: kod 0 | spełnione |
| K4: czas kroku oszacowany | komentarz w workflow: 9-12 min przy limicie 15 min, jawnie oznaczony jako niezmierzony; lokalnie 20 receptur 180 s na zimnym cache | spełnione (szacunek) |
| r2: D1 skrypty bez zmian, piny płytko | diff bez rust-port/; fetchPins robi fetch depth 1 | spełnione |
| r3: zmiana gotowa do pierwszego przebiegu CI | orientacyjne uruchomienie 5 receptur (chromium-1243 podstawiony jako 1194): wszystkie generatory przechodzą do końca, zbiory plików równe | spełnione |
| r4: 5 receptur labels, raster, text, textmix, image z testem i mutacją | RECIPES klasy BROWSER; fixtures-repro.test.mjs w zielonym zestawie; M4 czerwona | spełnione |
| r4 (a)(b): maskowanie jawną listą, porównanie rekurencyjne, zbiór plików równy | VERSION_FIELDS, textMasks, textExclusions; runRecipe porównuje zbiór plików i każdy plik; MANIFEST po maskowaniu | spełnione |
| r4 (c): piny edb8fb56 i 86d510c66 płytko, bez zmian web-pins.tsv | strażnik rozwiązał i pobrał piny; web-pins.tsv poza diffem | spełnione |
| r4 (d): 7 bez receptury otwarte z powodem, bez kodu 2 | wyjście strażnika: 7 linii OPEN; test zielonego przebiegu daje kod 0 przy 7 open | spełnione |
| r5: job na ubuntu-24.04 z komentarzem; inne joby z pinem 1.56.1 | grep PLAYWRIGHT_VERSION: 1.56.1 tylko w tym jobie, frontend-v2.yml ma 1.63.0 | spełnione |
| r6: oba formaty dry-run, nieznany czerwony, test na obu próbkach | apt-install.test.sh: all tests pass; prawdziwy `install-deps --dry-run` 1.56.1 (override ubuntu24.04-x64) przepuszczony przez skrypt z atrapą sudo: exit=0, pełna lista pakietów trafia do apt-get install; M5 i M6 czerwone | spełnione |
| r6: dalsze kroki joba (wersje i ścieżki) | dry-run install: chromium-1194 i chromium_headless_shell-1194; NODE_PATH i /opt zgodne z generatorami (textmix używa NODE_PATH) | spełnione (odczyt i pomiar lokalny) |

## Kryteria, których nie da się zmierzyć tutaj
- Zgodność bajtów 5 receptur z Chromium 141: na tej maszynie nie ma builda 1194 i nie wolno go instalować.
- Przejście całego joba na runnerze ubuntu-24.04 (sudo, apt, dowiązania, czas poniżej 15 min): wymaga przebiegu CI po wypchnięciu (dopisek r3 c).

## Pomiar orientacyjny (nie dowód)
chromium-headless-shell 1243 (Chromium 159) podstawiony jako 1194, playwright 1.56.1 ze scratch. labels, text, textmix, image: jedyne różnice to wersja Chromium poza zakresem pinu (oczekiwana czerwień). raster: dodatkowo różne bajty w colors.tsv, ref/x_arc_partial.rgba i MANIFEST (inna przeglądarka; rozstrzygnie CI).

## Uwagi (bez wymogu poprawki przed integracją)
1. Pierwszy przebieg CI może być czerwony na którejś recepturze BROWSER. Dział ma wtedy jawnie wyłączyć generator z powodem (dopisek r2).
2. Nazwa joba "Fixture generators (byte for byte, CI + LOCAL + REPIN)" nie wymienia BROWSER. Kosmetyka.
3. Temat stoi na bazie z -fc (poz. 83, tools/fixtures-generatory.mjs nie ma jeszcze na wip), więc integrować razem z nią albo po niej.

## TESTY
node --test tools/*.test.mjs 669/669; apt-install.test.sh zielony; actionlint 0; shellcheck 0; KOD-EN 0; git diff --check 0; strażnik bez przeglądarki exit 2 (zgodnie z projektem); 6/6 mutacji czerwonych. Cargo nie uruchamiano (brak zmian w Rust).

## BLOKADY
Brak.

## NASTĘPNY KROK
Integracja przez orkiestratora, potem pierwszy przebieg CI po wypchnięciu i ewentualne wyłączenia.
