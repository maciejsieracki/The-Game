# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — DODATEK orkiestratora, RUNDA 3/5 (2026-12-07)
Zadanie = sekcja „DOPISEK RUNDA 4” na końcu 00-dispatch.md (wiążąca). BAZA KODU: 8f35ccfc622cefc2acd4762e32eb8883a814bdc8 (gałąź origin autobot-wip/BATSALVO-r3). Baza porównawcza testów: refs/keep/BATLOCK-r3-cand 17743c20e. Runda 4/5, Operator SONNET.
ŚRODOWISKO: Node/TS w gra/; zakaz npm run build/dev/export-data; kompilacja tylko tsc --noEmit; testy node tools/<nazwa>-test.cjs; długie przebiegi przez nohup, ≤590 s na komendę Bash. Dysk bywa wąskim gardłem (4 workflowy naraz): jedna kopia node_modules (npm ci --ignore-scripts) i dowiązania; usuń kopie po bramkach.
MODEL: Operator SONNET (uzasadnienie w dopisku r4).
