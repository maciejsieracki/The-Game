STATUS: BLOCK
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231
GOAL: Generatory przeglądarkowe są sprawdzane w CI bajt w bajt albo każdy ma zmierzony, konkretny powód, czemu nie.
ZMIANY/COMMIT: tools/fixtures-generatory.mjs, tools/fixtures-generatory.test.mjs, dyspozycje/autobot/runs/R-CLAUDE-D5-FIXTURES-BROWSER-CI-20261231/10-operator-r1.md. Commit w worktree /tmp/claude-0/s/978716030049/scratchpad/wt-fix-browser, gałąź claude-wip/d5-fix-browser, baza 641d0eda3d (SHA w polu commit odpowiedzi). Nie zmieniono .github/workflows/tools-testy.yml, gra/, rust-port/, fixtures (tylko odczyt).
TESTY:
- PRZED: `node tools/fixtures-generatory.mjs` exit 0, 158 s (20 recipes LOCAL/REPIN + CI generatory zielone; BROWSER nieuruchomione, brak sprawdzenia).
- PO: `node --test tools/fixtures-generatory.test.mjs` 15/15 pass (31 s; 3 nowe testy: K1, pin, preflight).
- PO: `node tools/fixtures-generatory.mjs` z `PLAYWRIGHT_BROWSERS_PATH` nieustawionym: exit 1 (red), 153 s, komunikat `::error::PLAYWRIGHT_BROWSERS_PATH is not set (need chromium-1194 of playwright 1.56.1)`; reprodukcja LOCAL/REPIN nadal 20/20 ok.
- Z `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers` (stan tej maszyny): preflight red, `chromium-1194 not found in /opt/pw-browsers`; /opt/pw-browsers nie zawiera chromium-1194. Lokalny /usr/bin/google-chrome to Chrome for Testing 159.0.8154.112, NIE pin 141.0.7390.37.
- `node --test tools/i18n/check-new-code-en.test.mjs` 122/122 pass.
- `git diff --check` czysty.
- actionlint nie uruchomiony: plik workflow nie zmieniony.
- Playwright/Chromium NIE zainstalowane (zakaz `playwright install`; brak pina w środowisku).
- Pomiar orientacyjny generatorów przeglądarkowych: NIE wykonany (brak pinowanego Chromium 141; uruchomienie na Chrome 159 dałoby wynik nieporównywalny z committed fixtures).
- Czas kroku w CI: nie zmierzony (brak pinowanego Chromium); pierwsza zmierzona wartość guardu bez przeglądarek: 153-158 s lokalnie.
K1 (spis 12 generatorów): ZROBIONE. Lista BROWSER w INVENTORY, 12 pozycji: atlas/gen.sh, atlas/gen.ts, atlas/gen_gl.mjs, cityoverlay/gen.mjs, cityoverlay/gen.ts, image/gen.mjs, labels/gen.mjs, overlay/gen.mjs, overlay/gen.ts, raster/gen.mjs, text/gen.mjs, textmix/gen.mjs. Wymagania (z reason w INVENTORY): Chromium 141.0.7390.37 / Playwright 1.56.1 / chromium-1194; atlas/gen.sh wymaga git archive edb8fb56, esbuild@0.24.0, three@0.169.0; gen.mjs skrypty wołają `require('playwright')` z /opt/node22 i PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers. Test K1 blokuje dryf listy.
K2 (krok CI z pinem i uruchomieniem): CZĘŚCIOWO. Dodano preflight pina (`checkBrowserPrereqs`, `BROWSER_PIN`) i zakończenie guardu: brak przeglądarki = exit 1 (czerwono), obecny pin bez uruchomienia generatorów = exit 2 (NIE SPRAWDZONO), nigdy zielono. NIE dodano kroku instalacji pina w tools-testy.yml i NIE uruchomiono 12 generatorów: wymaga (a) pewnego pobrania chromium-1194 przez proxy agenta, (b) pełnego checkoutu z edb8fb56 (obecny checkout jest shallow), (c) usunięcia zależności od ścieżek /opt/node22 i /opt/pw-browsers w 12 skryptach, (d) weryfikacji bajt w bajt na Chromium 141 (nieosiągalne lokalnie).
K3 (bez playwright install; pomiar orientacyjny): ZACHOWANE. Nie instalowano przeglądarek; pomiaru orientacyjnego nie wykonano (patrz TESTY).
K4: ZROBIONE jak wyżej (guard test 15/15, KOD-EN 122/122, diff --check, mutacja: test K1 sprawdza dokładną listę 12 plików; test preflight sprawdza brak i obecność katalogu).
BLOKADY:
1. Zmiana zachowania CI po merge: job `fixtures-generatory` w tools-testy.yml był zielony (exit 0); po tej zmianie na runnerze CI bez PLAYWRIGHT_BROWSERS_PATH guard kończy się exit 1. Job będzie czerwony, dopóki nie powstanie krok instalacji pina i uruchomienie generatorów. To decyzja właściciela przed pushem (akceptacja czerwonego joba przy brakach, czy wstrzymanie zmiany).
2. Brak kroku instalacji pina w CI (K2, część instalacyjna).
3. Brak uruchomienia 12 generatorów przeglądarkowych (K2, część wykonawcza) i brak porównania bajt w bajt.
4. Brak pomiaru czasu kroku w CI (K4 wymaga oszacowania; brak pinowanego Chromium).
RUNDY: 1/10 (decyzja wymagana przed rundą 2: punkty 1-3 powyżej).
NASTĘPNY KROK: DECISION_REQUIRED dla właściciela: (a) czy job fixtures-generatory ma być czerwony do czasu wdrożenia kroku przeglądarki, czy zmiana ma zostać wstrzymana; (b) czy dopuszczamy instalację chromium-1194 w CI przez `npx playwright@1.56.1 install chromium` (wymaga potwierdzenia dostępu do CDN przez proxy). Po decyzji: runda 2 (sonnet medium wg dispatchu) — krok instalacji, usunięcie ścieżek /opt, uruchomienie 12 generatorów z porównaniem bajt w bajt.
DEPLOY/PUSH: NIE WYKONANO
