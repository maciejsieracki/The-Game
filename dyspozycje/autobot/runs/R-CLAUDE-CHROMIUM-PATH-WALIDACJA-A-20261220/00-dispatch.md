# Dispatch — R-CLAUDE-CHROMIUM-PATH-WALIDACJA-A-20261220 (porządek, jednoczęściowy) · runda 1/5
Źródło: nit FC tematu HARNESS-NEWGAME-A (task Q32). Modele: SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = SHA commitu tego dispatchu.
GOAL: `src-tauri/frontend-v2/tools/dom-harness/chromium-path.mjs` — gdy ustawiono `CHROMIUM_PATH` (lub inną jawną zmienną, którą plik już honoruje), a plik nie istnieje (`existsSync`), skrypt kończy się czytelnym komunikatem (co ustawiono, czego brak) i `exit 2`, zamiast późnego błędu Playwright. Zachowanie bez zmiennej — bez zmian.
ALLOWLISTA: tylko `chromium-path.mjs` (+ ewentualny mały self-test w tym samym katalogu, nowy plik). Zakaz: run-newgame*, run-mapa-duza.mjs, package.json, src/**, gra/, Rust (równolegle trwa HARNESS-NEWGAME-B).
Kryteria końca: `CHROMIUM_PATH=/nie/ma npm run harness:mapa-duza` → rc=2 z komunikatem; bez zmiennej `npm run harness:mapa-duza` rc=0; `npx tsc --noEmit` bez nowych błędów; `git diff --check`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
