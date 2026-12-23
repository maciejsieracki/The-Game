STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-RUCH-SCIEZKA-20261223
GOAL: pełna ścieżka ruchu z silnika (movePath jak web) w animacji okna map3d; reload w trakcie ślizgu jak web; w klatkach ślizgu przebudowa tylko batchy jednostek, obraz bez zmian.

## Web (pin 07d2fbd72, git show)
- `startAnimatedMove(u, movePath, ...)` (main.ts:31373-31424) dostaje movePath zawsze z silnika ruchu:
  marsz `result.movePath` (:31542), ruch bezpośredni `computePath`/`truncatePathToBudget` (:32111),
  krok o 1 heks `[{q,r}]` (:28060). Web nigdy nie bierze ścieżki z podglądu trasy, więc port też nie (fallback z podglądu usunięty).
- Przerwanie: koniec tury z trwającą animacją ustawia stos na `anim.destQ/destR` (:43618-43666);
  `resetStuckInteractiveState` przy load zeruje `anim` (:9696-9700). Port: reload zatrzymuje ślizg, żetony stoją na celu (bez zmian w zachowaniu; teraz pokryte testem).

## ZMIANY/COMMIT
Commit `c634a196fe31aae30c8a59b8b730d320f490bd79` (gałąź claude-wip/r3d-ruchsciezka), pliki:
- rust-port/engine/src/domain/playable_movement.rs — `MarchSegmentOutcome::Moved { path }` (movePath odcinka).
- rust-port/engine/src/domain/playable.rs — `PlayerMoveRecord {seq, unit_id, from, path}`, pole `last_player_move` w `PlayableGame` (poza stanem i zapisem), zapis w `move_unit_with_attack`, getter.
- rust-port/engine/src/bridge.rs — `CivEngineAdapter::last_player_move()` (bez zmiany JSON mostu; frontend nietknięty).
- rust-port/engine/tests/p4_1h_move_q6.rs — 2 asercje uzupełnione o `path`, nowy test `odcinek_move_unit_zapisuje_pelny_move_path_z_numerem` (ruch 3 heksy → path [1,2,3], seq 1, odrzucony rozkaz nie zmienia zapisu).
- src-tauri/src/gpu3d/move_anim.rs — `capture/detect` na rekordzie silnika (nowszy seq, ta sama jednostka, ten sam start, cel = koniec ścieżki); test sesji zastąpiony.
- src-tauri/src/gpu3d/scene.rs — `object_batches_with_units` (zakres części jednostek), `unit_object_batches`, `last_player_move`.
- src-tauri/src/gpu3d/runtime.rs — `seen_move_seq` (seq widziany przy poprzednim reload), `move_units` (zakres), `WorldDrawList::objects_at` + `splice_objects`; `tick_move` podmienia tylko batche jednostek; liczniki `object_builds`/`unit_builds`; pomocnicze testowe `test_glide_builds`, `test_draw_is_fresh`.
NIE ruszane: territory.rs/cache granic, renderer dekor, web_compare, .github, frontend-v2, gra/.

## TESTY
PRZED (baza e484a86a6):
- engine `--test bridge_contract` 34/34 ok, `--test p4_1h_move_q6` 23/23 ok.
- src-tauri `--features gpu3d --lib gpu3d`: 74 passed, 0 failed, 1 ignored.
PO (c634a196f):
- engine `--lib` 241/241 ok; `bridge_contract` 34/34 ok; `p4_1h_move_q6` 24/24 ok (+1 nowy).
- src-tauri `--features gpu3d --lib gpu3d`: 72 passed, 0 failed, 1 ignored (−2: usunięte testy `adjacency_is_the_axial_ring` i `route_is_cut_at_the_reached_hex` dotyczące usuniętego fallbacku z podglądu; stary test sesji zastąpiony nowym).
- Nowy test `window_loop_glides_the_engine_move_path_without_a_preview`: bez podglądu trasy (path_route = None) rozkaz na heks w odległości 3 → rekord silnika path.len()=3; waypointy = start + 3 heksy; t0 = start; t_mid (0,21 s) = połowa 2. segmentu (dokładność 1e-6); koniec po 0,42–0,47 s na heksie celu; 8 klatek ślizgu: pełne przebudowy objects 0, tylko-jednostki 8; lista rysowania == pełna przebudowa (t0, t_mid, koniec, po reload); odświeżenie bez ruchu i nowa tura bez ruchu nie startują ślizgu; reload w trakcie 2. ślizgu → ślizg przerwany, żeton na celu.
  Uwaga do testu: jednostki startowe mają 1–2 ruchu, więc test daje jednostkom gracza 4 punkty ruchu przez SaveGame → edycja JSON → LoadGame.
- clippy engine `--all-targets -D warnings`: czysto. clippy src-tauri `--features gpu3d --lib --tests -D warnings`: znany blok `incompatible_msrv` engine/src/bridge.rs:34 (istniejący, temat CLIPPY-MSRV-BRIDGE); z `-A clippy::incompatible_msrv` czysto.
- cargo fmt --check (engine, src-tauri): rc=0. git diff --check: rc=0.
- Natywna aplikacja Tauri nieuruchamiana (zakaz). Obraz okna: NIE_ZMIERZONO pikselowo; równoważność dowiedziona równością list MeshBatch (PartialEq) z pełną przebudową.

## BLOKADY
brak. Uwagi:
1. Ruchy marszów wykonywane w `AdvanceTurn` (web animuje je kolejno, marchExecQueue) nie mają rekordu → w oknie przeskakują (jak przed tematem bez podglądu). Kandydat na osobny temat.
2. Rekord nie jest w odpowiedzi JSON mostu (front go nie potrzebuje); kontrakt mostu bez zmian.
3. clippy src-tauri nadal blokowany przez incompatible_msrv bridge.rs:34 (poza allowlistą).

RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
