STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-MARSZ-ANIM-20261223
GOAL: Ruchy końca tury animują się w oknie map3d tak jak w webie, o ile web je animuje.

USTALENIE Z WEBU (pin 07d2fbd72, gra/src/main.ts):
- :31684-31700 `runPlannedMarchesAtPlayerEndTurn`. Komentarz R-WEB-PLAYER-MOVES-BEFORE-AI-TURN-Q1 mówi wprost, że segmenty marszu na koniec tury NIE idą już przez animowany `startAnimatedMove`. Każdy idzie przez `applyMarchSegmentInstant`.
- :31566-31567 `applyMarchSegmentInstant`, opisane jako „Zastosuj segment marszu bez animacji (koniec tury gracza)”.
- :31401/:31415 `anim = {...}` i `isAnimating = true` są ustawiane wyłącznie w `startAnimatedMove`. Komentarz w :43649-43651 i :44127-44129 mówi, że jedynym miejscem ustawiania `anim` jest startAnimatedMove/playerStackAt, więc ruchy AI i barbarzyńców nigdy nie są animowane.
- :43618-43666: koniec tury w trakcie animacji przerywa ją i stawia stos na anim.destQ/destR.
- :44119 R-WEB-MARCH-END-OF-TURN-ONLY-Q1: koniec animacji nie uruchamia kolejnych marszy.
WNIOSEK: web nie animuje żadnego ruchu końca tury (ani kontynuacji marszów gracza, ani ruchów AI). Zgodnie z dispatchem te ruchy zostają w oknie bez animacji.

STAN PORTU: okno animuje tylko wtedy, gdy pojawi się nowy `PlayerMoveRecord` (seq). Rekord zapisuje wyłącznie `MoveUnit` (playable.rs, move_unit). `advance_turn` go nie zmienia, więc nie trzeba było zmieniać kodu produkcyjnego. Most JSON i sejw bez zmian.
UWAGA: silnik portu w ogóle nie kontynuuje zaplanowanych marszy w `advance_turn`. `execute_march_segment_for_unit` jest wołane tylko z `plan_march_to`, nie istnieje odpowiednik `runPlannedMarchesAtPlayerEndTurn`. Stwierdzenie FC, że „marsze przeskakują”, dotyczy więc braku samego ruchu (luka gameplay poza zakresem 3D), a nie braku animacji. Proponuję osobny temat silnikowy: port `runPlannedMarchesAtPlayerEndTurn` / `applyMarchSegmentInstant`. Okno jest na niego już gotowe, bo taki ruch bez rekordu dostanie snap.

ZMIANY/COMMIT (tylko testy i raport):
- rust-port/engine/tests/p4_1h_move_q6.rs: `koniec_tury_nie_tworzy_zapisu_odcinka_do_animacji`. Marsz wieloturowy, potem advance_turn; last_player_move bez zmian (seq 1).
- src-tauri/src/gpu3d/move_anim.rs: dopisek do testu okna `window_loop_glides_the_engine_move_path_without_a_preview`. (a) Jednostka zmienia heks bez nowszego rekordu: detect = None. To samo bez rekordu w ogóle. (b) AdvanceTurn i reload: brak animacji, żeton stoi na placement swojego heksa.

TESTY:
PRZED: engine p4_1h_move_q6 24/24 ok; src-tauri gpu3d --lib move_anim 3/3 ok.
PO: engine fmt OK; p4_1h_move_q6 25/25; bridge_contract 34/34; engine --lib 241/241; src-tauri fmt OK; src-tauri --features gpu3d --lib 96 passed, 1 ignored, 0 failed; clippy: tylko znane ostrzeżenie incompatible_msrv (bridge.rs:34); git diff --check OK. Log: scratchpad/ma/gates-op-r1.log. CARGO_TARGET_DIR usunięty.
BLOKADY: brak (luka silnika opisana wyżej jako propozycja osobnego tematu).
RUNDY: 1/5
NASTĘPNY KROK: Evaluator.
DEPLOY/PUSH: NIE WYKONANO
