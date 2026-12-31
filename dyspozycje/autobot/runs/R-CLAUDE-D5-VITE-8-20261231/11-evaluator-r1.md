# 11-evaluator — R-CLAUDE-D5-VITE-8-20261231 — runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VITE-8-20261231
GOAL: src-tauri/frontend-v2 na vite 8.4.6 + esbuild 0.28.2 (wariant B), baza ca97ea0c65. gra/ bez zmian.
ZMIANY/COMMIT: ocenany commit 70448408c86c53ae4a80c40211f68e22f95e4a29 (gałąź claude-wip/d5-vite8). Diff względem bazy ca97ea0c65: 4 pliki — src-tauri/frontend-v2/package.json (vite 6.4.6 → 8.4.6, esbuild 0.25.12 → 0.28.2, wersje dokładne), src-tauri/frontend-v2/package-lock.json, dyspozycje/autobot/runs/R-CLAUDE-D5-VITE-8-20261231/00-dispatch.md, 10-operator-r1.md. Zakres mieści się w allowliście (package.json, package-lock.json, katalog runu). vite.config.ts bez zmian. gra/ bez zmian. Brak plików spoza allowlisty.
TESTY (świeży worktree detach 70448408c8, npm ci, Node v22.24.0, npm 10.9.9):
- K1 package.json: `"vite": "8.4.6"`, `"esbuild": "0.28.2"` (dokładne). Lock: node_modules/vite 8.4.6, esbuild 0.28.2 (engines vite `^20.19.0 || >=22.12.0`, esbuild `>=18`). npm audit: 1 high — parse5 7.0.0–8.1.0 (GHSA-wp8c-jm64-5g84) przez jsdom; ten sam wynik na bazie ca97ea0c65, czyli zgłoszenie istniało przed zmianą. Brak zgłoszeń vite/esbuild. Zmiany w locku (91 pozycji) dotyczą łańcucha vite/esbuild: rollup → rolldown 1.6.0, lightningcss 1.33.0, postcss 8.5.31 → 8.5.35, source-map-js 1.2.2 → 1.3.0, esbuild 0.25.12 → 0.28.2 z bindingami, usunięty @napi-rs/lzma-linux-x64-gnu. Brak zmian wersji jsdom/parse5/typescript.
- K2 build.target: vite.config.ts `target: 'es2020'` bez zmian. Build vite 8 (poza repo, outDir w scratchpadzie): 10 plików JS, index.html z inline CSS. Build vite 6 z bazy: 9 plików JS. Każdy plik JS vite 8 przechodzi `esbuild --target=es2020` bez błędów. Grep po ES2021+ (logical assignment `??=` `||=` `&&=`, separatory liczbowe, static blocks, prywatne pola) nie daje trafień składniowych; trafienia `1_7`/`8_3` to nazwy plików portretów, a `await` występuje tylko w ciałach funkcji async (tak samo w buildzie vite 6).
- K2 CSS (inline w index.html): vite 6 — 3 reguły w formie rozwiniętej (`* {margin:0;padding:0;box-sizing:border-box}`, `body {background…}`, `#app {display:flex; align-items:center; justify-content:center; height:100vh}`). vite 8 — `<style>*{box-sizing:border-box;margin:0;padding:0}body{color:#eee;background:#1a1a2e;font-family:monospace}#app{justify-content:center;align-items:center;height:100vh;display:flex}</style>`. Semantycznie równoważne (kolejność deklaracji bez wpływu, to te same wartości). Zgodne z pomiarem Operatora.
- K3 bramki (wszystkie exit 0 na 70448408c8): typecheck; typecheck:harness; check (w tym verify-port-completeness: src=301 bez_wpisu=0); test:i18n; harness:i18n (wynik ok); harness:newgame (WYNIK: PASS, nieoczekiwane=0 wg baseline); node --test na wszystkich 94 plikach *.test.mjs z src/ i tools/ (lista jak w CI frontend-v2.yml): tests 910, pass 904, fail 0, skipped 6 (istniejące skipy, nie nowe).
- K3 dev server: `vite --host 127.0.0.1 --port 1437 --strictPort` → GET / 200, GET /battle-panels.html 200 (port 1437 zamiast 1420 — świadomie, żeby nie kolidować z równoległymi tematami; proces zatrzymany).
- K3 Node w CI: wszystkie workflowy `node-version: 22` (lub "22"); w repo nie ma nvm/.nvmrc/Dockerfile z Node 18–20. Warunek ^20.19 || >=22.12 spełniony.
- Operator zmierzył też czasy build (vite 8 ~0.7 s real vs vite 6 ~2.7 s real, ten sam warunek). Nie weryfikowałem ponownie czasów, bo nie są kryterium.
- Cargo: nieużywane, brak katalogu .target do usunięcia. Nie uruchamiano natywnej aplikacji Tauri.
BLOKADY: brak blokad tematu. Zewnętrzne: parse5 high w devDep jsdom (pre-existing, poza zakresem, operator zgłosił jako osobny temat PARSE5-DEV).
RUNDY: 1/10. Wynik: bez FAIL.
NASTĘPNY KROK: Final Control (sprawdzenie zgodności raportu z allowlistą i wynikami tej oceny); następnie integracja orkiestratora. Evaluator nie integruje.
DEPLOY/PUSH: NIE WYKONANO

## Uwagi (nie blokują)
1. Dowód składni ES2020 jest oparty na esbuild i grepie, nie na pełnym parserze ECMAScript 2020 (w środowisku nie było acorn). Wynik zgodny z oczekiwaniem, ale to dowód pośredni.
2. Zmiana podbija vite do 8 — minimum Node 20.19 jest wpisane w engines; CI na Node 22 pokrywa to, lokalne środowiska developerów poniżej 20.19 nie zadziałają z dev/build.
3. Zmienił się układ chunków JS (10 zamiast 9 plików) i kolejność właściwości CSS; nie wpływa na zachowanie wg bramek harness:newgame i harness:i18n.

## Sprzątanie
Worktree oceny (detach 70448408c8) i worktree bazowy (detach ca97ea0c65) usunięte; katalogi wyjściowe builds i logi oceny usunięte z scratchpadu. Nie utworzono katalogu .target. Commitów, pushów, merge i PR nie wykonano.
