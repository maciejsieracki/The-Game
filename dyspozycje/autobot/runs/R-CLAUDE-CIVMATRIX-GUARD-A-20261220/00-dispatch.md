# Dispatch — R-CLAUDE-CIVMATRIX-GUARD-A-20261220 (część A z 2) · runda 1/5
Źródło: kolejka Q4 (uwaga z porządków A). Modele: Operator/Obrona/Evaluator/FC = SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = e0c69b7a1.
GOAL: w `src-tauri/frontend-v2/src/controller/newGameCatalog.ts:394` profil `civMatrixProfile` z odpowiedzi Rust nie jest rzutowany `as unknown as CivMatrixProfileDto`, tylko przechodzi walidację runtime (type guard sprawdzający pełny kształt DTO wg typu `CivMatrixProfileDto` i struktury Rust — znajdź serializację w src-tauri/rust-port, grep `civ_matrix_profile`/`CivMatrixProfile`). Niepoprawny kształt → kontrolowany błąd kontraktu (tak jak inne pola w newGameCatalog.ts), nie cichy przepust.
ALLOWLISTA: `newGameCatalog.ts`, ewentualnie nowy/istniejący `*.test.mjs` w `src-tauri/frontend-v2/src/controller/`. Zakaz: Rust, gra/, manifest repin (jeśli newGameCatalog.ts jest objęty manifestem — `npm run check` musi dalej przejść; zmiana manifestu tylko w razie konieczności i z uzasadnieniem w raporcie).
Kryteria końca: test: poprawny profil przechodzi; brak wymaganego pola / zły typ → błąd kontraktu; `npx tsc --noEmit -p .` = 0; `npm run check` rc=0; `node --test` bez regresji; `grep -n "as unknown as" newGameCatalog.ts` — wynik w raporcie; `git diff --check`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
Część B: pozostałe `as unknown as` w controller/* (jeśli A je wypisze).
