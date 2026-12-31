# 13 — Final Control — R-CLAUDE-D5-VITE-8-20261231 — runda 1/10

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VITE-8-20261231
GOAL: src-tauri/frontend-v2 na vite 8.4.6 + esbuild 0.28.2 (wariant B), baza ca97ea0c65 (wariant A, vite 6.4.6). gra/ bez zmian.
ZMIANY/COMMIT: weryfikowany stan 70448408c86c53ae4a80c40211f68e22f95e4a29 (gałąź claude-wip/d5-vite8). Diff względem ca97ea0c65 (merge-base = baza, baza jest przodkiem): src-tauri/frontend-v2/package.json (4 linie: esbuild 0.25.12→0.28.2, vite 6.4.6→8.4.6), src-tauri/frontend-v2/package-lock.json (983 linie), katalog runu dyspozycje/autobot/runs/R-CLAUDE-D5-VITE-8-20261231/ (00, 10). Zakres mieści się w allowliście. vite.config.ts bez zmian. gra/: 0 zmian. `git diff --check`: czysto.
TESTY: patrz tabela K1–K3 poniżej.
BLOKADY: brak blokad wykonania. Nie uruchamiano natywnej aplikacji Tauri, cargo, ani pushów. Worktree FC usunięty po pomiarach.
RUNDY: 1/10. Zarzuty: brak. Odpowiedzi na zarzuty: brak. Werdykt: brak wad wymagających kolejnej rundy.
NASTĘPNY KROK: integracja orkiestratora (poza zakresem Final Control). Bez merge/PR/push.
DEPLOY/PUSH: NIE WYKONANO

## Tabela kryteriów końca (K1–K3) — pomiar na 70448408c8

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: package.json na vite 8.4.6 i esbuild 0.28.2 | `git show 70448408:src-tauri/frontend-v2/package.json`: `"esbuild": "0.28.2"`, `"vite": "8.4.6"` (wersje dokładne, bez ^) | spełnione |
| K1b: lock na tych wersjach | `package-lock.json` root devDependencies: vite 8.4.6, esbuild 0.28.2; `node_modules/vite` 8.4.6; `node_modules/esbuild` 0.28.2. `npm ci` przeszedł (lock zgodny z package.json). `npm ls vite esbuild`: vite@8.4.6, esbuild@0.28.2 (deduped) | spełnione |
| K1c: npm audit bez zgłoszeń vite/esbuild | `npm audit --json` w świeżym worktree po `npm ci`: total 1 (high), jedyne zgłoszenie parse5 7.0.0–8.1.0 (przez jsdom, jsdom nie zmieniony w diffie). Brak wpisów vite/esbuild/rolldown/lightningcss | spełnione |
| K2a: build.target zostaje es2020 | `vite.config.ts` bez zmian w diffie; odczyt pliku: `build.target: 'es2020'` | spełnione |
| K2b: składnia JS na zbudowanym dist (ES2020) | `npx vite build --outDir <scratchpad>/dist-v8 --emptyOutDir` (poza repo): exit 0, 10 plików JS. Skan tokenów ES2021+ (`??=`, `||=`, `&&=`, separatory `1_000`, `static {`, `replaceAll`, `.at(-`, `Promise.any`, `WeakRef`, `#x in`) w plikach JS: jedyne trafienia to ciągi w nazwach plików `portrait-…-B11_7zkR.jpg` i `hero-intro`, czyli fałszywie dodatnie. `esbuild --target=es2020` na każdym pliku JS: 0 błędów | spełnione (z ograniczeniem, patrz uwaga 2) |
| K2c: CSS na zbudowanym dist | Inline `<style>` w `dist-v8/index.html`: `*{box-sizing:border-box;margin:0;padding:0}body{color:#eee;background:#1a1a2e;font-family:monospace}#app{justify-content:center;align-items:center;height:100vh;display:flex}`. Baza ca97ea0c65 `index.html` L32–36: te same 3 reguły i te same wartości, nierozwinięte; różnice to minifikacja i kolejność właściwości (semantycznie równoważne) | spełnione |
| K3a: typecheck | `npm run -s typecheck` → exit 0 | spełnione |
| K3b: check | `npm run -s check` → exit 0 | spełnione |
| K3c: test:i18n | `npm run -s test:i18n` → exit 0 | spełnione |
| K3d: node --test (lista z CI frontend-v2.yml) | `node --test <8 plików z workflow>` → tests 42, pass 42, fail 0, exit 0 | spełnione |
| K3e: harness:i18n | `npm run -s harness:i18n` → exit 0 | spełnione |
| K3f: harness:newgame | `npm run -s harness:newgame` → exit 0 | spełnione |
| K3g: vite build poza repo | patrz K2b → exit 0 | spełnione |
| K3h: dev server GET 200 | `vite --host 127.0.0.1 --port 14321 --strictPort` (v8.4.6): `GET /` → 200, `GET /battle-panels.html` → 200; proces zatrzymany | spełnione |
| K3i: Node w CI spełnia ^20.19 \|\| >=22.12 | `engines` vite 8.4.6 w locku: `^20.19.0 \|\| >=22.12.0`. CI: frontend-v2.yml `actions/setup-node` `node-version: 22`; pozostałe workflowy również 22 lub "22". Lokalny Node v22.24.0 | spełnione |
| K3j: brak `npm run build`/`dev` w gra/ | nie wykonano w gra/; `gra/` bez zmian w diffie | spełnione |

Kryteriów niemierzalnych: brak.

## Zarzuty

Brak zarzutów i brak odpowiedzi, więc rozstrzygnięć NAPRAW / ODDAL / DO DECYZJI CZŁOWIEKA nie ma.

## Uwagi (bez wpływu na werdykt)

1. parse5 high (GHSA-wp8c-jm64-5g84) w devDep jsdom istnieje przed zmianą i nie należy do zakresu vite/esbuild. Osobny temat jest w kolejce (D5-134a / 160 PARSE5-DEV).
2. Kontrola ES2020 jest pośrednia: w repo nie ma parsera ES2020 (acorn w node_modules brak). Wynik to: transform esbuild z `--target=es2020` bez błędów oraz skan tokenów ES2021+. Nie wykryto ich realnych wystąpień.
3. Struktura chunków się zmieniła (vite 6: 9 plików JS; vite 8 / rolldown: 10 plików). Nie jest to kryterium K1–K3, ale warto mieć to na uwadze przy porównywaniu paczki w Windows CI (D5-147).
4. Operator podał wynik `npm run harness` = exit 2 (wymaga `--pin-dir`); poza listą bramek tematu, potwierdzone jako nieobjęte K3.
5. Pomiary czasu buildu (vite 8 ~3.6x szybszy) nie są kryterium i nie były weryfikowane niezależnie.
