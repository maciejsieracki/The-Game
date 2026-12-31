# 16-obrona-r2 — R-CLAUDE-D5-CI-PATHS-DYNAMIC-LOKALNIE-20261230

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-CI-PATHS-DYNAMIC-LOKALNIE-20261230
GOAL: Brak ścieżki w paths daje czerwoną bramkę lokalnie, przed pushem.
ZMIANY/COMMIT: Baza 0ad6da069e4c066b0488b3b6a51776a69a96989a (claude-wip/d5-ci-paths, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-ci-paths). Zmieniony plik: `tools/bramki-przed-push.map.json` (bramka `frontend-v2-testy-node`: linia 206 opis, linia 213 polecenia, cytat ponizej). Nie zmieniono `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs`, `frontend-v2.yml`, `gra/`. Commit: SHA w polu `commit` wyniku (commit tej rundy). Untracked `15-evaluator-r2.md` nie jest dodany do commita.
TESTY:
- K1 (pełna bramka frontend-v2-testy-node, polecenie z mapy wyciągnięte z JSON i uruchomione przez `bash` w src-tauri/frontend-v2, domyślny limit sterty): rc=0, Testy: 87 plików, `# tests 820`, `# pass 814`, `# fail 0`, `# skipped 6`, `Sonda odczytow: 85441 wpisow`, `check-frontend-ci-paths: repo files read outside frontend-v2: 113; not covered by paths: 0`, `check-frontend-ci-paths: ok`. Czas real 186 s. Wynik zgodny z Operatorem r2 i Evaluatorem r2.
- Zarzut 4 (ścieżka z spacją w NODE_OPTIONS): test w katalogu `.../sp ace/pwd` z probe `--import="$(pwd)/tools/..."` w formie z nowej mapy: wypisano `space-path-probe-loaded`, exit 0. Stara forma (bez cudzysłowów) dla tej ścieżki nie jest akceptowana przez NODE_OPTIONS.
- K5: `node --test tools/*.test.mjs tools/i18n/*.test.mjs` → tests 706, pass 706, fail 0, exit 0. `node --test tools/bramki-przed-push.test.mjs` → tests 66, pass 66, fail 0. `node tools/i18n/check-new-code-en.mjs --mode error --base 71d046e13083278fadfc99db270205dfd1a17260` → 0 trafień, 0 ostrzeżeń, exit 0. `git diff --check` → czysto (exit 0).
- Cargo: nie uruchamiano (nie było potrzebne, CARGO_TARGET_DIR nie utworzono). Natywna aplikacja Tauri nie uruchamiana. `gra/` nietknięte.
BLOKADY: Zarzut 1 wymaga decyzji właściciela/orkiestratora (allowlista). Brak innych blokad.
RUNDY: 2/10
NASTĘPNY KROK: Evaluator r3 weryfikuje zmiany w `tools/bramki-przed-push.map.json` (linie 206 i 213) i wynik K1; decyzja orkiestratora w sprawie zarzutu 1 (dopisanie `src-tauri/frontend-v2/src/viewRefresh.fixture.mjs` do allowlisty albo wydzielenie); potem Final Control.
DEPLOY/PUSH: NIE WYKONANO

## Odpowiedzi na zarzuty Evaluatora r2

1. DO DECYZJI CZŁOWIEKA — zarzut dotyczy allowlisty, czyli decyzji procesowej, której artefakt sam nie rozstrzyga. Dowody z wytworu: `git log` pokazuje, że zmiana `viewRefresh.fixture.mjs` (`urlAsHash: true`, +5/-1) przychodzi z merge `a798de1eea` (poz. 101, front-oom, drugi parent `f0bd76b659`), nie z commitów Operatora tej gałęzi. Dopisek r2 w `00-dispatch.md` rozstrzyga OOM wariantem B (merge poz. 101) i wymienia dwa dodatkowe pliki allowlisty (`tools/check-frontend-ci-paths.probe.mjs`, `src-tauri/frontend-v2/src/main.newgame-error.test.mjs`); nie wymienia `viewRefresh.fixture.mjs` wprost, choć wskazuje, że zakres poz. 101 jest poza tym tematem. Nie usuwałem tej zmiany z gałęzi: pomiar K1 (820/814/0, bez OOM) został wykonany właśnie z nią, a wariantu bez niej nie badałem. Orkiestrator wybiera: (a) potwierdzić zmianę w allowliście tematu, albo (b) wydzielić ją do poz. 101 i odebrać z tej gałęzi (wtedy wymagany osobny pomiar K1).

2. PRZYJMUJĘ — opis był nieprawdziwy: CI (`.github/workflows/frontend-v2.yml`, krok „Testy frontend-v2”, linie 132–145) wywołuje `find src tools -name '*.test.mjs'` bez wykluczenia, a lokalna lista wykluczała `tools/check-frontend-ci-paths.test.mjs`. Naprawa: `tools/bramki-przed-push.map.json:206` — „ta sama lista plikow co krok CI w frontend-v2.yml, z jedna roznica: lokalna lista pomija tools/check-frontend-ci-paths.test.mjs (ta jest w frontend-ci-sciezki-testy); krok CI jej nie wyklucza.” Dowód: diff mapy, `node -e JSON.parse` (JSON poprawny), `node --test tools/bramki-przed-push.test.mjs` 66/66, K1 rc=0. Nie zmieniono listy plików polecenia (zachowanie bez zmian).

3. PRZYJMUJĘ — dopisano do opisu bramki zdanie: „Sonda pinow (WEB_PINS_PROBE, drugi wpis NODE_OPTIONS w kroku CI) jest poza ta bramka” (`tools/bramki-przed-push.map.json:206`). Sondy pinów nie dodawałem do polecenia: K1 jej nie wymaga, a dołożenie wymagałoby osobnego pomiaru. Dowód: diff mapy; K1 rc=0.

4. PRZYJMUJĘ — naprawiono (nit). Poprzednio `NODE_OPTIONS="--import=$(pwd)/tools/..."`; teraz `tools/bramki-przed-push.map.json:213`: `NODE_OPTIONS=\"--import=\\\"$(pwd)/tools/check-frontend-ci-paths.probe.mjs\\\"\"`, co po dekodowaniu JSON i w `bash -c` daje `NODE_OPTIONS="--import=\"<katalog>/tools/...\""`. Node 22.24.0 akceptuje cudzysłowy w NODE_OPTIONS. Dowód: test w katalogu ze spacją (`sp ace/pwd`) → `space-path-probe-loaded`, exit 0; K1 po zmianie rc=0 (820/814/0/6, sonda 85441, 113/0). Sprzątnięto katalog testowy.
