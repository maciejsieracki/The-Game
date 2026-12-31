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
| nanoid | 3.3.14 | dev (transitive) | <=3.3.17 (pętla przy ujemnym/zerowym size) | narzędzia dev/test, nie w grze | npm fix dostępny |
| postcss | 8.5.15 | dev (transitive, vite) | <=8.5.22 (sourceMappingURL czyta dowolne .map) | serwer dev / build tooling | npm fix dostępny |
| source-map-js | 1.2.1 | dev (transitive) | 1.0.0–1.2.1 (DoS przez indeksowane source-map) | build tooling | npm fix dostępny |
| parse5 | 8.0.1 | dev, tranzytywnie przez jsdom ^29.1.1 (gra/package.json:20; jsdom wymaga `parse5 ^8.0.1`) | 7.0.0–8.1.0 (DoS, severity high) | narzędzia testowe (jsdom) | npm fix (jsdom 31.x) |
| undici | 7.28.0 | dev, tranzytywnie przez jsdom ^29.1.1 (gra/package.json:20; jsdom wymaga `undici ^7.25.0`) | 7.0.0–7.30.0 (≈15 zgłoszeń, m.in. DoS, cache, TLS; severity high) | narzędzia testowe (jsdom) | npm fix (jsdom 31.x → undici 8) |

Ustalenia K1:
- Żaden pakiet z listy nie jest zależnością produkcyjną. Jedyna zależność `dependencies` gry to `three@0.169.0` (bez podatności w audycie).
- Wszystkie zgłoszenia dotyczą łańcucha devDependencies: serwer dev vite/esbuild (SERWER DEV) oraz narzędzia build/test (jsdom, postcss, nanoid, source-map-js). Żaden z nich nie jest ładowany do wydawanej gry w sposób, który by ją wystawiał na atak.
- Wyjątek do sprawdzenia przez właściciela: `vite build` (plik dist, vite-plugin-singlefile) działa po stronie dewelopera/CI. Zgłoszenia vite/esbuild dotyczą serwera dev i jego przesyłania plików, nie wygenerowanego artefaktu. Nie zweryfikowano uruchomieniem (zakaz build w gra/).
- Użycie jsdom: tylko `gra/smoke_test.cjs:4` (narzędzie testowe); w `gra/src` brak importu jsdom (trafienia to komentarze). Bezpośrednia deklaracja: `gra/package.json:20` `"jsdom": "^29.1.1"`; parse5 i undici są jego zależnościami tranzytywnymi (lock: `node_modules/jsdom` 29.1.1 → `parse5 ^8.0.1`, `undici ^7.25.0`).
- Użycie vite w gra/: `gra/vite.config.ts` (`vite-plugin-singlefile`, build IIFE `dist`), `gra/src/vite-env.d.ts` (`vite/client`), oraz `gra/package.json` skrypty `dev`/`build`. Vite jest też w CI (`npm run build` w workflow nie zweryfikowany tutaj).
- Audyt npm nie obejmuje gra/ w CI: `.github/workflows/dependency-audit.yml` ma zakres „każdy Cargo.lock i package-lock.json POZA gra/, gra-robocza/ i gra-kanon/” (komentarz, linie 9–11) oraz filtry `!gra/**` w `paths` (linie 18 i 24). Zgłoszenia z tego raportu nie są więc wykrywane automatycznie w CI; źródłem jest wyłącznie ten pomiar ręczny.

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
