STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231 (dział D2 OKNO, pozycja D2-11), runda 2/10
GOAL: W każdym istniejącym w porcie trybie okno map3d pokazuje ten sam kursor co web. W rundzie 2 wdrożone kursory: ruch, spinacz, domek, miecz (wg DOPISKU RUNDA 2/10 w 00-dispatch.md).

ZMIANY/COMMIT:
- Allowlista (worktree /tmp/claude-0/s/463370339795/scratchpad/d2-11, gałąź claude-wip/d2-kursor, baza wip e714cfb8359f224474cedc007059c09ccfcc094f):
  - src-tauri/src/gpu3d/map_click.rs: `MapCursor` (Default, Sword, EnterCity, Merge, Move) z `name()`; `map_cursor` (kolejność jak web `resolveMapUnitCursor`: miecz > domek > spinacz > ruch > domyślny), dane z PlayableState (jednostki, miasta, mgła `hex_visible` przez fog, zasięg `reachable_overlay`); `map_cursor_at`; dwa testy `map_cursor_*` przez prawdziwe okno (Window z fixture save).
  - src-tauri/src/gpu3d/runtime.rs: `World::send_cursor` wywoływany po ruchu myszy i opuszczeniu okna (także w bitwie, gdzie daje default); wysyła tylko zmianę kursora (jak `applyMapCanvasCursor`, main.ts:14733); pole `cursor_to_window` w `ThreadArgs`.
  - src-tauri/src/gpu3d/mod.rs: `cursor_to_window` wykonuje `window.eval("window.civMap3dInput && window.civMap3dInput.setCursor('<nazwa>')")` na oknie `map3d`; test źródłowy w mod.rs (sprawdza kolejność argumentów ThreadArgs) zaktualizowany o nowe pole w kolejności argumentów (wzmocnienie, nie osłabienie).
  - src-tauri/frontend-v2/public/map3d/input.js: `MAP_CURSORS` (te same SVG, punkty zaczepienia i fallbacki co web ui/mapUnitCursor.ts) i `setCursor(name)` ustawiający `body.style.cursor`.
  - src-tauri/frontend-v2/src/map3d/map3dCursor.test.mjs (nowy): składa każdą stałą web z mapUnitCursor.ts i porównuje z MAP_CURSORS.
  - dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KURSOR-TRYBY-20261231/tabela.md (zaktualizowana kolumna „Port po”), 14-operator-r2.md (ten raport).
- Commit: jeden, w worktree tematu, po `git reset --soft 5a5308b13e` (3 commity rundy 2 scalone w jeden). SHA: patrz pole `commit` odpowiedzi.
- Nic nie wypchnięto, nie zmergowano, nie zmieniano gra/, rust-port/, .github/, lib.rs.

TESTY (dokładne wyniki):
- `cargo fmt --check` (RUSTUP_TOOLCHAIN=1.100.1): exit 0.
- `cargo test --features gpu3d --lib map_cursor`: 2 passed, 0 failed.
- `cargo test --features gpu3d --lib` (cały lib, z flock i timeout 900): 442 passed, 0 failed, 14 ignored.
- `cargo clippy --features gpu3d --lib --tests -- -D warnings`: exit 0; `cargo clippy --lib --tests -- -D warnings` (bez cechy): exit 0.
- `git diff --check`: exit 0.
- `node tools/i18n/check-new-code-en.mjs --base e714cfb8 --head HEAD`: 0 hit, 0 warning (po poprawce nazwy typu w komentarzu/kodzie).
- `node --test src/map3d/map3dCursor.test.mjs src/map3d/map3dInput.test.mjs`: 16 pass, 0 fail. Mutacja (`'12 4'` → `'12 5'` w input.js): test czerwienieje (fail 1), po przywróceniu zielony.
- Wszystkie pliki *.test.mjs w src/ i tools/ (103 pliki, lista jawna): 996 testów, 989 pass, 0 fail.
- `npm run harness:i18n`: exit 0. `npm run typecheck:harness`: exit 0.
- `node tools/bramki-przed-push.mjs` (z flock): ZIELONE: git-diff-check, i18n-kod-en, ignorowane-testy, frontend-v2-szybkie, frontend-v2-newgame-rust-path, frontend-ci-sciezki-testy, testdata-gen-testy. CZERWONE: brak. NIE SPRAWDZONO: brak. Nie uruchomiono (długie / tylko CI): gpu3d-lokalnie, frontend-v2-testy-node, bridge-contract-cjs, src-tauri-clippy, bridge-contract, harness Playwright, msrv, tauri-windows. Bramka `bridge-contract` nie była wymagana (lib.rs nietknięty).
- Kryterium 2 (test czerwieniejący po cofnięciu): dla kursora spinacza, ruchu i stanu domyślnego test Rust czerwieniałby przy cofnięciu `map_cursor`; kursory miecza i domku NIE mają testu przez okno (brak fixture z obcą armią i własnym miastem w zasięgu). Ścieżka `cursor_to_window` -> `eval` nie ma testu.
- Katalog .target (CARGO_TARGET_DIR) usunięty po bramkach. Symlink node_modules -> scratchpad/fe/node_modules utworzony w frontend-v2 (ignorowany przez git).

PORÓWNANIE Z WEB (pin 07d2fbd72, tabela.md): ZROBIONE dla domyślnego, budowy (default), miecza, domku, spinacza i ruchu. Kursory bitwy polowej: POZA ZAKRESEM (dispatch). Reguła „funkcja niewołana nie dowodzi”: `send_cursor` jest wołany z `map_input` dla każdego MouseMove i CursorLeft, a `hover_hex` ustawia `hover_at` tylko przy zaznaczonej jednostce (jak web `isAnimating || !selectedId`). Różnice świadome: brak; `visibleHexes` web = `hex_visible` (ta sama mgła klatki).

BLOKADY:
- Okno natywne i Windows: NIE_ZMIERZONO (dispatch zabrania natywnego uruchamiania Tauri; nie ma pomiaru wizualnego w przeglądarce ani w oknie).
- Kursory miecza i domku bez testu przez okno (patrz wyżej).
- Pliki kursora w input.js są kopią stałych z mapUnitCursor.ts (strona map3d to zwykły skrypt bez bundlera); zgodność pilnuje test map3dCursor.test.mjs, nie import.
- Kursory bitwy polowej: poza zakresem D2-11 (battle/battleScene.ts:696-709), do decyzji właściciela, czy osobna pozycja.

RUNDY: 2/10. Ostatni werdykt rundy 1: DECISION_REQUIRED (pomiar bez wdrożenia); runda 2 wdraża to, co dispatch nakazał w DOPISKU RUNDA 2/10. Brak decyzji właściciela potrzebnej do wdrożenia.

NASTĘPNY KROK: Evaluator i Final Control (kryteria 1-4 dispatchu; zwłaszcza ocena, czy testy kursorów miecza i domku oraz ścieżki eval są wystarczające). Po FC: integracja orkiestratora (push na rust-port-wip/claude-d2-kursor-fc tylko po osobnej decyzji).

DEPLOY/PUSH: NIE WYKONANO
