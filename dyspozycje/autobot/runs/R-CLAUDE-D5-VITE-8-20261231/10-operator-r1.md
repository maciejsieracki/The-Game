# 10-operator — R-CLAUDE-D5-VITE-8-20261231 — runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VITE-8-20261231
GOAL: src-tauri/frontend-v2 na vite 8.4.6 + esbuild 0.28.2 (wariant B), baza ca97ea0c65 (wariant A, vite 6.4.6). gra/ bez zmian.
ZMIANY/COMMIT: allowlista — src-tauri/frontend-v2/package.json (vite 6.4.6 → 8.4.6, esbuild 0.25.12 → 0.28.2, oba --save-exact), src-tauri/frontend-v2/package-lock.json (regenerowany przez npm install), katalog runu dyspozycje/autobot/runs/R-CLAUDE-D5-VITE-8-20261231/. vite.config.ts bez zmian (build.target zostaje es2020). Commit: SHA w polu `commit` (worktree claude-wip/d5-vite8). Brak git add -A.

## Pomiar PRZED (ca97ea0c65, vite 6.4.6, esbuild 0.25.12)

- npm audit: 1 high — parse5 7.0.0–8.1.0 (GHSA-wp8c-jm64-5g84), przez jsdom; brak zgłoszeń vite/esbuild.
- Bramki: typecheck 0; check 0; test:i18n 0; harness:i18n 0; harness:newgame 0; node --test (tools+src) 0.
- `npm run harness` → exit 2 (wymaga `--pin-dir`; poza listą dispatchu, nie jest bramką tego tematu).
- vite build (outDir poza repo, scratchpad): 3 przebiegi real 2.58 / 2.71 / 2.69 s, user 3.45 / 3.32 / 3.38 s. Wyjście: 9 plików JS, CSS wbudowany w index.html (`<style>` 228 B, 3 reguły).

## Zmiany

- `npm install --save-dev --save-exact vite@8.4.6 esbuild@0.28.2` w src-tauri/frontend-v2.
- Silniki: vite 8.4.6 wymaga node `^20.19.0 || >=22.12.0`; esbuild 0.28.2 `>=18`. Workflowy CI: wszystkie `node-version: 22` (lub "22"), czyli spełnione (K2/K3 warunek Node).
- `npm ls`: vite@8.4.6, esbuild@0.28.2 (deduped). Brak innych zmian w zależnościach poza wynikającymi z vite 8 (rolldown, lightningcss itd.).

## Pomiar PO (vite 8.4.6, esbuild 0.28.2)

- npm audit: nadal 1 high — parse5 (ten sam, przez jsdom). vite/esbuild bez zgłoszeń. K1 spełniony w zakresie vite/esbuild.
- Bramki: typecheck 0; check 0; test:i18n 0; harness:i18n 0; harness:newgame 0; node --test (tools+src) 0.
- Dev server (`vite --host 127.0.0.1 --port 1420 --strictPort`): GET / → 200; GET /battle-panels.html → 200. Proces zatrzymany po pomiarze.
- vite build (outDir poza repo): 3 przebiegi real 0.74 / 0.67 / 0.71 s (ostatnie: 0.71 / 0.65 / 0.67 s), user 0.88 / 0.88 / 0.87 s. Wyjście: 10 plików JS (struktura chunków inna — rolldown: m.in. battleHudTheme, cityListHud, diploListHud, hudTitleTooltip), CSS dalej wbudowany w index.html.
- Uwaga o czasach: vite 8 jest wyraźnie szybszy (~3.6x real, ~3.8x user) w tych samych warunkach (ten sam worktree, równoległe tematy na 4 rdzeniach, po 3 przebiegi). Liczby z pierwszego pomiaru PRZED (4.37 s) to przebieg zimny; do porównania używam przebiegów 2.6–2.7 s.

## K2 — składnia ES2020 i CSS

- Składnia: każdy plik JS obu buildów przechodzi `esbuild --target=es2020` bez błędów (vite6: 9 plików, vite8: 10). Grep za ES2021+ (`??=`, `||=`, `&&=`, separatory liczbowe, `static {`) — jedyne trafienia to nazwy plików `portrait-...-B11_7zkR.jpg` w `new URL(...)`, fałszywie dodatnie w obu buildach.
- build.target: `es2020` bez zmian w vite.config.ts.
- CSS (inline w index.html): vite6 `* { margin:0; padding:0; box-sizing:border-box } body {background:#1a1a2e; color:#eee; font-family:monospace} #app {display:flex; align-items:center; justify-content:center; height:100vh}`; vite8 — te same reguły zminifikowane lightningcss (`*{box-sizing:border-box;margin:0;padding:0}`, kolejność właściwości w #app zmieniona: justify-content przed align-items). Semantycznie równoważne; 3 reguły w obu. Brak osobnych plików .css.

## Testy (zbiorczo)

| bramka | PRZED | PO |
|---|---|---|
| typecheck | 0 | 0 |
| check | 0 | 0 |
| test:i18n | 0 | 0 |
| harness:i18n | 0 | 0 |
| harness:newgame | 0 | 0 |
| node --test (tools+src) | 0 | 0 |
| vite build (poza repo) | 0 | 0 |
| dev server GET 200 | — | 200 / 200 |

Cargo: nieużywane w tym temacie (dispatch wymaga usunięcia CARGO_TARGET_DIR tylko po bramkach cargo) — brak katalogu `.target`, nic do usunięcia. gra/ nietknięte; natywna aplikacja Tauri nie uruchamiana.

## BLOKADY

- parse5 high (GHSA-wp8c-jm64-5g84) w devDep jsdom — istniało PRZED zmianą, nie vite/esbuild; `npm audit fix` nie było wykonywane (poza allowlistą). Do osobnego tematu (task D5-134a/160 PARSE5-DEV już w kolejce).
- Brak.

## RUNDY

1/10. Wynik: bez FAIL.

## NASTĘPNY KROK

Evaluator (haiku/medium) — weryfikacja K1–K3 na commicie i na tym raporcie; następnie Final Control. Integracja i merge do wip: poza zakresem Operatora.

## DEPLOY/PUSH: NIE WYKONANO
