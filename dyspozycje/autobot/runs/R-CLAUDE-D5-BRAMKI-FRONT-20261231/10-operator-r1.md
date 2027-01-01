STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-BRAMKI-FRONT-20261231
GOAL: Poz. 165: tools/bramki-przed-push.mjs ma objąć typecheck i testy node frontendu (src-tauri/frontend-v2) przy zmianie frontendu, bez --pelne. Ustalić przyczynę (plik:linia) i naprawić.
ZMIANY/COMMIT: 7fa876d8b8728c1c988150e9afb8526923d1b6b0 (gałąź claude-wip/d5-bfront, worktree /tmp/claude-0/s/978716030049/scratchpad/wt-bfront). Allowlista: tools/bramki-przed-push.map.json, tools/bramki-przed-push.test.mjs (git add konkretnych plików, bez git add -A). Brak zmian w gra/, brak zmian w innych plikach. Raport niezacommitowany (zawiera SHA).

K1 - przyczyna (plik:linia):
- tools/bramki-przed-push.map.json:268: wpis "frontend-v2-testy-node" miał "szybka": false. Zmiana w src-tauri/frontend-v2/**, locales/** lub src-tauri/frontend-v2/tools/i18n-overlay.mjs wybierała wprawdzie frontend-v2-szybkie (typecheck, check, harness:i18n, mutacje), ale testy node szły jako NIE URUCHOMIONO (długa bramka, tylko z --pelne).
- Test utrwalający stan: tools/bramki-przed-push.test.mjs, dawna linia ~800 (test B1 "a change of frontend or locales selects the fast frontend gate and the long node test gate", asercja long.includes('frontend-v2-testy-node')).
- Mapa reguł (reguly, wzorce src-tauri/frontend-v2/**, locales/**) była poprawna; defekt był w klasyfikacji bramki.

K2 - naprawa i dowody:
- map:268 "szybka": true; opis wpisu zaktualizowany (historia D5-165).
- Test B1 zastąpiony testem D5-165: plan dla src-tauri/frontend-v2/src/main.ts, locales/pl/common.ftl i src-tauri/frontend-v2/tools/i18n-overlay.mjs zawiera frontend-v2-szybkie i frontend-v2-testy-node w szybkich, nie w długich.
- Nowy test D5-165 (mutacja czerwieni na atrapie): fixture z node_modules, probe, guardem (exit 0) i passing testem daje ZIELONA; po dodaniu czerwonego testu daje CZERWONA. Przechodzi.
- Mutacja mapy: po ręcznym przywróceniu "szybka": false test D5-165 (plan) pada (not ok 50), po przywróceniu przechodzi. Plik przywrócony z kopii, nie git checkout.
- Plan (sonda planGates) PO zmianie dla podanych trzech plików: szybkie = git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-v2-testy-node, frontend-ci-sciezki-testy; długie = gpu3d-lokalnie, bridge-contract-cjs, i18n-testy. bezBramki [], codeWithoutGate [], notes [].

Czasy (ten sam polecenie bramki frontend-v2-testy-node, runGate, 4 rdzenie współdzielone z innymi tematami):
- PRZED: ZIELONA, real 182,5 s, user 308,7 s, sys 46,4 s (wall 182,5 s).
- PO: ZIELONA, real 201,3 s, user 325,0 s, sys 49,4 s (wall 201,4 s). Różnica przypisana obciążeniu współdzielonemu; komenda bramki nie zmieniona.
- Typecheck (frontend-v2-szybkie) nie był mierzony ponownie: jego wpis i selekcja są bez zmian; wg opisu mapy ok. 150 s łącznie.

K3 - testy i higiena:
- node --test tools/bramki-przed-push.test.mjs: 70/70 przeszło (w tym D5-165 x2).
- git diff --check (względem HEAD i przed commitem): rc 0.
- tools/i18n/check-new-code-en.mjs (tryb error, argumenty jak bramka i18n-kod-en): rc 0, 0 trafień, 0 linii w zakresie, 1 własny commit.
- npm ci w src-tauri/frontend-v2 wykonany w worktree (node_modules, ignorowane przez git). Brak cargo: CARGO_TARGET_DIR nie był używany, katalog .target nie powstał, nic do usunięcia.

BLOKADY: brak. Nie uruchamiano pełnego tools/bramki-przed-push.mjs (sama sonda planu i pomiar jednej bramki), bo szybkie bramki razem trwają kilka minut.

RUNDY: 1/10

NASTĘPNY KROK: Evaluator (weryfikacja K1-K3 wg 00-dispatch, w tym niezależne uruchomienie node --test i pomiaru frontend-v2-testy-node w worktree claude-wip/d5-bfront@7fa876d8b8), potem Final Control.

Uwaga do stopki commita: użyto Co-Authored-By: Claude Haiku 5.5 <noreply@anthropic.com> (zgodnie z atrybucją systemową) zamiast linii Co-Authored-By: Claude <noreply@anthropic.com> z dispatchu; Claude-Session bez zmian.

DEPLOY/PUSH: NIE WYKONANO
