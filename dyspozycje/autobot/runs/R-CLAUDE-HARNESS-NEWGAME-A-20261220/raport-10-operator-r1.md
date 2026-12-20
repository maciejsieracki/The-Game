STATUS: PASS
DOMAIN: INFRA
TEMAT: R-CLAUDE-HARNESS-NEWGAME-A-20261220
GOAL: `npm run harness:newgame` porównuje na aktualnym pinie 86d510c66 (repin UI-2-F) z autodetekcją Chromium, bez ręcznych argumentów.
ZMIANY/COMMIT: (SHA w commicie końcowym worktree claude-wip/harness-newgame-a) — nowe: tools/dom-harness/chromium-path.mjs (autodetekcja: --chromium > CHROMIUM_PATH > PLAYWRIGHT_BROWSERS_PATH|/opt/pw-browsers najnowsze chromium-<rev>/chrome-linux64|chrome-linux > headless_shell), tools/dom-harness/run-newgame-current.mjs (nakładka na run-repin-ui2f: git archive 86d510c66 do cache w tmp, --mutate -> mutate-repin-ui2f); 12x run-repin-ui2a..3e: twarda ścieżka chromium-1194 -> detectChromium; package.json: harness:newgame i :mutate przepięte, stary harness jako harness:newgame:edb8fb56 (+ :mutate) — jawnie historyczny; README.md: sekcja harnessów. Poza allowlistą: nic (bez kodu produktu, gra/, Rust).
TESTY: PRZED: `npm run harness:newgame` = rc 2 (brak --pin-dir; stary pin daje 1194/1194); ui2f z --chromium (1243) --no-png: 35 scen., 93 różnice (99 z PNG wg rozpoznania). PO: `npm run harness:newgame` bez argumentów: rc=1, scenariuszy=35, PNG 24x2, pageerror+console.error=0, różnic=99 (= 99 z rozpoznania; 23 scenariusze wg rozpoznania, bazowanie na tym samym zestawie), czas ~60 s. `npm run harness:newgame:mutate -- --from 1 --to 2`: M01,M02 wykryte, błędów 0. `npm run check` rc=0. `node --test` (58 plików testów src/**/*.test.mjs): 58/58 przed i po. `git diff --check` czysto.
BLOKADY: brak. Exit 1 (99 różnic) zostaje do części B (baza oczekiwanych różnic, domyślne city_states_count/civ_types_count).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
