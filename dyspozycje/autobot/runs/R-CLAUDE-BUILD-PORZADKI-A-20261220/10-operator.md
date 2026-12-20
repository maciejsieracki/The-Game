STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-BUILD-PORZADKI-A-20261220
GOAL: natywny build Tauri odtwarzalny (hooki/dokumentacja) + typy TS BridgeResponse zgodne z Rust
ZMIANY/COMMIT: 9de329f0e na claude-wip/build-porzadki-a (worktree /tmp/claude-0/s/652261097068/op-p-wt, baza 75f9560c4). Pliki: src-tauri/tauri.conf.json, src-tauri/README.md (nowy), src-tauri/frontend-v2/package.json (skrypt dev), controller/{bridgeTypes.ts,bridgeTypes.typetest.ts,newGameCatalog.ts}.
TESTY (przed → po): tsc 0→0; node --test 37/37→37/37; vite build rc0→rc0; npm run check niezgodnych=2 (repin-ui3)→2 (bez zmian); cargo build --locked rc0→rc0; bez dist: panic "frontendDist ... doesn't exist" (przed i po, build.rs/src poza allowlistą; opisane w README). Mutacje typetestu: usunięcie pola → TS2344/2339/2353; zmiana na `: X | null` wymagane → TS1360 (asercje gryzą). cargo tauri CLI niedostępne (brak w PATH/registry) – beforeBuildCommand NIE uruchomiony.
BLOKADY: brak. Notatki: (1) nie da się udowodnić cwd hooka — tauri-cli nie ma w źródłach lokalnie; hook ma więc fallback `npm --prefix src-tauri/frontend-v2 run build || npm --prefix frontend-v2 run build` (obie ścieżki sprawdzone ręcznie z roota repo i z src-tauri, build OK). (2) Hook bez `npm ci` celowo (node_modules w worktree to symlink). (3) .github/workflows/tauri-windows.yml:47-51 robi `cargo tauri build` w src-tauri bez kroku `npm ci` → hook vite build padnie bez node_modules; workflow poza allowlistą — do osobnej decyzji. (4) devUrl 5173 + --strictPort: vite.config.ts nie ustawia portu (poza allowlistą), więc port przekazany flagą w skrypcie dev.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO

DOWODY ZE ŹRÓDEŁ TAURI
- tauri-codegen-2.6.3/src/context.rs:182-192: frontendDist=Directory, brak ścieżki → panic "The `frontendDist` configuration is set to {path:?} but this path doesn't exist" (ścieżka względem config_parent = src-tauri). Potwierdzone empirycznie (before-cargo-nodist.txt, rc=101, src/lib.rs:251 generate_context!).
- tauri-build-2.6.3/src/lib.rs: build.rs (tauri_build::build()) nie uruchamia żadnych hooków ani nie buduje frontu (jedyne "does not exist" l.45 dotyczy kopiowania zasobów).
- tauri-utils-2.9.3/src/config.rs:3426-3431: pola build.beforeDevCommand (BeforeDevCommand) i beforeBuildCommand (HookCommand: Script(String) | ScriptWithOptions{script,cwd}); alias kebab; devUrl l.~3405. Hooki wykonuje wyłącznie tauri-cli (nieobecny lokalnie) → domyślny cwd nie do udowodnienia ze źródeł; stąd fallback i opcja `cwd` wzmiankowana, nieużyta.
- Konfig z nowymi kluczami parsuje się: cargo build --locked po zmianie rc=0.

ROZBIEŻNOŚCI BridgeResponse Rust (bridge.rs:657-678) ↔ TS
- contract_version u16/request_id/result/session_generation/siege_battle/save_game: zgodne w EngineBridgeResponse.
- new_game_catalog: brakowało → dodane do EngineBridgeResponse jako `newGameCatalog?: NewGameCatalogDto` (type-only import, bez cyklu: newGameCatalog.ts nie importuje bridgeTypes).
- ROZBIEŻNOŚĆ NIENAPRAWIONA: zawężone `BridgeResponse` w controller/commands.ts:90-98 (poza allowlistą) nadal nie ma newGameCatalog; test _NarrowResponse go nie zawiera. newGameCatalog.ts używa lokalnego GetNewGameCatalogResponse z `newGameCatalog?: unknown` (zostawione świadomie: granica zaufania walidowana przez catalogFromResponse; komentarz dodany) — usunięcie duplikatu wymagałoby importu bridgeTypes↔newGameCatalog (cykl typów).
- result: TS `state: unknown` vs Rust EngineState (świadome #411); render_* TS DTO view-model vs Rust *Payload (transparent) — nie weryfikowane w tym temacie.
- NewGameCatalogDto TS vs Rust (bridge.rs:266-285): civs/cityNamesPools/eStartParams/uiParams w Rust `serde_json::Value` (dowolny JSON), w TS Record (runtime to waliduje isRecord); cityStatesCountClamped Rust i64 vs TS number (ok); newGameQueries Rust NewGameQueriesDto vs TS NewGameCatalogQueriesDto — kształtu zagnieżdżonego nie porównywano. Rust NewGameCatalogDto nie ma skip dla `#[serde(default)]` na deserializacji (tylko skip_serializing) — nieistotne dla TS.
- BridgeRequest ma sessionGeneration (bridge.rs:196-198) — poza zakresem (żądanie).
