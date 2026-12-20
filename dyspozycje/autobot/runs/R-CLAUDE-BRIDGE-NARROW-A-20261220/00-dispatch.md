# Dispatch — R-CLAUDE-BRIDGE-NARROW-A-20261220 (część A z 2) · runda 1/5
Źródło: kolejka Q3 (uwaga FC porządków A). Modele: Operator/Obrona/Evaluator/FC = SONNET.
BAZA: rust-port-wip/civ3-claude-20261220 = 25b98c24d (parity-v2 c1038bf29 + porządki A/B + CI-WINDOWS-A).
GOAL: zawężony typ odpowiedzi mostu w froncie (`src-tauri/frontend-v2/src/controller/commands.ts` ok. l. 90-98, `BridgeResponse`) oraz test typów `_NarrowResponse` odpowiadają dokładnie strukturze odpowiedzi Rust (`bridge.rs` — pole `newGameCatalog` i pozostałe), bez osłabiania asercji równości typów (Equal) i bez `any`/`as unknown as`.
Zakres: odczytaj strukturę odpowiedzi w Rust (grep `newGameCatalog`, `BridgeResponse` w src-tauri / rust-port), uzupełnij typ TS i typetest; jeśli istnieją inne rozjazdy pól między Rust a zawężonym typem — wypisz je w raporcie, a naprawiaj tylko te, które dotyczą odpowiedzi `engine_command`.
ALLOWLISTA: `src-tauri/frontend-v2/src/controller/commands.ts`, plik typetestu z `_NarrowResponse` (znajdź grep), ewentualnie testy w `src-tauri/frontend-v2/src/**/*.test.mjs`. Zakaz: Rust, gra/, manifest repin.
Kryteria końca: `npx tsc --noEmit -p .` = 0 błędów; `npm run check` rc=0; `node --test` bez regresji; mutacja (usunięcie pola newGameCatalog z typu) daje błąd tsc w typetest — pokaż; `git diff --check`.
Commit w worktree (autor Claude <noreply@anthropic.com>, ostatnia linia tylko `Claude-Session: https://claude.ai/code/session_01Eq7NKGj1PasjUCd7VCtYbZ`). Bez push/merge/PR.
Część B: wykorzystanie zawężonego typu w miejscach użycia newGameCatalog (usunięcie rzutowań), po integracji A.
