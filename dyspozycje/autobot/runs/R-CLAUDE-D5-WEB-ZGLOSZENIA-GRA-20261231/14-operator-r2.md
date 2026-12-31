STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-ZGLOSZENIA-GRA-20261231
GOAL: Poz. 161: sprawozdanie o zgłoszeniach vite/esbuild (i innych z npm audit) w gra/ — warianty i ryzyko. Bez zmian w gra/, bez npm run build/dev w gra/.

ZMIANY/COMMIT: Runda 2 — poprawiono `10-operator-r1.md` według ustaleń 1–6 Final Control (punkty poniżej) i dodano ten plik. Zmienione wyłącznie w katalogu runu. `git diff b122257893 -- gra` puste (K3). Commit w worktree claude-wip/d5-webzg, dodane konkretnymi ścieżkami (bez `git add -A`); `11-evaluator-r1.md` (nieśledzony, cudzy) nie został dodany. SHA w polu commit.

## Poprawki wg ustaleń Final Control

1. **jsdom — zakres.** PRZYJMUJĘ. Dowód: `git grep` wzorców `require('jsdom')` / `from 'jsdom'` na b122257893 → 43 pliki w gra/: `gra/smoke_test.cjs` + 42 w `gra/tools/` (w tym ukryte `.smoke-*.cjs`, `.e2e-*.cjs`). W `gra/src` tylko komentarze (`battleScene.ts:2024,9635`; `aiCivPicker.ts:6,12`; `cityPanel.ts:3266`; `empireDetailPanel.ts:1681,1718,1721`). Poprawiono `10-operator-r1.md` linia 25.

2. **undici — liczba.** PRZYJMUJĘ. `audit.json` (before): undici ma 23 unikalne GHSA w `via`. Poprawiono wiersz tabeli w `10-operator-r1.md` na „23 advisories”.

3. **vite — lista użycia.** PRZYJMUJĘ. Konfiguracje importujące `vite`/`vite-plugin-singlefile` w gra/:
   - root (5): `vite.config.ts` (jedyna wywoływana przez skrypty: `"dev": "vite"`, `"build": "vite build"`, `gra/package.json:8–9`); `vite.oblezenie-bitwa.config.ts`, `vite.podglad-sektory.config.ts`, `vite.wallpreview.config.ts`, `vite.wonderpreview.config.ts` — poza skryptami package.json, uruchamiane ręcznie (`npx vite build --config …`, komentarze `gra/src/oblezenie/main.ts:9,42`);
   - `gra/tools/` (13): `.zeton-max`, `.zeton-mockup`, `.zeton-tabliczka` (2), `.zloze-mockup`, `ev-zelazo-pomiar`, `flaga-mp-{diag,ev,op}`, `wojny-kamien-{audyt,ev,fc}`, `wojny-zelazo-audyt` — `*.vite.config.ts`/`vite.config.ts`.
   - `predev`/`prebuild` (`gra/package.json:6–7`) uruchamiają `tools/bundle-wiki-for-game.cjs`, który nie zawiera wywołania vite (0 trafień).
   - Dodatkowo `gra/src/vite-env.d.ts:1` (`vite/client`) i 125 plików w `gra/tools/` (łącznie z ukrytymi) z `vite build`/`npx vite`/`bin/vite`, w tym harnessy uruchamiające vite build przez execSync.
   - Martwe odwołanie: `gra/tools/build-improvepreview.ps1:6` wskazuje `src/improvepreview/vite.improvepreview.config.ts`, którego w drzewie nie ma.

4. **CI — numery linii.** PRZYJMUJĘ. `.github/workflows/dependency-audit.yml`: `"!gra/**"` w linii 19 (pull_request) i 25 (push), nie 18 i 24. Zakres „outside gra/, gra-robocza/ and gra-kanon/” w komentarzu, linie 10–11. Wykluczenia w skryptach: linie 70 i 105.

5. **Wersje napraw.** PRZYJMUJĘ. Zmierzone: `npm audit fix --package-lock-only --ignore-scripts` (bez --force) na kopii `before` w scratchpad (`webzg-audit/fixprobe`, poza repo): 7 → 2 zgłoszenia (zostają vite i esbuild, wymagają vite 8 lub 6). Wersje po naprawie: nanoid 3.3.20, postcss 8.5.35, source-map-js 1.3.0, parse5 8.1.1, undici 7.30.5. Przy okazji zmieniło się `entities` 8.0.0→9.0.0 (tranzytywnie, poza zakresem zgłoszeń). jsdom 29.1.1 bez zmian. Wcześniejsze „npm fix (jsdom 31.x)” dla parse5/undici było błędne: poprawka mieści się w zakresie jsdom 29.1.1, bez skoku major. Tabela w `10-operator-r1.md` zaktualizowana.

6. **vite w CI.** PRZYJMUJĘ, sformułowanie wprost:
   - `rust-renderer.yml:258–260` używa `$WEB_COMPARE_WORK/gra/node_modules` (playwright-core), nie vite.
   - `rust-renderer.yml:254` uruchamia `rust-port/renderer/tools/web_compare/build-web.sh`. Skrypt w kopii gra/ (git archive pina 07d2fbd72) robi `npm install --no-save --ignore-scripts` (linia 14), co instaluje devDependencies, w tym vite 5, ale nie uruchamia vite. Bundle buduje przez `esbuild` (linia 23).
   - Żaden workflow nie robi `npm ci` ani `npm run build` w katalogu gra/. `npm ci`/`npm run build` są w `msrv.yml:144–145`, `rust-lint.yml:264–265`, `tauri-windows.yml:61`, `frontend-v2.yml:105` (katalogi `src-tauri/frontend-v2` lub inne pakiety). `tools-testy.yml` nie zawiera odwołań do `gra`.
   - Niezweryfikowane: czy któryś test CI wywołuje `vite build` przez `gra/tools` (nie sprawdzono pośrednich wywołań).

## Warianty (K2) — bez zmian merytorycznych
V6 (vite ^6.4.6, kopia `varB`): 5 high, 0 critical. V8 (vite ^8.4.6, kopia `varA`): 2 high (parse5, undici). V8 + jsdom ^31.3.0 (`varA2`): 0. VC (vite 5.4.21 + override esbuild ^0.28.2, kopia `varC`): 6 (1 critical, 5 high). Mapowanie liter A/B/C = V8/V6/VC wg nazw katalogów kopii (dispatch nie definiuje liter). Rekomendacja V8 bez zmian, z zastrzeżeniem, że żaden wariant nie został zbudowany (zakaz build w gra/).

## Testy / bramki
- `npm audit --package-lock-only` na bazie: 7 zgłoszeń (critical 1, high 5, moderate 1), bez zmian po edycji raportu.
- `npm audit fix --package-lock-only` na kopii (patrz pkt 5): 2 zgłoszenia.
- `git grep` liczby jsdom (43), vite (5 + 13 konfiguracji), `vite build` w `gra/tools` (125), workflow (linie 19/25, 70/105, 254, 258–260) — zmierzone na b122257893.
- `git diff b122257893 -- gra` puste (K3).
- `git diff --check` na zmienionych plikach: wynik w sekcji commit (bramka uruchomiona przed commitem).
- Cargo: nie uruchamiano (temat nie zmienia Rust); `CARGO_TARGET_DIR` nie utworzony. `npm run build`/`dev` w gra/: NIE uruchamiano.

BLOKADY: brak.
Niepewność: warianty V6/V8 nie zostały zbudowane (zakaz build w gra/), ocena zgodności vite 8 z konfiguracją gra/ jest analityczna. Nie sprawdzono, czy testy CI wywołują vite pośrednio przez `gra/tools`.

RUNDY: 2/10

NASTĘPNY KROK: Evaluator r2 na zmienionych fragmentach `10-operator-r1.md` (linie 14–19, 25–27, 31, 39) oraz tym pliku; następnie Final Control. Bez integracji i bez pushu w tym temacie.

DEPLOY/PUSH: NIE WYKONANO
