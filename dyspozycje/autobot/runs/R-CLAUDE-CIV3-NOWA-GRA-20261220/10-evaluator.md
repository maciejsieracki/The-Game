STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-CIV3-NOWA-GRA-20261220
GOAL: zwykła „Nowa gra” w natywnym Tauri = dokładnie jedno Rust CreateSession; ta sama instancja sesji w odpowiedzi, mapie i pierwszej ramce. Ocena commitu 03cefde51 (epochId + Cargo.lock) na kandydacie ebaae9e22 oraz dowodów w runie.
ZMIANY/COMMIT: ocena b87f4384e (= origin/rust-port-wip/civ3-claude-20261220, potwierdzone `git rev-parse`). Evaluator niczego nie zmieniał; worktree usunięty.
TESTY (worktree --detach b87f4384e; node_modules symlink):
- `git rev-parse ebaae9e22^{tree}` = 078e6c5f8b3d2777361b9d504c908a04427c3889 (zgodne).
- `git diff --stat ebaae9e22 03cefde51` = tylko src-tauri/Cargo.lock (+325/−3) i frontend-v2/src/main.ts (1 linia).
- tsc (`npx tsc --noEmit -p .` w frontend-v2): po poprawce 22 `error TS` (rc=2), na ebaae9e22 (main.ts tymczasowo cofnięty) 23. diff list błędów: znika dokładnie jeden — main.ts(192,51) TS2345; żaden nowy.
- `npx vite build --outDir <scratchpad>` rc=0.
- `cargo metadata --locked` (CARGO_TARGET_DIR=…/civ3-target, INCREMENTAL=0) rc=0; `cargo build --locked` rc=0, 0 ostrzeżeń (grep '^warning' = 0), kompiluje civ-client, civ-renderer.
- Lock: 390 → 425 pakietów; zmiany = 34 dodane pakiety + smallvec 1.16.0→1.16.7. Wszystkie dodane zgodne wersją z rust-port/client/Cargo.lock, WYJĄTKI: arrayvec 0.7.9 (client 0.7.8), smallvec 1.16.7 (client 1.16.6). Reszta pakietów w locku (tauri itd.) spoza clienta — oczekiwane.
- Dowody: `sha256sum -c SHA256SUMS.txt`: OK dla attempt1/ipc.json, page.txt, screen.png, fix-epochId.patch, lock-alignment.diff, harness/*, diag/diag5-catalog-ipc.json; 6 wpisów NIE do sprawdzenia — pliki nieobecne w gałęzi: attempt1/run.log, attempt1/tauri-driver.log, cargo-build-final.log, cargo-build1-fail-ab_glyph.log, tsc-after-fix.log, tsc-candidate-078e6c5f.log.
BLOKADY: brak blokujących; uwagi poniżej.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO

## Ustalenia
1. Tree i zakres diffu — OK. Tree = 078e6c5f…; 03cefde51 dotyka wyłącznie main.ts i Cargo.lock.
2. Poprawka main.ts:192 — OK. `NewGameFlowQueryInput` (newGameFlow.ts:559) ma `startEpochId`, a dostawca (newGameQueries.ts:67/80) oczekuje `epochId` i porównuje z `civTypes.startEpochId`; spread + `epochId: input.startEpochId` mapuje pole 1:1, reszta pól bez zmian. tsc 23→22, żadnego nowego błędu. Efektów ubocznych nie widzę.
3. Build/lock — OK z uwagą. vite rc=0, cargo metadata/build --locked rc=0, 0 ostrzeżeń. UWAGA: arrayvec 0.7.9 i smallvec 1.16.7 różnią się od client lock (0.7.8 / 1.16.6) — to NOWSZE patch-wersje, wybrane przy rozwiązaniu src-tauri (smallvec już wcześniej w tym locku 1.16.0 był podniesiony; arrayvec wciągany przez kurbo/svgtypes/resvg→civ-renderer). Kompiluje się; brak dowodu w repo uzasadniającego wybór (RAPORT wspomina tylko smallvec 1.16.0→1.16.7). Nie jest to błąd, ale odstępstwo od „wyrównania do client lock” — odnotować.
4. Dowody — PASS-WITH-NOTES. ipc.json: 11 wpisów = 9× engine_command/get_new_game_catalog, 1× engine_command/create_session (HTTP 200, requestId v2-mxvnbu07-1, sessionId rzymianie-827858), 1× render_session. Dokładnie 1 create_session i 1 render_session — kryterium spełnione. sessionGeneration: odpowiedź create_session ma je na POZIOMIE KORZENIA koperty (`sessionGeneration:1`, nie w `result.state`); argument render_session `{"sessionGeneration":1}`; odpowiedź render_session `sessionGeneration:1`. Mapa render_session 8×5, 40 hexów, seed 827858 = seed stanu z create_session (827858), tura ramki = 1 = turn stanu. page.txt zgodny (sessionId, 8×5, tura 1, gen 1).
   Rozbieżności/uwagi:
   a) Teza RAPORT.md „sessionGeneration=1 w … snapshot render_session” — zgodna; ale „ta sama instancja” jest dowiedziona pośrednio (generation + seed), bo odpowiedź render_session NIE zawiera sessionId — brak bezpośredniego dowodu sessionId w mapie/ramce.
   b) 9 odczytów katalogu zwraca stan ze sessionId „rzymianie-42” (seed 42) — to osobne zapytania katalogowe bez sessionGeneration (undefined), więc nie są CreateSession; OK, ale 9 ≠ 0 „state” ze stałym sessionId warto, by FC wiedział.
   c) SHA256SUMS.txt wymienia 6 plików, których nie ma w gałęzi (run.log, tauri-driver.log, cargo-build-final.log, cargo-build1-fail-ab_glyph.log, tsc-after-fix.log, tsc-candidate-078e6c5f.log) → `sha256sum -c` kończy z błędem; RAPORT.md powołuje się na run.log (auto-werdykt FAIL harnessu) i logi tsc/cargo, które nie są weryfikowalne z repo. Liczby „22 błędy”, „rc=0, 0 ostrzeżeń” zreprodukowałem niezależnie (wyżej), natomiast „auto-werdykt run.log = FAIL / błąd harnessu” i „23” z tsc-candidate log — niezweryfikowane z pliku (23 odtworzone własnym tsc).
   d) screen.png nieaktualna klatka — RAPORT sam to przyznaje; nie dowód. Nie oceniałem obrazu jako dowodu.
   e) Zgodność z wersjami: „Czysty kandydat nie przechodzi kreatora” (TS2345) potwierdzone tsc (błąd 192,51 tylko przed poprawką).
   RAPORT.md nie twierdzi niczego istotnie ponad dowody poza brakującymi logami (c).
Rekomendacja: PASS-WITH-NOTES — poprawka poprawna i zbudowana; do uzupełnienia: dodać brakujące 6 plików albo usunąć je z SHA256SUMS.txt.
