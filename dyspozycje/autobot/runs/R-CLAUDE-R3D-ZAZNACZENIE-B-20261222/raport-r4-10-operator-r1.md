STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-ZAZNACZENIE-B-20261222 (runda dispatchu 4, przebieg operatora 1/5)
GOAL: merge wip 8013dc59c (PICK-TEREN) z zachowaniem obu tematów; hover/klik/trasa przez pick_hex zamiast hex_at; 0 przebudów indeksu przy ruchu kursora.
ZMIANY/COMMIT: 61f7c6e99169d9795dcc804429e2b9ebb168f249 (merge --no-ff, rodzice af8763360 + 8013dc59c).
 - src-tauri/src/gpu3d/scene.rs: konflikt rozwiązany — zostają route_label_batches, selected_unit, hover_hex (ZAZNACZENIE-B) oraz pick_hex, siege_rebuilds, SiegeBatchCache (PICK-TEREN). hex_at (płaszczyzna, bez meshy) usunięte.
 - Cache picku: zamiast klucza applied_frames (zmieniał się przy każdym set_hover_hex → przebudowa przy ruchu kursora) struktura PickCache kluczowana mgłą ostatniej klatki (FogSets + landReveal; teren SessionScene jest stały, zmiana detalu tworzy nową scenę). Nowa diagnostyka pick_index_builds().
 - src-tauri/src/gpu3d/runtime.rs: hover_at → scene.pick_hex.
TESTY (PO; PRZED = stan r3 af8763360 + konflikt, nieskompilowalny do merge'a):
 - cargo test --features gpu3d --lib: 80 passed, 0 failed, 1 ignored (81 testów; próg ≥81 spełniony licząc ignored — 80 uruchomionych).
 - window_pick_hex_uses_terrain_meshes (168x120): kursor na zboczu wybiera wzgórze (126,59); 640 punktów = pick web; pick_index_builds == 1 po 640+ wywołaniach i po set_hover_hex na wzgórzu (0 przebudów przy ruchu kursora / zmianie hover).
 - window_route_turn_labels_hover_pick_and_clear_selection: zielony (na pick_hex).
 - clippy --features gpu3d --lib --tests -D warnings -A clippy::incompatible_msrv: czysto; cargo fmt --check: czysto; git diff --cached --check: czysto.
 - Renderer/engine nie zmieniane w tej rundzie — nie uruchamiano.
BLOKADY: brak. Uwaga: dispatch żąda „≥ 81”; uruchomionych 80 + 1 ignored.
RUNDY: 1/5 (runda dispatchu 4)
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
