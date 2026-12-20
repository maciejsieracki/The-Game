STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV1-UI-FIX-B-20261220
GOAL: tsc 0 błędów bez osłabiania typetestów/kontraktu; dane katalogu Rust nie do innerHTML.
ZMIANY/COMMIT: 016604d49 (8 plików, wszystkie w allowliście; rodzic 40a7ea74f)
TESTY: tsc rc=0; node --test 34/34; vite build rc=0; npm run check: tylko repin-ui3 niezgodnych=2; run-newgame-rust-path 23/23 rc=0; harness:newgame POMINIĘTY (oparty na Evaluatorze: 1194=baza)
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
Weryfikacja:
1. is-ancestor 40a7ea74f→016604d49 OK; diff-stat = 8 plików allowlisty (bridgeTypes.typetest.ts, newGameCatalog/Queries, sessionEvents, main.ts, newGameFlow.ts, main.session-render.test.mjs, run-newgame-rust-path.mjs). Brak bridgeTypes.ts, gra/, rust-port/, src-tauri/src.
2. Kontrakt: Rust BridgeResponse.session_generation: Option<u64>, #[serde(default, skip_serializing_if)], camelCase → TS `sessionGeneration?: number` poprawne; dodane tylko pole w 2 asercjach Equal (EngineResponse, NarrowResponse), nic nie osłabione.
3. Preset: domain/mapgen/params.rs DensityTier {Low,Medium,High}.key() → "low"|"medium"|"high"; bridge.rs from_labels buduje preset wyłącznie przez key() → inne wartości niemożliwe; guard isDensityTier zasadny.
4. Escapowanie: escHtml (&,<,>,",') i elText (textContent) poprawne. Pokryte: nazwa cyw. (cn/dn, 3 miejsca), superJednostka (2), epoch name/flavor/badge, etykiety wierszy ustawień (2), adv-lbl, modelLine, wiersze gp (k/v), kolorHex w medalionie (escHtml już był). Pozostałe innerHTML: stałe/liczby (foreignTypesCount, epochTechSummary stałe, STEP_LABELS stałe, hint z liczbami).
5. Świeży worktree: tsc 0; node 34/34; vite build OK; check jw.; rust-path 23/23 (--pin-dir civ1-a/pin).
6. Worktree usunięty.
Uwagi otwarte:
- harness:newgame nie uruchomiony przez FC (>10 min ryzyko) — opiera się na Evaluatorze/Operatorze (1194/1194 = baza).
- civMatrixProfile: `as unknown as` cast zamiast walidacji kształtu (jak dotąd, kontrakt Rust) — dług, nie regresja.
- Linia 2550 STEP_LABELS (stałe) niescapowana — bezpieczne, bez danych z Rust.
