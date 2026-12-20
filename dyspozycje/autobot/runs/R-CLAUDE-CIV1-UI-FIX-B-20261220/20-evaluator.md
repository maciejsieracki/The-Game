STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV1-UI-FIX-B-20261220
GOAL: tsc 0 błędów bez osłabiania typetestów/kontraktu; dane katalogu Rust nie do innerHTML.
ZMIANY/COMMIT: 016604d49 (8 plików, wszystkie w allowliście; bridgeTypes.ts nietknięty; brak gra/, rust-port/, src-tauri/src).
TESTY (własny worktree): tsc rc=0; node --test controller/*.test.mjs + main.session-render = 34/34; vite build rc=0; npm run check: jedyny zbiór repin-ui3 niezgodnych=2 (identyczny na bazie 40a7ea74f); run-newgame-rust-path 23/23 exit 0; harness:newgame 1194 przypadków / różnic=1194 jsdomErrors=0 (= baza).
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
Ustalenia:
1. Zakres — OK. Diff 8 plików allowlisty, przeczytany w całości; brak zmian poza celem.
2. Kontrakt typetest — OK. bridge.rs:661-664: `session_generation: Option<u64>` + serde(default, skip_serializing_if) + camelCase ⇒ `sessionGeneration?: number`. Dodane tylko pole; Equal<> bez osłabień. UWAGA (poza zakresem, zgłoszone przez Operatora): Rust BridgeResponse ma też `newGameCatalog: Option<NewGameCatalogDto>` (bridge.rs:~685), którego nie ma w Equal-typach — luka kontraktowa do osobnego tematu.
3. Zawężenie presetu do low|medium|high — OK. Rust: WorldGenerationPresetDto (bridge.rs:375-421) wypełnia wszystkie 5 pól (resources/rivers/desert/forest/relief) wyłącznie `DensityTier::key()`; DensityTier to zamknięty enum Low/Medium/High (params.rs:86-100) ⇒ inne wartości niemożliwe. Typ widoku `DensityTierDto = 'low'|'medium'|'high'` (viewmodel/types.ts:1499) już tak stoi. Zachowanie zmienia się tylko dla wartości niemożliwych z Rust (wcześniej dowolny string) — prawidłowa odpowiedź nie jest odrzucana. Web (pin) nie sprawdzany osobno — nie wpływa na ścieżkę Rust.
4. `as unknown as CivMatrixProfileDto` (newGameCatalog.ts:384) — UWAGA (akceptowalne). Rust zwraca pełny CivMatrixProfileDto (bridge.rs:289/319/1073, serializowany `Value`); w TS walidacja to isRecord + civilizationId, reszta zaufana kontraktowi (jak przed zmianą — to tylko jawny cast, zachowanie runtime bez zmian). To maskowanie typu, nie bugfix; pełny guard byłby zmianą zachowania (fixtury z częściowym profilem). Do rozważenia później: runtime guard.
5. main.session-render.test.mjs — OK. Zmieniono tylko sposób ładowania (ts.transpileModule wycinka przed Function, bo main.ts ma teraz typy TS); wycięcie i wywołanie tej samej funkcji `shouldPresentRenderResult`, asercje bez zmian; 3/3 zielone.
6. innerHTML — OK. escHtml escapuje & jako pierwszy, potem < > " ' (poprawna kolejność, bezpieczny w tekście i w atrybucie cytowanym). kolorHex w style="…border-color:…" po escHtml: nie można wyjść z atrybutu; wstrzyknięcie dodatkowych deklaracji CSS (np. `;`) pozostaje teoretycznie możliwe, ale to nie XSS i kolor to dane Rust — UWAGA drobna. Podwójne escapowanie: pola ścieżki MOCK (EPOCHS name/flavor/badge, etykiety rows, ustawienia) nie zawierają encji HTML (grep), więc `&amp;` nie pojawi się dosłownie; harness:newgame 1194 = baza, brak nowych różnic, jsdomErrors=0. DOM/klasy bez zmian (elText zachowuje tag/klasę, tylko textContent). Nowe asercje rust-path (<b>x</b> w .cn/.dn/.su .v/summaryRows) przechodzą.
7. Pomiary — OK (patrz TESTY). Worktree eval-b2-wt usunięty.
