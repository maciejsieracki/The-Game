# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — DODATEK orkiestratora, RUNDA 2/5 (2026-12-07)
Zadanie tej rundy = sekcja „DOPISEK RUNDA 2” na końcu 00-dispatch.md (czytaj ją w całości, jest wiążąca).
BAZA KODU: kandydat r1 a02c5970644d358a99fbc68846f3956b7cd96a86 (refs/keep/BATSALVO-r1-cand; git fetch origin refs/keep/*:refs/keep/* jeśli ref niedostępny — gałąź wip jest w origin). Raporty r1: Operator eac93ff7c, Evaluator 4aa158fcf, Final Control ecca5d956 (w repo pod dyspozycje/autobot/runs/<ID>/).
ŚRODOWISKO: Node/TS w gra/; zakaz npm run build/dev/export-data w gra/; kompilacja tylko `node ./node_modules/typescript/bin/tsc --noEmit`; testy `node tools/<nazwa>-test.cjs`; budowa dla przeglądarki wyłącznie vite build --outDir /tmp/... Dysk: czyść worktree/target po bramkach. Harness bitew: trudność 1,0 w domyślnym harnessie — do pomiarów ustaw 1,05 jak w battle-engagement-lock-measure.cjs.
MODEL: Operator HAIKU (runda 2; Sonnet dopiero po drugiej nieudanej rundzie Haiku).
