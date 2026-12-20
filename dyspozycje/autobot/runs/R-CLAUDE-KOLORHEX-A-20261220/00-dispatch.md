# Dispatch — R-CLAUDE-KOLORHEX-A-20261220 (część A z 2) · runda 1/5
Źródło: kolejka Q11. Modele: Operator/Obrona/Evaluator/FC = SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = 25b98c24d.
GOAL: w `src-tauri/frontend-v2/src/**/newGameFlow.ts` wartość `kolorHex` z katalogu Rust trafiająca do `style="border-color:…"` medalionu cywilizacji jest walidowana formatem `#rrggbb` (ewentualnie `#rgb`, jeśli tak przychodzi z Rust — sprawdź źródło katalogu w Rust); wartość niezgodna nie trafia do atrybutu style (fallback zgodny z webem — sprawdź w pinie 07d2fbd72 `git grep -n kolorHex 07d2fbd72 -- gra/src`, jak web wyświetla kolor; jeśli web nie waliduje, fallback = brak deklaracji border-color). Nie da się wstrzyknąć innej deklaracji CSS (np. `red;background:url(x)`).
ALLOWLISTA: `newGameFlow.ts`, test `run-newgame-rust-path.mjs` (lub nowy `*.test.mjs` obok), bez Rust i gra/.
Kryteria końca: test z przypadkami: poprawny kolor → w style; wstrzyknięcie → brak w style; `npx tsc --noEmit -p .` = 0; `npm run check` rc=0; `node --test` bez regresji; `git diff --check`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
Część B: walidacja po stronie Rust katalogu (kolor_hex) — tylko jeśli A wykaże, że Rust nie gwarantuje formatu.
