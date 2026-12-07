# R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1 — DODATEK orkiestratora, RUNDA 3/5 (2026-12-07)
Zadanie tej rundy = sekcja „DOPISEK RUNDA 3” na końcu 00-dispatch.md (wiążąca; wcześniejsze dopiski r2 tylko jako kontekst).
BAZA KODU: d6a113d3d7c619a46e01ac410ab30fd0147b91f7 (gałąź origin autobot-wip/WORLDDETAIL-r2). Raporty: 10-operator (275d1f4d2), 30-obrona (d6a113d3d), 50-final-control (eefe37ac9) w runs/<ID>/ na gałęzi dispatchów.
ŚRODOWISKO: Node/TS w gra/; zakaz npm run build/dev/export-data; kompilacja tylko tsc --noEmit; build przeglądarkowy tylko vite build --outDir /tmp/...; testy node tools/<nazwa>-test.cjs. Dysk: czyść /tmp i worktree po bramkach. Maszyna bywa obciążona (4 workflowy) — długie testy przez nohup, ≤590 s na komendę.
MODEL: Operator HAIKU.
