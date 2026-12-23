STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ZAZNACZENIE-B-20261222 (runda dispatchu 4, Evaluator 1/5)
GOAL: merge wip 8013dc59c (PICK-TEREN) zachowujacy oba tematy; hover/klik/trasa przez pick_hex; 0 przebudow indeksu przy ruchu kursora.
ZMIANY/COMMIT: oceniany 61f7c6e99 (merge --no-ff, rodzice af8763360 + 8013dc59c; 8013dc59c jest przodkiem). Diff vs 8013dc59c: tylko rust-port/engine (bridge/playable/bridge_contract - ClearSelection), renderer sprites+test, src-tauri/src/gpu3d/{camera,runtime,scene}.rs, zrzuty runs/<ID>/ - w allowliscie. hex_at usuniete, runtime hover_at -> scene.pick_hex. PickCache kluczowany mgla ostatniej klatki (last_fog), nie applied_frames.
TESTY (wlasny swiezy worktree, CARGO_TARGET_DIR prywatny, usuniety):
 - src-tauri cargo test --features gpu3d --lib: 80 passed, 0 failed, 1 ignored (perf_large_map_frame_times, pomiarowy) = 81 testow. Zielone m.in. window_pick_hex_uses_terrain_meshes (pick_index_builds==1 po ruchach kursora i set_hover_hex), window_route_turn_labels_hover_pick_and_clear_selection, large_map_draw_list_is_cached_and_frames_match.
 - clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: czysto. cargo fmt --check: czysto. git diff --check 8013dc59c..HEAD: czysto.
 - renderer/engine: bez zmian w tej rundzie wzgledem FC r3 - nie uruchamiano ponownie.
BLOKADY: brak.
UWAGI (nieblokujace): (1) prog ">= 81" spelniony liczac 1 ignored (80 uruchomionych). (2) Kazde pick_hex porownuje klucz FogSets z last_fog (O(rozmiar mgly) na ruch kursora, bez klonowania) - akceptowalne.
RUNDY: 1/5 (runda dispatchu 4)
NASTĘPNY KROK: Final Control.
DEPLOY/PUSH: NIE WYKONANO
