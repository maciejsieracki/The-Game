STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-TEREN-NATYWNY-20261222
GOAL: ląd w oknie 3D zamiast koloru morza; przyczyna i naprawa ścieżki okna, dowód offscreen ścieżką okna (przed/po)
ZMIANY/COMMIT: oceniany 51f437acb (potomek bazy 9f104f2a7). Diff 6 plików: renderer/src/gpu.rs, gpu/fog_of_war.rs, view/frame.rs, src-tauri/src/gpu3d/scene.rs, runs/<ID>/01-przed-okno.png, 02-po-okno.png — wszystko w allowliście. Cały diff przeczytany.
OCENA:
- Przyczyna potwierdzona: okno brało surowe terrain_batches (backdrop morza + bryły wzgórz nieznanych heksów). 01-przed-okno.png odtwarza 04-map3d.png próby #3 (morze + „drzewa”).
- Naprawa zgodna z web scene.ts:3632-3652 (oceanMesh/frame visible = showOceanBackdrop; background = deepOcean | FOG_HIDDEN_COLOR). render i render_texture używają wspólnego world_batches (istniejący test texture==render przechodzi).
- Test window_frame_hides_unknown_relief_and_shows_known_land: prawdziwa sesja 168x120, ten sam kod budowania sceny co okno; mój pomiar: sea px = 0, green px = 4544 (zgodne z raportem). Zrzut własny obejrzany: ciemne tło FOG_HIDDEN + zielony obszar startowy.
TESTY (własny świeży worktree, prywatny CARGO_TARGET_DIR, usunięty):
- src-tauri cargo test --features gpu3d --lib: 66 passed, 0 failed.
- renderer --features gpu: 868/0; bez gpu: 787/0.
- renderer clippy --features gpu --all-targets -D warnings: OK.
- src-tauri clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: OK (bez -A — istniejąca wada engine/src/bridge.rs:34 poza zakresem, wg raportu Operatora; niezmieniany plik).
- cargo fmt --check (renderer, src-tauri): OK. git diff --check: OK.
UWAGI (nie blokują):
- Po naprawie świeża sesja pokazuje tylko obszar startowy na ciemnym tle — to parytet z webem (mgła), nie regres; właściciel może to odebrać jako „brak mapy” w następnej próbie natywnej.
- Przy widocznym backdropie tło = CLEAR_COLOR okna zamiast palette.deepOcean (poza zakresem; kandydat na temat).
- Natywnie NIE_ZMIERZONO.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
