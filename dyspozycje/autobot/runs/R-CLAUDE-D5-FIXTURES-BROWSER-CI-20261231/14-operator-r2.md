STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
ZMIANY/COMMIT: W tej rundzie nie zmieniono kodu ani workflow. Dodano tylko ten raport (dyspozycje/autobot/runs/R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231/14-operator-r2.md). Worktree: /tmp/claude-0/s/978716030049/scratchpad/wt-fix-browser, gałąź claude-wip/d5-fix-browser. Stan przed rundą 2: HEAD cf227209376 (dispatch, preflight z rundy 1 w 8d6b273bcf). Allowlista tematu nietknięta poza tools/fixtures-generatory.mjs i testem z rundy 1. Nie zmieniono gra/, rust-port/ (w tym generatorów D1, tylko odczyt), .github/workflows/tools-testy.yml.
TESTY:
- Brak nowych uruchomień testów w tej rundzie: kod nie został zmieniony, więc wynik rundy 1 pozostaje aktualny (node --test tools/fixtures-generatory.test.mjs 15/15, KOD-EN 122/122, git diff --check czysty).
- Sprawdzenie środowiska tej maszyny: `git cat-file -t edb8fb56` = commit (pin dostępny lokalnie w shallow klonie); /opt/pw-browsers zawiera chromium 1243 i headless_shell 1243, BRAK chromium-1194 (pin wymagany przez dispatch); /opt/node22/lib/node_modules zawiera playwright (wersji nie weryfikowano w tej rundzie).
- Nie uruchomiono 12 generatorów przeglądarkowych: brak Chromium 141 / chromium-1194 na tej maszynie, a dispatch (K3) zakazuje `playwright install` lokalnie. Pomiar orientacyjny nie wykonany.
- Nie uruchomiono workflow w CI: brak runnera GitHub Actions i zakaz pushu. actionlint jest dostępny (/usr/local/bin/actionlint), ale nie uruchomiono go, bo plik workflow nie został zmieniony.
- Czas kroku w CI: nie zmierzony.
BLOKADY:
1. K2, część instalacyjna (krok w tools-testy.yml): NIE ZROBIONE. Wzorzec istnieje w .github/workflows/frontend-v2.yml (pw-tool: playwright@1.56.1 poza repo, .github/scripts/playwright-deps.sh, `cli.js install chromium`) i w rust-renderer.yml. Dopóki krok nie istnieje, job fixtures-generatory nie ma skąd wziąć chromium-1194.
2. K2, część wykonawcza (12 generatorów w strażniku, porównanie bajt w bajt): NIE ZROBIONE. Generatory mają różne układy scratch i zależności, których fixtures-generatory.mjs jeszcze nie odtwarza:
   - atlas/gen.sh, atlas/gen_gl.mjs: git archive edb8fb56 w repo (wymaga pełnej historii albo fetch tego SHA; checkout w tools-testy.yml jest płytki), /opt/node22/lib/node_modules/playwright przez createRequire z ABSOLUTNĄ ścieżką w kodzie, esbuild@0.24.0 i three@0.169.0 w $S/ref.
   - cityoverlay/gen.mjs, overlay/gen.mjs: NODE_PATH=$S/ref/node_modules:/opt/node22/lib/node_modules, układ $S/websrc + $S/refscript (gen.ts importuje ../websrc), argv: <out-dir> <assets>.
   - image, labels, text, raster, textmix (gen.mjs): NODE_PATH=/opt/node22/lib/node_modules (textmix: /opt/node-tools/node_modules), PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers, git show edb8fb56:... w skrypcie, zapis do katalogu skryptu.
   - cityoverlay/gen.ts, overlay/gen.ts, atlas/gen.ts: bundlowane przez esbuild z ../websrc; nie są samodzielnymi generatorami bez wcześniejszego kroku.
   Ścieżki /opt są w kodzie generatorów (createRequire, komentarze uruchomienia). Zgodnie z dopiskiem rundy 2 nie zmieniam skryptów D1: trzeba je podstawić dowiązaniem (sudo ln -s do /opt/node22 i /opt/pw-browsers w jobie) albo zmienną NODE_PATH/PLAYWRIGHT_BROWSERS_PATH. Dowiązania /opt wymagają uprawnień root na runnerze; to decyzja, czy dopuszczamy `sudo` w tym jobie.
3. Pin edb8fb56 w CI: fixtures-generatory.mjs pobiera piny płytko przez fixtures-repro.mjs (web-pins.sh), ale gen.sh i 8 skryptów BROWSER używają `git archive edb8fb56` / `git show edb8fb56:...` na repozytorium. Trzeba albo dodać ten sam płytki fetch SHA do joba, albo przepisać źródło na recepturę z web-pins.sh. Nie sprawdzono, czy fetch SHA przez proxy/GitHub w CI działa.
4. Brak decyzji, co robi job, gdy generator nie da bajtów zgodnych na Chromium 141 z CI: dispatch mówi, że taki generator ma być jawnie wyłączony z powodem PO pierwszym przebiegu CI, którego dokona dział. Bez tego przebiegu nie wiadomo, które z 12 są zgodne, więc nie można uczciwie wpisać ani 12 zgodnych, ani wyłączeń.
5. Ryzyko z rundy 1 (nadal aktualne): po scaleniu preflight daje exit 1 na runnerze bez chromium-1194, więc job fixtures-generatory będzie czerwony, dopóki blokada 1-2 nie zostanie usunięta. Decyzja właściciela z rundy 1 (czerwony job czy wstrzymanie zmiany) nie została jeszcze podjęta.
6. Pomiar czasu kroku w CI (K4): NIE ZROBIONE, brak pinowanego Chromium.
RUNDY: 2/10 (runda 2 bez zmiany kodu: dokumentacja blokad i zakres). Wykonane: dopisek rundy 2 przeczytany i zastosowany jako plan. Nie wykonano wykonawczej części dopisku z powodów 1-4.
NASTĘPNY KROK: DECISION_REQUIRED dla działu, zanim runda 3:
  (a) czy dopuszczamy `sudo` w jobie fixtures-generatory, żeby podstawić /opt/node22 i /opt/pw-browsers dowiązaniem (zgodnie z dopiskiem, bez zmiany skryptów D1);
  (b) czy pin edb8fb56 ma być pobierany płytkim fetch SHA w jobie (przed uruchomieniem gen.sh), czy generatory BROWSER przejdą na recepturę w fixtures-repro.mjs;
  (c) czy job ma być czerwony przed pierwszym przebiegiem (decyzja z rundy 1, pkt 1), czy zmiana wstrzymana do pierwszego przebiegu CI.
  Po decyzji: runda 3 (operator) dopisuje krok instalacji wg wzorca frontend-v2.yml i 12 receptur BROWSER z porównaniem bajt w bajt; działowy przebieg CI wskazuje generatory do wyłączenia z powodem.
DEPLOY/PUSH: NIE WYKONANO
