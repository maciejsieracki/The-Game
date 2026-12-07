# R-WEB-BATTLE-HYBRID-SALVO-THROW-THEN-STRIKE-Q1 — DODATEK orkiestratora, RUNDA 3/5 (2026-12-07)
Zadanie = sekcja „DOPISEK RUNDA 3” na końcu 00-dispatch.md (wiążąca). BAZA KODU: e35a2b8ace04b080b2f4a3cd6c2ff1a85bc82c24 (gałąź origin autobot-wip/BATSALVO-r2). Raporty r1/r2 w runs/<ID>/ (10, 20, 30, 50). Baza porównawcza testów: refs/keep/BATLOCK-r3-cand = 17743c20e.
ŚRODOWISKO: Node/TS w gra/; zakaz npm run build/dev/export-data; kompilacja tylko tsc --noEmit; testy node tools/<nazwa>-test.cjs; długie przebiegi przez nohup, ≤590 s na komendę Bash. Dysk bywa wąskim gardłem (4 workflowy naraz): jedna kopia node_modules (npm ci --ignore-scripts) i dowiązania; usuń kopie po bramkach.
MODEL: Operator SONNET (uzasadnienie w dopisku r3).
