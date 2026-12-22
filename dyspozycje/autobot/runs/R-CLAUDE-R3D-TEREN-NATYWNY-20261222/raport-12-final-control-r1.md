STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TEREN-NATYWNY-20261222
GOAL: ląd w oknie 3D zamiast koloru morza; przyczyna i naprawa ścieżki okna; dowód offscreen ścieżką okna (przed/po)
ZMIANY/COMMIT: 51f437acb51e74ac8fac51f2af4e23ff367a91eb, jeden commit nad bazą 9f104f2a7 (merge-base --is-ancestor: TAK). 6 plików: renderer/src/gpu.rs, gpu/fog_of_war.rs, view/frame.rs, src-tauri/src/gpu3d/scene.rs, runs/<ID>/01-przed-okno.png, 02-po-okno.png — wszystko w allowliście. Diff przeczytany: render i render_texture idą przez wspólne world_batches (mgła brył/backdropu jak scene.ts, clear FOG_HIDDEN gdy backdrop ukryty).
TESTY (świeży worktree FC, prywatny CARGO_TARGET_DIR, usunięty z worktree):
- src-tauri cargo test --features gpu3d --lib: 66 passed, 0 failed.
- window_frame_hides_unknown_relief_and_shows_known_land --nocapture: sea px = 0, green px = 4544 (zgodne z raportami).
- renderer cargo test --features gpu: 868 passed, 0 failed.
- cargo fmt --check renderer i src-tauri: OK; git diff --check: OK.
- Nie powtarzano: renderer bez gpu (787/0) i clippy — przyjęte z dwóch niezależnych pomiarów (Operator, Evaluator). Clippy src-tauri czerwony tylko przez istniejący, niezmieniany engine/src/bridge.rs:34 (incompatible_msrv).
UWAGI: świeża sesja pokazuje tylko obszar startowy na ciemnym tle (parytet z mgłą webu); tło przy widocznym backdropie = CLEAR_COLOR zamiast deepOcean (poza zakresem); natywnie NIE_ZMIERZONO.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora; osobny temat na engine/src/bridge.rs:34 incompatible_msrv.
DEPLOY/PUSH: NIE WYKONANO
