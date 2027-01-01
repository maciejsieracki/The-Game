STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-HARNESS-K05B-CI-20270101
GOAL: Poz. 225: wpiąć harnessy K05B (dto, units, copies) w CI (frontend-v2) i lokalną bramkę.
ZMIANY/COMMIT: f951b7416b8a8e283c91c38ffdf617574f7f8eff (gałąź claude-wip/d5-k5ci, baza 0643efaac2; worktree /tmp/claude-0/s/978716030049/scratchpad/wt-k5ci). Allowlista: .github/workflows/frontend-v2.yml (nowy krok "K05B harnesses"), src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json (usunięte 2 wpisy k05b), tools/bramki-przed-push.map.json (nowa bramka frontend-v2-harnesy-kc, wpis na liście lokalne frontend-v2.yml, 3 wpisy rozbieżności). Plik raportu tego runu jest nieskomitowany (untracked). Przypadkowo uruchomiono `git add -N .` przed commitem; nie zostawiło śladu (git status czysty poza 3 plikami, commit dodał tylko 3 pliki jawnie). Pin 07d2fbd72 był już na liście .github/scripts/web-pins.tsv dla frontend-v2 (repin-r4-07d2fbd7), więc tsv nie zmieniano. Zainstalowano node_modules w worktree (npm ci, frontend-v2). Nie użyto cargo, więc CARGO_TARGET_DIR nie powstał.
TESTY:
PRZED (pomiar na edb8fb56 z CI wczoraj, i lokalnie na 07d2fbd72 dziś):
- run-k05b-dto (bez pinu): EXIT 0, 16 sprawdzeń, 0 błędów, real 0.27 s. Mutanty (mutate-k05b-dto): 8/8 zabitych.
- run-k05b-units --pin-dir <07d2fbd72>: EXIT 0, 384 porównania, 0 różnic, real 3.9 s (user 4.1 s). Mutanty (mutate-k05b-units): 91/91 zabitych, real 4m52 s (user 5m51 s; obciążenie przez równoległe tematy).
- verify-k05b-copies --pin-dir <07d2fbd72>: EXIT 0, VERIFY K05B: OK.
- Wpisy w dom-harness-ci-exceptions.json dla run-k05b-dto (EXIT 2, font_scale, pin edb8fb56) i run-k05b-units (HANDEL_PCT_STEP, pin edb8fb56) były nieaktualne: na 07d2fbd72 oba są zielone.
PO (pomiar po zmianie, ten sam kod harnessów):
- run-k05b-dto: EXIT 0, 16 sprawdzeń, 0 błędów, real 0.29 s.
- run-k05b-units --pin-dir <07d2fbd72>: EXIT 0, 384 porównania, 0 różnic, real 4.5 s (user 4.5 s).
- verify-k05b-copies --pin-dir <07d2fbd72>: EXIT 0, VERIFY K05B: OK.
- Bramka lokalna frontend-v2-harnesy-kc (łańcuch bash z map, pin git archive 07d2fbd72, probe NODE_OPTIONS, guardy check-web-pins-ci --job frontend-v2 i check-frontend-ci-paths --dynamic): EXIT 0.
- Kontrola negatywna: mutanty K05B (8/8 dto, 91/91 units) wykrywane; verify ma własne NEG-testy (zmiana znaku, usunięty komentarz, podwójny export, B-2), wszystkie FAIL jak trzeba.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs (korzeń repo): 952 testy, 952 pass, 0 fail.
- node --test tools/*.test.mjs tools/i18n/*.test.mjs (src-tauri/frontend-v2): 247 testów, 242 pass, 0 fail (pozostałe nie są fail; nie sprawdzono szczegółowo, czy to pominięte).
- node --test src/**/*.test.mjs (frontend-v2): 725 testów, 723 pass, 0 fail.
- tools/bramki-przed-push.test.mjs: 89 pass, 0 fail (przed zmianą K2 padał na 3 krokach K05B; po dodaniu bramki i rozbieżności zielony).
- tools/check-dom-harness-ci.mjs: ok; harnessy osiągnięte z CI: 80; poza CI z wpisem: 9 (k05b już nie na liście wyjątków).
- actionlint .github/workflows/*.yml: EXIT 0.
- git diff --check: czysto.
- tools/i18n/check-new-code-en.mjs --base a76f6ce53d --head HEAD: 0 trafień, 20 dodanych linii w 1 pliku, mode=error.
- Nie uruchomiono: push, PR, realny run GitHub Actions (zakaz pushowania), natywnej aplikacji Tauri, cargo.
BLOKADY: brak blokad technicznych. Uwaga: weryfikacja CI jest lokalna (CI-like); realne zielone przebiegi w GitHub Actions wymagają push, którego nie wykonano.
RUNDY: 1/10
NASTĘPNY KROK: Evaluator R1 (kontrola K1–K3 wobec commitu f951b7416b), potem Final Control. Bez push, merge i PR.
DEPLOY/PUSH: NIE WYKONANO

Opis zmian:
1. .github/workflows/frontend-v2.yml: nowy krok "K05B harnesses (jsdom, pin repin-r4-07d2fbd7)" po kroku batch B. Pin z `web-pins.sh sha repin-r4-07d2fbd7` (git archive gra/src gra/data do $RUNNER_TEMP/pin-k05b). Kroki: dom-k05b-dto (bez pinu), dom-k05b-units (--pin-dir), verify-k05b-copies (--pin-dir), wszystkie przez run-logged.sh, każdy biegnie mimo błędu poprzedniego, krok kończy się kodem k_rc. Mutanty nie są w CI (zgodnie z dispatchem).
2. src-tauri/frontend-v2/tools/dom-harness-ci-exceptions.json: usunięto wpisy run-k05b-dto.mjs i run-k05b-units.mjs (przestarzałe).
3. tools/bramki-przed-push.map.json: nowa bramka "frontend-v2-harnesy-kc" (bash -c, ta sama struktura co kb: probe NODE_OPTIONS, guardy na końcu), dodana do workflowy["frontend-v2.yml"].lokalne; w rozbieżnościach trzy wpisy dla kroków CI (argv bash -c, jak w bramce kb).
