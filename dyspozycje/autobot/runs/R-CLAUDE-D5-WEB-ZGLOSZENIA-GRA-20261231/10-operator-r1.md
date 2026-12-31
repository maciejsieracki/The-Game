STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-ZGLOSZENIA-GRA-20261231
GOAL: Poz. 161: samo sprawozdanie o zgłoszeniach vite/esbuild (i innych z npm audit) w gra/ — warianty i ryzyko. Bez zmian w gra/, bez npm run build/dev w gra/.

ZMIANY/COMMIT: Zmiany tylko w katalogu runu (ten raport). Pliki gra/ nietknięte: `git diff b122257893 -- gra` puste (K3). Próby zmian zależności wykonane wyłącznie na kopiach package.json/package-lock.json w scratchpad (/tmp/claude-0/s/978716030049/scratchpad/webzg-audit/{before,varB,varA,varA2,varC}). Commit: wynik `git commit` w worktree claude-wip/d5-webzg (SHA w StructuredOutput.commit).

## Pomiar PRZED (baza b122257893, gra/package-lock.json, lockfileVersion 3)
`npm audit --package-lock-only --json` — 7 zgłoszeń: critical 1, high 5, moderate 1, low 0. Czas: real 1.10 s, user 0.53 s.

| pakiet | wersja w locku | ścieżka | zakres podatności | kategoria | poprawka wg npm |
|---|---|---|---|---|---|
| vite | 5.4.21 (devDep, bezpośredni, `^5.4.10`) | gra/package.json:24 | <=6.4.5 (critical; m.in. GHSA-4w7w-66w2-5vf9, GHSA-p4f5-76q4-ffq7 "network-exposed dev server RCE", GHSA-9jrq-w75r-8gcw, GHSA-rq7h-c2jc-7f22, GHSA-fx2h-pf6j-xcff; plus launch-editor) | SERWER DEV (`npm run dev`); build `vite build` nie uruchamia serwera | vite 6.4.6 (semver-major od 5) lub 8.4.6 |
| esbuild (zagnieżdżony w vite) | 0.21.5 (`node_modules/vite/node_modules/esbuild`, wymagany przez vite 5 jako `^0.21.3`) | pod vite | <=0.24.2, severity **moderate** wg npm audit (GHSA-67mh-4wv8-2f99: dowolna strona może wysyłać żądania do dev servera) | SERWER DEV | esbuild >=0.25 (przez vite 6 lub override) |
| nanoid | 3.3.14 | dev (transitive) | <=3.3.17 (pętla przy ujemnym/zerowym size) | narzędzia dev/test, nie w grze | 3.3.20 (zmierzone: `npm audit fix --package-lock-only`, bez --force) |
| postcss | 8.5.15 | dev (transitive, vite) | <=8.5.22 (sourceMappingURL czyta dowolne .map) | serwer dev / build tooling | 8.5.35 (zmierzone, j.w.) |
| source-map-js | 1.2.1 | dev (transitive) | 1.0.0–1.2.1 (DoS przez indeksowane source-map) | build tooling | 1.3.0 (zmierzone, j.w.) |
| parse5 | 8.0.1 | dev, tranzytywnie przez jsdom ^29.1.1 (gra/package.json:20; jsdom wymaga `parse5 ^8.0.1`) | 7.0.0–8.1.0 (DoS, severity high) | narzędzia testowe (jsdom) | 8.1.1 (zmierzone, j.w.; mieści się w zakresie jsdom 29.1.1, bez skoku major) |
| undici | 7.28.0 | dev, tranzytywnie przez jsdom ^29.1.1 (gra/package.json:20; jsdom wymaga `undici ^7.25.0`) | 7.0.0–7.30.0 (**23 advisories** w `via` audit.json; m.in. DoS, cache, TLS; severity high) | narzędzia testowe (jsdom) | 7.30.5 (zmierzone, j.w.; bez skoku major, jsdom 29.1.1 bez zmian) |

Ustalenia K1:
- Żaden pakiet z listy nie jest zależnością produkcyjną. Jedyna zależność `dependencies` gry to `three@0.169.0` (bez podatności w audycie).
- Wszystkie zgłoszenia dotyczą łańcucha devDependencies: serwer dev vite/esbuild (SERWER DEV) oraz narzędzia build/test (jsdom, postcss, nanoid, source-map-js). Żaden z nich nie jest ładowany do wydawanej gry w sposób, który by ją wystawiał na atak.
- Wyjątek do sprawdzenia przez właściciela: `vite build` (plik dist, vite-plugin-singlefile) działa po stronie dewelopera/CI. Zgłoszenia vite/esbuild dotyczą serwera dev i jego przesyłania plików, nie wygenerowanego artefaktu. Nie zweryfikowano uruchomieniem (zakaz build w gra/).
- Użycie jsdom (zmierzone `git grep` na b122257893, wzorce `require('jsdom')`/`from 'jsdom'`): 43 pliki w gra/ — `gra/smoke_test.cjs` oraz 42 pliki w `gra/tools/` (w tym ukryte `.smoke-*.cjs`, `.e2e-*.cjs`). W `gra/src` tylko komentarze (`battleScene.ts:2024,9635`; `aiCivPicker.ts:6,12`; `cityPanel.ts:3266`; `empireDetailPanel.ts:1681,1718,1721`). Bezpośrednia deklaracja: `gra/package.json:20` `"jsdom": "^29.1.1"`; parse5 i undici są jego zależnościami tranzytywnymi (lock: `node_modules/jsdom` 29.1.1 → `parse5 ^8.0.1`, `undici ^7.25.0`).
- Użycie vite w gra/ (zmierzone na b122257893): 5 konfiguracji w katalogu gra/ importuje `vite` i `vite-plugin-singlefile`: `gra/vite.config.ts` (jedyna wywoływana przez skrypty: `"dev": "vite"` i `"build": "vite build"`, `gra/package.json:8–9`), oraz `gra/vite.oblezenie-bitwa.config.ts`, `gra/vite.podglad-sektory.config.ts`, `gra/vite.wallpreview.config.ts`, `gra/vite.wonderpreview.config.ts` — te cztery NIE są wywoływane przez skrypty package.json; uruchamiane ręcznie, np. `npx vite build --config vite.oblezenie-bitwa.config.ts` (komentarze `gra/src/oblezenie/main.ts:9,42`). `predev`/`prebuild` (`gra/package.json:6–7`) uruchamiają `tools/bundle-wiki-for-game.cjs`, który nie woła vite (0 trafień). Poza konfiguracjami: 13 konfiguracji vite w `gra/tools/` (w tym ukryte `.zeton-*`, `.zloze-mockup`, `*.vite.config.ts`) oraz `gra/src/vite-env.d.ts:1` (`/// <reference types="vite/client" />`). 125 plików w `gra/tools/` (łącznie z ukrytymi) zawiera `vite build`/`npx vite`/`bin/vite`, w tym harnessy testowe uruchamiające vite build przez execSync. `gra/tools/build-improvepreview.ps1:6` wskazuje `src/improvepreview/vite.improvepreview.config.ts`, którego w drzewie nie ma (odwołanie martwe).
- Vite w CI (zmierzone): żaden workflow nie uruchamia `npm ci`/`npm run build` w katalogu `gra/` (`npm ci`/`npm run build` są w `msrv.yml:144–145`, `rust-lint.yml:264–265`, `tauri-windows.yml:61`, `frontend-v2.yml:105` — katalogi `src-tauri/frontend-v2`, osobny pakiet). `rust-renderer.yml:254` uruchamia `rust-port/renderer/tools/web_compare/build-web.sh`, który w kopii gra/ (git archive pina 07d2fbd72) robi `npm install --no-save --ignore-scripts` (linia 14) — to instaluje devDependencies, w tym vite 5 i jego łańcuch, ale nie uruchamia vite — i buduje bundle przez `esbuild` (linia 23). Playwright z `$WEB_COMPARE_WORK/gra/node_modules` jest używany w `rust-renderer.yml:258–260`. `tools-testy.yml` nie zawiera odwołań do `gra`. Niezweryfikowane: czy któryś test w CI wywołuje `vite build` przez `gra/tools` (nie uruchamiano).
- Audyt npm nie obejmuje gra/ w CI: `.github/workflows/dependency-audit.yml` ma zakres „every tracked Cargo.lock and package-lock.json outside gra/, gra-robocza/ and gra-kanon/” (komentarz, linie 10–11), filtry `"!gra/**"` w `paths` (linia 19 dla pull_request, linia 25 dla push) oraz wykluczenia w skryptach (linie 70 i 105, `grep -vE '^(gra|gra-robocza|gra-kanon)/'`). Zgłoszenia z tego raportu nie są więc wykrywane automatycznie w CI; źródłem jest wyłącznie ten pomiar ręczny.
- Poprawki bez skoku major (zmierzone na kopii `before` w scratchpad, `npm audit fix --package-lock-only --ignore-scripts`, bez --force): 7 → 2 zgłoszenia (zostają tylko vite i esbuild, wymagają vite 8 lub 6). Zmiany w locku: nanoid 3.3.14→3.3.20, postcss 8.5.15→8.5.35, source-map-js 1.2.1→1.3.0, parse5 8.0.1→8.1.1, undici 7.28.0→7.30.5, entities 8.0.0→9.0.0 (tranzytywnie; poza zakresem zgłoszeń, do odnotowania przy wdrożeniu); jsdom 29.1.1 bez zmian. Wynik: plik `fixprobe/package-lock.json` w scratchpad, poza repo.

## Warianty (K2) — wyłącznie lock-only, bez instalacji i bez build
Wszystkie na kopiach w scratchpad; czasy `npm install --package-lock-only` 1–3 s; czas audytu 0.3–0.5 s.
Mapowanie liter: **A = V8** (katalog `webzg-audit/varA`), **B = V6** (`varB`), **C = VC** (`varC`). Dispatch K2 używa liter A/B/C bez ich zdefiniowania; litery przyjęto wg nazw katalogów kopii roboczych, a w tekście używane są nazwy V6/V8/VC.

- **V6 — vite ^6.4.6** (kopia varB): audyt = 5 high (nanoid, parse5, postcss, source-map-js, undici), critical 0, esbuild 0.25.12 (zagnieżdżony) usunięty z podatnego zakresu. Koszt: skok major 5→6 (konfiguracja vite.config.ts, wersje pluginów); vite-plugin-singlefile 2.3.3 deklaruje peer `vite ^5||^6||^7||^8` (zgodny). Ryzyko: nieprzetestowane `vite build` w gra/.
- **V8 — vite ^8.4.6** (kopia varA): audyt = 2 high (parse5, undici); critical i esbuild usunięte; esbuild top-level 0.28.2 (już w devDeps). Koszt: skok major 5→8, wymaga Node `^20.19.0 || >=22.12.0` (engines vite 8.4.6) — trzeba sprawdzić Node w CI i lokalnie; vite 8 używa rolldown zamiast rollup (vite.config.ts używa `build.rollupOptions` — do sprawdzenia). Dodatkowo wariant V8 + jsdom ^31.3.0 (kopia varA2): audyt = 0 zgłoszeń (parse5 8.1.1, undici 8.14.1). Koszt jsdom: skok major 29→31 wyłącznie dla smoke_test.cjs (dev).
- **VC — zostaje vite 5.4.21 + `overrides: {esbuild: ^0.28.2}`** (kopia varC): audyt = 6 zgłoszeń (critical 1: vite; high 5); esbuild naprawiony, vite 5 nie ma poprawki w linii 5.x. Koszt niski, ale zostaje critical w serwerze dev i override wymusza esbuild 0.28 pod vite 5 (zgodność nieprzetestowana). Nie rekomendowane jako rozwiązanie końcowe.

Rekomendacja (K2): **V8** (vite ^8.4.6, + ewentualnie jsdom ^31 dla smoke testu, lub osobno parse5/undici). Usuwa critical i obie podatności esbuild, a pozostałe high są w narzędziach testowych. Przed wdrożeniem wymagane: (1) sprawdzenie wersji Node w CI i lokalnie, (2) `npm run build` w gra/ w osobnym temacie implementacyjnym (poza tym tematem, zgodnie z zakazem), (3) porównanie artefaktu dist. Alternatywa: V6 jako krok pośredni o mniejszym ryzyku skoku major.

Uwaga do spójności: w TASKS (lista Operatora) istnieją już wpisy D5-133a (VITE-6.4.6 dla frontend-v2) i D5-133b (VITE-8 + esbuild 0.28, wybór właściciela „B”) dotyczące frontend-v2. Litery z tamtych wpisów są osobną decyzją i nie są mapowaniem tego tematu; w tym raporcie obowiązuje wyłącznie mapowanie A = V8, B = V6, C = VC z sekcji Warianty. gra/ nadal ma vite 5.4.21.

## Pomiar PO
Ponowny `npm audit --package-lock-only` na bazie: 7 zgłoszeń (bez zmian), real 0.51 s, user 0.50 s (czas w warunkach równoległego obciążenia; porównywalne tylko orientacyjnie). `git diff b122257893 -- gra` puste. Scratch kopie pozostają w scratchpad (poza repo).

TESTY: `npm audit --package-lock-only` przed i po (7 → 7 w bazie; warianty V6 5 high, V8 2 high, V8+jsdom31 0, VC 6). Cargo: nie uruchamiano (temat nie zmienia Rust; CARGO_TARGET_DIR nie utworzony). `npm run build/dev` w gra/: NIE uruchamiano (zakaz). Bramka `git diff --check`: wykonana na pliku raportu.

BLOKADY: brak. Niepewność: warianty V6/V8 nie zostały zbudowane (zakaz build w gra/); ocena zgodności vite 8 z konfiguracją gra/ jest analityczna.

RUNDY: 1/10

NASTĘPNY KROK: Operator Evaluator (ocena K1–K3 i rekomendacji V8). Decyzja właściciela o wariancie i osobny temat implementacyjny po Evaluatorze/Final Control. Nie wymaga decyzji właściciela w tym temacie (rekomendacja gotowa).

DEPLOY/PUSH: NIE WYKONANO
