STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
ZMIANY/COMMIT: Worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fix-browser, gałąź claude-wip/d5-fix-browser. Zmieniony plik: .github/workflows/tools-testy.yml (job fixtures-generatory: krok instalacji Playwright 1.56.1 + Chromium 141 (chromium-1194) poza repo wzorem frontend-v2.yml; krok dowiązań /opt (/opt/node22/lib/node_modules, /opt/node-tools/node_modules, /opt/pw-browsers) przez sudo, tylko w jobie CI; PLAYWRIGHT_BROWSERS_PATH w kroku "Reproduce every fixture generator"). Nie zmieniono tools/fixtures-*.mjs ani testów (patrz BLOKADY 1-3). Nie zmieniono gra/, rust-port/, innych workflow, WERSJE.md. Commit: patrz pole commit w StructuredOutput.
TESTY:
- actionlint .github/workflows/tools-testy.yml: rc=0 (actionlint 1.7.12, lokalnie).
- git diff --check: rc=0.
- node --test tools/fixtures-generatory.test.mjs: 15/15 pass.
- node --test tools/i18n/check-new-code-en.test.mjs (KOD-EN): 122/122 pass.
- checkBrowserPrereqs z nieistniejącym katalogiem: zwraca problem "chromium-1194 not found" (ścieżka negatywna działa; pozytywnej nie da się sprawdzić bez Chromium).
- NIE uruchomiono 12 generatorów przeglądarkowych: brak Chromium 141 na tej maszynie, zakaz `playwright install` lokalnie (K3). Pomiar orientacyjny z dostępną przeglądarką nie był wykonany, bo bez receptur BROWSER nie ma czego porównać bajt w bajt.
- NIE uruchomiono kroku w CI (brak runnera GitHub Actions; zakaz pushu). Czas kroku nie zmierzony (K4).
- Mutacja strażnika: nie wykonano (strażnik nie dostał nowej logiki BROWSER).
BLOKADY:
1. K2 część wykonawcza (NIE ZROBIONE): brak 12 receptur BROWSER w tools/fixtures-repro.mjs. Guard nadal kończy się kodem 2 (NOT CHECKED), więc job nie jest zielony. Konkretne przeszkody z czytania generatorów i READMEi:
   a. Wyjścia są w podkatalogach: atlas, cityoverlay, overlay, image, labels, raster, text, textmix zapisują ref/*.rgba, a MANIFEST.sha256 obejmuje podkatalogi. runGenerator w fixtures-generatory.mjs porównuje tylko pliki najwyższego poziomu (readdir bez rekursji).
   b. versions.txt zawiera wersje node, playwright, chromium i userAgent. Bajt w bajt nie przejdzie na runnerze z innym node 22.x lub Chromium 141.x; trzeba decyzji o maskowaniu tych linii (jak JSON_VERSIONS dla "node"/"v8") i o tym, czy porównanie ma objąć tylko wartości, czy całość bez tych linii.
   c. Piny: cityoverlay i atlas używają git archive edb8fb56 (pin-manifest), overlay używa 86d510c66 (newgame-86d510c). Kroki wymagają płytkiego fetch obu SHA w tym jobie. Lista .github/scripts/web-pins.tsv ma kolumnę jobs bez fixtures-generatory, a check-web-pins-ci.mjs pilnuje węzłowych kroków; potrzebna jest decyzja, czy dopisać job do listy.
   d. Skrypty textmix i inne piszą do katalogu wskazanego przez argv lub zapisują obok skryptu; kolejność argumentów (out-dir, assets dla cityoverlay i overlay) trzeba odtworzyć z README dla każdej receptury.
2. Decyzja działu z rundy 2, pkt (c), dalej otwarta: czy job ma być czerwony przed pierwszym przebiegiem CI, czy zmiana wstrzymana. Obecny stan: job kończy się kodem 2 (NOT CHECKED) i nie jest zielony, co odpowiada regule "nie ma zielonego bez sprawdzenia".
3. Zgodnie z dopiskiem rundy 3 (a) sudo w jobie jest dozwolone i zastosowane. Pin edb8fb56 (pkt c) nadal bez rozwiązania: checkout jest płytki, a `git archive`/`git show` edb8fb56 w generatorach nie mają obiektu w repo.
4. Wersja Playwright: frontend-v2.yml ma PLAYWRIGHT_VERSION 1.63.0, ten job pinuje 1.56.1 (chromium-1194) zgodnie z dispatchem. To rozbieżność celowa; odnotowana, nie do zmiany tutaj.
5. Czas kroku instalacji i całego joba: nie zmierzony (brak runnera).

RUNDY: 3/10. Runda 3 wykonała dopisek (a) i (b) w części kroku workflow oraz (c) w części kodu instalacji; nie wykonała receptur BROWSER (pkt 1 powyżej), bo wymagają decyzji z pkt 1b i 1c oraz rozszerzenia strażnika o podkatalogi.

NASTĘPNY KROK: DECISION_REQUIRED dla działu przed rundą 4:
  (a) maskowanie linii versions.txt i MANIFEST.sha256 (node, playwright, chromium, userAgent): czy porównywać tylko pliki danych, a wersje tylko zapisać i sprawdzić, że są w zakresie pinu;
  (b) strażnik: porównanie podkatalogów ref/ (rekurencyjnie) i zestawu plików per receptura;
  (c) pin edb8fb56 i 86d510c66 w jobie fixtures-generatory: dopisać job do .github/scripts/web-pins.tsv (i sprawdzić check-web-pins-ci) czy odtworzyć git archive z płytkiego fetch w kroku;
  (d) czerwony/zielony: zostaje kod 2 do pierwszego przebiegu CI (zalecane), potwierdzenie działu.
  Po decyzji runda 4 (operator): 12 receptur BROWSER w tools/fixtures-repro.mjs, rozszerzenie strażnika, testy mutacyjne, potem pierwszy przebieg CI wskaże generatory do wyłączenia z powodem.
DEPLOY/PUSH: NIE WYKONANO
