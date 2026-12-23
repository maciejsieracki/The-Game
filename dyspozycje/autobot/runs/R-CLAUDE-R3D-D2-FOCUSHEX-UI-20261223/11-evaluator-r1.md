STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FOCUSHEX-UI-20261223
GOAL: te same wywołania fokusu kamery co web: frontend-v2 -> gpu3d FocusHex; nic ponad web.

Wynik: wyzwalacze zgadzają się z web, bramki zielone. Jedna wada do naprawy przed FC (U1).

USTALENIA
U1 (do naprawy). Zamknięcie panelu miasta w trakcie bitwy gubi powrót kamery i psuje następny panel.
  - Miejsce: src-tauri/src/gpu3d/battle.rs:257 (world_input_allowed), użycie runtime.rs:643. Przy otwartej bitwie
    restoreFocus/focusHex/saveFocus są odrzucane, a saved_focus w CameraRig zostaje.
  - Web: bitwa blokuje tylko camCtrl.update() (main.ts:44285), focusAt działa. Esc w bitwie woła
    hideCityPanelFull (main.ts:43908-43929) -> focusAt(saved) i cityPanelViewSaved = null (6600-6603).
  - Sonda (usunięta): save, focus, restore przy battle_open=true -> kamera nie wróciła; następny cykl panelu
    już poza bitwą -> kamera wróciła do STAREJ pozycji sprzed bitwy, nie do bieżącej.
  - Usterkę saved_focus wprowadza ten commit (SaveFocus/RestoreFocus są nowe); w runtime ujawni się dopiero
    po zamontowaniu panelu miasta.
  - Poprawka: w world_input_allowed przepuszczać input.is_focus_request() także przy otwartej bitwie, dodać test
    (zamknięcie panelu w bitwie przywraca kamerę; następny save zapamiętuje nową), poprawić ostatnią sekcję tabeli
    ("Podczas otwartej bitwy okno 3D odrzuca fokus").

SPRAWDZONE SAMODZIELNIE (własny worktree na 77c0c340, usunięty)
- Zakres: diff 017eafde..77c0c340 = 6 plików, wszystkie w allowliście; move_anim.rs, runtime.rs, renderer, engine nietknięte.
- Tabela: grep focusAt w main.ts @07d2fbd72 = 21 wywołań, 12 w grze, 9 haków/presetów; każde z tabelą zgodne
  (dystans, kolejka jednostek, strażniki Spacji, kolejność przy buncie, zapis kamery raz).
- main.ts frontu faktycznie nie montuje żadnego z tych paneli; żywe akcje (klik heksa 2D, założenie miasta,
  wczytanie) w web nie ruszają kamery, więc brak podpięcia nie jest wadą. Efekt w działającej grze: na razie żaden.

TESTY
- src-tauri cargo test --features gpu3d --lib: 96 passed / 0 failed / 1 ignored.
- frontend-v2 node --test (src + tools): 209/0; tsc 0; test:i18n bez błędów; check-no-logic-imports 0 trafień.
- clippy -D warnings: tylko znany incompatible_msrv engine/bridge.rs:34; z -A clippy::incompatible_msrv czysto.
- cargo fmt --check 0; git diff --check 0.
- Mutacje: 6/6 w cameraFocus.ts wykryte; 2/2 w Rust (filtr nadawcy, zapis raz) wykryte.
- Nie mierzono: stan PRZED (94 i 193 to liczby Operatora; 96 = 94 + 2 nowe testy), natywna aplikacja (zakaz), harnessy DOM.

UWAGI POZA ALLOWLISTĄ (nie dla Obrony)
- src-tauri/src/lib.rs:399-400: komentarz "only the map3d window steers the camera" nieaktualny.
- .github/workflows/frontend-v2.yml nie uruchamia cameraFocus.test.mjs.

ZMIANY/COMMIT: brak zmian (oceniany 77c0c340245fa5273412e695d594301174f4f272)
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Obrona (U1), potem ponowna ocena i Final Control
DEPLOY/PUSH: NIE WYKONANO
