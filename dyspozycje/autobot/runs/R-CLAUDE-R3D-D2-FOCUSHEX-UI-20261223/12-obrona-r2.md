STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223
GOAL: te same wywołania fokusu kamery co web: frontend-v2 -> gpu3d FocusHex; nic ponad web.

U1 NAPRAWIONE: zamknięcie panelu miasta w bitwie przywraca kamerę, a następny panel zapamiętuje nową pozycję.

ZMIANY/COMMIT: b713c8c60ef5b36b8738aac48fe1031ab1278d83 (na 77c0c340, claude-wip/d2-focushex, 2 pliki)
- src-tauri/src/gpu3d/battle.rs: world_input_allowed przepuszcza input.is_focus_request() przy battle_open=true; mysz i klawisze kamery nadal odrzucane. Poprawione komentarze.
- battle.rs, nowy test city_panel_focus_works_while_a_battle_is_open: przez route_cmd, save/focus/restore w bitwie, potem drugi cykl poza bitwą.
- runs/<ID>/tabela-focus.md, "Różnice": zdanie o bitwie poprawione.
- runtime.rs i move_anim.rs nietknięte.

TESTY PRZED -> PO:
- src-tauri cargo test --features gpu3d --lib: 96/0/1 ignored (z raportu Evaluatora, nie mierzone ponownie) -> 97/0/1.
- Mutacja: bez is_focus_request() nowy test pada.
- frontend-v2 node --test: 209/0; tsc 0; test:i18n 0; check-no-logic-imports 0 trafień (front bez zmian).
- clippy --lib --tests -D warnings: tylko znany incompatible_msrv engine/bridge.rs:34; z -A clippy::incompatible_msrv czysto.
- cargo fmt --check 0; git diff --check 0. .target usunięty.
NIE ZMIERZONO: natywna aplikacja (zakaz).

UWAGI:
1. Stopka commita odbiega od zlecenia: ma Co-Authored-By z nazwą modelu i link tej sesji, bo tak nakazuje konfiguracja sesji (jak w rundzie 1).
2. Komentarz route_cmd w runtime.rs:631-633 ("world-camera inputs are dropped") jest teraz nieprecyzyjny; pliku nie wolno było ruszać.
3. Efekt w działającej grze pojawi się dopiero po zamontowaniu panelu miasta w main.ts (stan z rundy 1).

BLOKADY: brak
RUNDY: 2/5
NASTĘPNY KROK: Evaluator, potem Final Control
DEPLOY/PUSH: NIE WYKONANO
