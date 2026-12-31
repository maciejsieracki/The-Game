STATUS: PASS-WITH-NOTES
DOMAIN: INFRA
TEMAT: R-CLAUDE-D5-WEB-ZGLOSZENIA-GRA-20261231
GOAL: Poz. 161: sprawozdanie o zgłoszeniach vite/esbuild (i innych z npm audit) w gra/ — warianty i ryzyko. Bez zmian w gra/, bez npm run build/dev w gra/.
ZMIANY/COMMIT: Ocena commita 45305c935fc6ce05e7a31443e495b2824d3f2cd9 (gałąź claude-wip/d5-webzg). Diff względem bazy b122257893: 2 pliki w katalogu runu (00-dispatch.md, 10-operator-r1.md), 75 linii dodanych, zero zmian poza allowlistą. `git diff b122257893 45305c935f -- gra/` puste (K3). Ten raport zapisany jako nieśledzony plik 11-evaluator-r1.md w worktree tematu; niczego nie commitowano.
TESTY:
- K1 zmierzone w świeżym worktree na 45305c935f (usunięty po pracy): `npm audit --package-lock-only --json` w gra/ → total 7 (critical 1, high 5, moderate 1, low 0), zgodnie z raportem operatora. Pakiety i zakresy zgodne: vite 5.4.21 critical <=6.4.5 (isDirect), esbuild 0.21.5 zagnieżdżony w vite moderate <=0.24.2, nanoid, postcss, source-map-js, parse5 7.0.0-8.1.0, undici 7.0.0-7.30.0. Poprawka vite: fixAvailable vite 8.4.6 (semver-major). Lock: `node_modules/vite/node_modules/esbuild` 0.21.5; root devDep esbuild ^0.28.2; `vite` ^5.4.10 w devDependencies.
- K1 klasyfikacja: `dependencies` gra/package.json = tylko three ^0.169.0 (bez podatności). Brak importu jsdom w gra/src (potwierdzone wcześniej przez operatora, nie powtarzano pełnego grep). Użycie jsdom: gra/smoke_test.cjs:4 (narzędzie testowe). vite: gra/package.json:8-9 (skrypty dev/build), gra/vite.config.ts (vite-plugin-singlefile), gra/src/vite-env.d.ts:1 (reference vite/client).
- K2 warianty odtworzone na kopiach package.json/package-lock.json w scratchpad (npm install --package-lock-only --ignore-scripts, potem npm audit --package-lock-only):
  - V6 (vite ^6.4.6): high 5, critical 0, moderate 0 (zgodnie z raportem).
  - V8 (vite ^8.4.6): high 2 (parse5, undici), critical 0 (zgodnie z raportem). Lock: vite 8.4.6, engines node `^20.19.0 || >=22.12.0`, esbuild top-level 0.28.2.
  - VC (vite 5.4.21 + overrides esbuild ^0.28.2): total 6 (critical 1 vite, high 5) (zgodnie z raportem).
  - V8 + jsdom ^31.3.0: total 0; jsdom 31.3.0, undici 8.14.1, parse5 8.1.1 w locku (zgodnie z raportem).
- Grep CI: .github/workflows/dependency-audit.yml wyklucza gra/ z audytu (linie 10-25, 70, 105); rust-renderer.yml używa `$WEB_COMPARE_WORK/gra/node_modules` (linie 258-260) i uruchamia tools/web_compare/build-web.sh (linia 254). Nie zweryfikowano, czy build-web.sh buduje gra/ przez vite build (nie czytano skryptu w tej ocenie).
- Cargo: nie uruchamiano (temat nie zmienia Rust); CARGO_TARGET_DIR nie utworzony (sprawdzone: brak .target w worktree tematu). npm run build/dev w gra/: nie uruchamiano. npm ci: nie wykonano.
- Bramka `git diff --check`: nie wykonano niezależnie w tej ocenie (brak własnego pomiaru; zostaje do powtórzenia przez Operatora po poprawkach).
BLOKADY: brak. Ocena w pełni wykonalna lokalnie; pozostaje wyłącznie zweryfikowanie vite 8 / V6 przez build w gra/ w osobnym temacie implementacyjnym (zgodnie z zakazem tego tematu).
RUNDY: 1/10
NASTĘPNY KROK: Operator poprawia pkt 1 w raporcie (zakres jsdom) i ewentualnie pkt 2-3; po poprawce Evaluator r2 tylko na zmienionych fragmentach. Następnie Final Control. Bez integracji i bez pushu w tym temacie.
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia
1. dyspozycje/autobot/runs/R-CLAUDE-D5-WEB-ZGLOSZENIA-GRA-20261231/10-operator-r1.md, tabela „Pomiar PRZED”, wiersze parse5 i undici: opis „dev, przez jsdom ^8” oraz „dev, przez jsdom ^7.25” jest błędny. Faktyczna zależność w gra/package.json:20 to `"jsdom": "^29.1.1"` (i parse5 8.0.1 / undici 7.28.0 są jej tranzytywnymi zależnościami w locku). Poprawka: zmienić na „przez jsdom ^29.1.1 (gra/package.json:20)”. Raport sam jest spójny w części o V8+jsdom 29→31, ale ta tabela przeczy temu zapisowi.
2. 10-operator-r1.md, sekcja „Warianty (K2)”: nazewnictwo V6/V8/VC zamiast A/B/C z dispatchu (K2 „warianty A/B/C”). Operator wyjaśnił mapowanie w uwagach o D5-133a/b; poprawka opcjonalna: dopisać jedno zdanie „V6=A, V8=B, VC=C wg dispatchu”. Nit.
3. 10-operator-r1.md, sekcja „Ustalenia K1”, punkt o CI: raport pisze „Vite jest też w CI”, ale nie wskazuje, że .github/workflows/dependency-audit.yml celowo wyklucza gra/ z audytu (linie 10-25). To istotne dla ryzyka (gra/ nie ma automatycznego audytu w CI). Poprawka: dopisać ten fakt i linie. Nit.
4. 10-operator-r1.md, tabela „Pomiar PRZED”: esbuild oznaczony jako część „serwer dev”, ale w audycie to severity moderate (nie high/critical). Poprawka: dopisać kolumnę severity albo „moderate” przy esbuild, zgodnie z `npm audit` (6 pozostałych high/critical). Nit.

Nie stwierdzono naruszeń allowlisty, zmian w gra/, zakazanych komend ani błędów w wariantach V6/V8/VC/V8+jsdom.
