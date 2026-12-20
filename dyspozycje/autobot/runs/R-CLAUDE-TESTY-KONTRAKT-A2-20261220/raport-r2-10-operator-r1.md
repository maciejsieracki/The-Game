STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-TESTY-KONTRAKT-A2-20261220
GOAL: testy padajace z "sessionGeneration is required" przekazuja sessionGeneration sesji, bez zmian produktu i bez oslabiania asercji
ZMIANY/COMMIT: 28a8b8594b56986e979f5e65259ffc8dd840795b (galaz claude-wip/testy-kontrakt-a2). Pliki: client/tests/{common/mod.rs (nowy), engine_bridge_renderer.rs, save_load_client.rs, siege_battle_client.rs}; engine/tests/{common/render_session.rs (nowy), p4_364_render_frame.rs, p4_371_reselect.rs, p4_save_load_bridge.rs}. Cargo.lock engine nie dodany. bridge_contract.rs i p4_1h_move_model.rs nietkniete.
Mechanizm: client - zrodlo testowe zapamietuje generacje z odpowiedzi mostu (CreateSession/LoadGame) i dokleja do GetRenderMap/GetRenderFrame; gry z from_game dostaja realna sesje (CreateSession) i podmieniony adapter (jak w A). engine - helper czyta biezaca generacje przez GetState (czysty odczyt) i dokleja do odczytow renderujacych.
Dwa miejsca ponad prosty helper: (1) engine_bridge_renderer::source_errors_are_typed_and_keep_the_cache nigdy nie tworzyl sesji (opieral sie na domyslnej grze) - dodano CreateSession przed on_session_created, komentarz zaktualizowany, asercje te same; (2) p4_save_load_bridge::kolejne_komendy_po_wczytaniu_daja_ten_sam_wynik_bajt_w_bajt porownuje pelne odpowiedzi trzech sesji, a kazda ma wlasna sessionGeneration - przy porownaniu zerowane tylko to pole (tozsamosc instancji, nie tresc gry); reszta odpowiedzi porownywana bajt w bajt jak dotad.
TESTY:
 - client cargo test --locked --no-fail-fast: PRZED 67 FAILED (26+7+34 w trzech plikach, log client-before.log); PO 0 FAILED (32/12/39 ok, client-after.log).
 - engine per plik PRZED: p4_364_render_frame 11 FAILED, p4_371_reselect 1, p4_save_load_bridge 11 (razem 23); p4_364_fog_save i p4_364_bridge_layers zielone. PO: p4_364_render_frame 47 ok, p4_371_reselect 12 ok, p4_save_load_bridge 35 ok, fog_save 6 ok, bridge_layers 17 ok.
 - engine pelny przebieg z pominieciem p6_k5loop_wiring_a_pin: 563 pliki testowe, 4274 passed, 0 failed, czas 16m11s (engine-after-full.log/.time). Wlacza bridge_contract i p4_1h_move_model (niezmienione) - zielone.
 - Testy czerwone z INNEJ przyczyny: brak.
 - git diff --check: czysto; rustfmt nowych plikow ok.
 - Logi: /tmp/claude-0/s/652261097068/scratchpad/testy-kontrakt-a2/
BLOKADY: brak. p6_k5loop_wiring_a_pin nie uruchomiony (zgodnie z dispatchem).
RUNDY: 1/5
NASTEPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
