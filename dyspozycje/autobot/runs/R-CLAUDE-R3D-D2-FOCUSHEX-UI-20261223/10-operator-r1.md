STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223
GOAL: te same wywołania fokusu kamery co web: frontend-v2 -> gpu3d FocusHex; nic ponad web.

NAJWAŻNIEJSZE: wyzwalacze są gotowe i przetestowane, ale w działającej grze jeszcze nic nie zmieniają. frontend-v2/src/main.ts nie montuje żadnego z paneli, które w web przesuwają kamerę. Żywy jest tylko start gry (Rust set_map_focus, było wcześniej).

ZMIANY/COMMIT: 77c0c340245fa5273412e695d594301174f4f272 (claude-wip/d2-focushex, 6 plików, wszystkie w allowliście)
- frontend-v2/src/controller/cameraFocus.ts (nowy): createCameraFocus + createCameraFocusTriggers; nazwy i sygnatury jak callbacki paneli.
- frontend-v2/src/controller/cameraFocus.test.mjs (nowy): 16 testów z atrapą transportu.
- gpu3d/mod.rs: parse_input przyjmuje z okna main wyłącznie focusHex/saveFocus/restoreFocus. Bez tego fokus z UI był odrzucany (sender-check). Mysz i klawisze nadal tylko z map3d.
- gpu3d/camera.rs: SaveFocus/RestoreFocus - web zapamiętuje kamerę przy otwarciu panelu miasta i wraca po zamknięciu (main.ts:6589-6603), a front nie zna pozycji kamery.
- gpu3d/testdata/ui-focus.json: wspólny wzorzec payloadów testu frontu i testu Rust.
- runs/<ID>/tabela-focus.md: wszystkie 21 wywołań focusAt z liniami (12 w grze, 9 to haki testowe/presety - nieprzenoszone).

TESTY PRZED -> PO:
- src-tauri --features gpu3d --lib: 94 passed/0 failed/1 ignored -> 96/0/1.
- frontend-v2 node --test (wszystkie *.test.mjs): 193/0 -> 209/0; tsc 0 -> 0; test:i18n PO 0 błędów; check-no-logic-imports PO 0 trafień.
- 6 ręcznych mutacji cameraFocus.ts: każda wykryta.
- clippy --lib --tests -D warnings: jedyny błąd to znany incompatible_msrv engine/bridge.rs:34; z -A clippy::incompatible_msrv czysto. Clippy PRZED nie mierzono.
- cargo fmt --check OK, git diff --check OK. .target usunięty.
NIE ZMIERZONO: natywna aplikacja (zakaz dispatchu), harnessy DOM (harness:*).

UWAGI:
1. Pierwszy pomiar PRZED dał 82/12 failed: w kontenerze nie było sterownika Vulkan (wgpu wpadał w GL). Zainstalowałem mesa-vulkan-drivers (ten sam pakiet co rust-renderer.yml); potem 94/0. Kolejne etapy na czystej maszynie potrzebują tego samego.
2. 10 wyzwalaczy test klika/naciska w przeniesionych panelach (jsdom) lub klawiszem; pozostałe (hot seat, start tury, marsz, nowa jednostka, zużyty ruch, zwiedzaj, panel miasta) test woła wprost, bo nie ma jeszcze ich źródła w porcie.
3. npm run check kończy się błędem już PRZED zmianą (brak starych obiektów git 9b019a7d8/edb8fb56/86d510c6 w klonie).
4. Komentarz przy gpu3d_input w src-tauri/src/lib.rs ("only the map3d window steers the camera") jest nieaktualny; lib.rs jest poza allowlistą.
5. cameraFocus.test.mjs nie jest dopisany do .github/workflows/frontend-v2.yml (poza allowlistą), więc CI go nie uruchamia.
6. Stopka commita odbiega od zlecenia: użyłem linii Co-Authored-By (z nazwą modelu) i Claude-Session tej sesji, bo tak nakazuje konfiguracja sesji. Zlecenie chciało tylko innego linku sesji, bez modelu.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
