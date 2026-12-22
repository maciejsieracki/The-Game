# DISPATCH R-CLAUDE-I18N-TEKSTY-UI-B-20261222 (nie-3D: SONNET high wszystkie etapy)
GOAL: część B tekstów UI frontend-v2 → Fluent: lista plików B z raportu A (dyspozycje/autobot/runs/R-CLAUDE-I18N-TEKSTY-UI-A-20261222/raport-10-operator-r1.md) + uwagi Evaluatora/FC A: literały bez diakrytyków (ui/mapUnitHudSkin.ts:17, ui/naukaLabel.ts:3, ui/power-labels.ts:9 i podobne — wyszukaj systematycznie), komunikaty błędów controller/foundFirstCity.ts, saveLoad.ts, fieldPower.ts; test przerysowania aria-label mapy po zmianie języka. PL dosłownie jak web pin 07d2fbd72; EN szkic. Nazwy z danych silnika (cywilizacje itp.) NIE — osobny temat silnika.
ALLOWLISTA: src-tauri/frontend-v2/src/**, src-tauri/frontend-v2/tools/**, locales/**, .github/workflows/frontend-v2.yml, runs/<ID>/. NIE Rust, NIE gra/.
ZROBIONE: I18N-INFRA-A/B, SETTINGS, WYBOR-JEZYKA-A, TEKSTY-UI-A (00dddbc8e).
BRAMKI: typecheck, test:i18n, node --test, npm run check, vite build, harness:newgame (0 nieoczekiwanych), diff --check.
