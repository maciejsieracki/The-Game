# 00-dispatch — R-CLAUDE-KATALOG-K2-B-20261221 (implementacja część B, SONNET)

GOAL: front kreatora nowej gry (src-tauri/frontend-v2/src, m.in. newGameFlow/newGameCatalog/commands.ts — znajdź miejsca, które dla macierzy
cywilizacja×epoka wołają get_new_game_catalog pojedynczo dla civAvailableAtEpoch) przełącza się na JEDNO wywołanie z `civ_availability_batch`
i czyta `newGameCatalog.civAvailabilityBatch` (kontrakt z K2-A, commit de3881404; raport dyspozycje/autobot/runs/R-CLAUDE-KATALOG-K2-A-20261221/).
Semantyka UI bez zmian (parytet z webem pin 07d2fbd72). Typy TS zawężone (bez `as unknown as`), test .test.mjs: batch ↔ dotychczasowe wyniki,
pomiar liczby wywołań IPC przy otwarciu kreatora (przed/po).
Allowlista: src-tauri/frontend-v2/src/** i jej testy. Bez zmian w rust-port/.
Bramki: npx tsc --noEmit, wszystkie *.test.mjs, npm run check, harness:mapa-duza (jeśli dotyczy), git diff --check. node_modules jest symlinkiem — nie instaluj.
Bez pushu, PR, merge, deploy.
