# 13-final-control-r1 — R-CLAUDE-D5-VITE-6-20261231

STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-VITE-6-20261231
GOAL: D5-133/139 (wariant A): src-tauri/frontend-v2 na vite 6.4.6 + esbuild 0.25.12; gra/ bez zmian; build.target jawnie zachowany; minimum webview nie rośnie.
ZMIANY/COMMIT: stan oceniany 9188c59d6bdae4c4af55734d7d63b2b41e368d98 (claude-wip/d5-vite6). merge-base z rust-port-wip/civ3-claude-20261220 = 831c6d115e. Zakres `git diff 831c6d115e 9188c59d6b` (bez katalogu runu): src-tauri/frontend-v2/package.json (2 linie: esbuild 0.21.5→0.25.12, vite 5.4.21→6.4.6), src-tauri/frontend-v2/package-lock.json (vite/esbuild i zależności: @esbuild/netbsd-arm64, @esbuild/openbsd-arm64, @esbuild/openharmony-arm64, fdir, picomatch, tinyglobby, vite 6.5.0/4.0.7/0.2.17 jako nowe wpisy transitive). Zakres mieści się w allowliście (package.json, package-lock.json, katalog runu). vite.config.ts NIEZMIENIONY. Brak zmian w gra/ (`git diff --stat` poza runem: tylko dwa pliki frontendu). `git diff --check` czysto.
TESTY: patrz tabela K1–K3 niżej. Wszystkie bramki exit 0 w świeżym worktree na 9188c59d6b (po `npm ci --ignore-scripts`, Node v22.24.0, npm 10.9.9).
BLOKADY: brak blokad dla zakresu K1–K3. Kryteriów niezmierzalnych: brak.
RUNDY: 1/10
NASTĘPNY KROK: integracja orkiestratora (poza FC, bez pusha/PR/mergu przez tę rolę); parse5 jako D5-134a poza tym tematem.
DEPLOY/PUSH: NIE WYKONANO

## Zarzuty

Zarzut 1 (brak wad w zakresie tematu, notki 1 i 2): ODDAL. Zweryfikowane samodzielnie: zakres zmian zgodny z allowlistą i GOAL, brak defektu w zakresie tematu (K1–K3 spełnione, patrz tabela). Brak odpowiedzi w dispatchu, więc zarzut liczy się jak PRZYJMUJĘ (§3c pkt 2); odpowiedź obrony z commita 9188c59d6b (12-obrona-r1.md) też przyjmuje zarzut 1.
- Notka 1 (parse5 HIGH w npm audit, transitive, dev-only): ODDAL. Potwierdzone: po zmianie `npm audit` = 1 zgłoszenie, parse5 7.0.0–8.1.0, isDirect=false, bez vite/esbuild. Poza allowlistą tematu, sprawa D5-134a; nie blokuje integracji tego tematu.
- Notka 2 (wymaganie Node dla vite 6 vs CI): ODDAL (kontrola wykonana i zgodna). `node_modules/vite/package.json` engines: `^18.0.0 || ^20.0.0 || >=22.0.0`; esbuild 0.25.12 `>=18`. `git show 9188c59d6b:.github/workflows/frontend-v2.yml` linia 97 `actions/setup-node@v5`, linia 99 `node-version: 22`. Node 22 spełnia wymaganie vite 6. Uwaga: wymaganie vite 5 nie było porównywane, bo nie jest potrzebne do oceny (vite 5 jest porzucony w tym temacie).

## Tabela kryteriów końca (K1–K3 z dispatchu; brak dopisków rund)

| kryterium | pomiar (polecenie i wynik) | wynik |
|---|---|---|
| K1a: package.json na vite 6.4.6 i esbuild 0.25.12 | `grep` devDependencies: `"esbuild": "0.25.12"`, `"vite": "6.4.6"`; `npm ls vite esbuild`: `vite@6.4.6 → esbuild@0.25.12 deduped`; `node -e require(vite/package.json).version` = 6.4.6, esbuild = 0.25.12 | spełnione |
| K1b: lock na tych wersjach | `package-lock.json`: `node_modules/vite` version 6.4.6, `node_modules/esbuild` version 0.25.12 | spełnione |
| K1c: npm audit bez zgłoszeń vite/esbuild | `npm audit --json`: total 1 (high 1): parse5 7.0.0–8.1.0, isDirect=false; brak wpisów vite/esbuild | spełnione (parse5 poza zakresem, D5-134a) |
| K2a: build.target ustawiony jawnie, taki jak efektywny dziś | `vite.config.ts` linia 15 `target: 'es2020'`; `git diff 831c6d115e 9188c59d6b -- vite.config.ts` pusty; vite 5 build w base worktree też z `es2020` | spełnione |
| K2b: dowód przed/po w raporcie | build base (vite 5.4.21, worktree 831c6d115e) vs new (vite 6.4.6, 9188c59d6b), `vite build --outDir <scratchpad>`: obie 59 plików, ta sama lista nazw poza hashami chunków (cityListMount, cityPanelMount, diploListMount, index, leaderPortraits, newGameFlow, uiParams); `cmp` wszystkich plików CSS: identyczne; `grep` ES2021+ (`??=`, `\|\|=`, `&&=`, `static {`): 0 w obu; `?.`: 556 w obu; `allSettled`: 1 w base, 0 w new (helper preload vite 6 zmieniony, zgodnie z 10-operator-r1.md) | spełnione |
| K2c: minimum webview nie rośnie | target es2020 bez zmian; skan składni ES2021+ w new = 0 (skan regexowy, nie parser; ograniczenie metody, bez wpływu na wynik, bo target jawny) | spełnione |
| K3a: typecheck | `npm run -s typecheck` (tsc --noEmit): exit 0 | spełnione |
| K3b: check | `npm run -s check`: exit 0 | spełnione |
| K3c: test:i18n | `npm run -s test:i18n`: exit 0 | spełnione |
| K3d: node --test | `node --test`: tests 910, pass 904, fail 0, skipped 6, cancelled 0; 94 pliki *.test.* | spełnione |
| K3e: harness:i18n | `npm run -s harness:i18n`: exit 0 | spełnione |
| K3f: harness:newgame | `npm run -s harness:newgame`: exit 0 | spełnione |
| K3g: vite build poza repo | `npx vite build --outDir <scratchpad>/fc-dist-new --emptyOutDir`: exit 0, vite v6.4.6, 59 plików | spełnione |
| K3h (dodatkowo): typecheck:harness | `npm run -s typecheck:harness`: exit 0 | spełnione |
| Ograniczenia K3 | nie uruchomiono npm run build/dev w gra/ (zakaz); nie uruchomiono natywnej aplikacji Tauri; Cargo nie był używany | zgodne z dispatchem |

Kryteria niezmierzalne: brak.

## Uwagi (bez wymogu poprawki przed integracją)

1. Operator (10-operator-r1.md) podaje `vite.config.ts:14` dla `target: 'es2020'`; faktyczna linia to 15. Nit w raporcie operatora, bez wpływu na wynik.
2. Gałąź claude-wip/d5-vite6 zawiera katalog runu w 3 commitach (00-dispatch, 10-operator, 12-obrona); allowlista katalogu runu dopuszcza to.
3. Worktree tymczasowe (fc-LAUDE-D5-VITE-6-20261231-r1, fc-base-r1) usunięte; node_modules w nich usunięte razem z worktree; katalogi dist w scratchpadzie usunięte; katalog .target Cargo nie powstał.

## Odnotowany stan procesu

- Do rozstrzygnięcia: brak.
- DEPLOY/PUSH: NIE WYKONANO. Nie pushowano, nie tworzono PR, nie mergowano, nie zmieniano gra/.
