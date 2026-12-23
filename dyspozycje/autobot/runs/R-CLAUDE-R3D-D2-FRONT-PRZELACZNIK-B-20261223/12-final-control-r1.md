STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223
GOAL: mapa 3D domyślnie przy gpu3d; gracz przełącza 2D/3D w trakcie gry w obie strony; wybór przetrwa restart.
ZMIANY/COMMIT: sprawdzono 85128744ade6d0b6cc35b7befa009426ab59fde5; merge-base = d2d838efc (baza jest przodkiem). 5 plików, wszystkie w allowliście; settings.rs to wyłącznie nowy test. FC nic nie zmienia ani nie commituje.
KRYTERIA:
1. PRAWDA: tabela ma 12 wierszy i obejmuje wszystkie scenariusze z NAJPIERW.
2. PRAWDA: luki 1-3 potwierdzone w kodzie bazy i naprawione. Faza Failed wynika z is_available, więc ponowne get_map_view po awarii okna zwraca available=false.
3. PRAWDA: main.ts:300 montuje przycisk w widoku sesji; test uruchamia faktyczny main.ts (atrapy: Tauri i kreator nowej gry).
4. PRAWDA: mutacje powtórzone: main.ts z bazy 8/8 czerwone; bez montażu 7 (T1-T5, T7, T8); stary nasłuch T5; bez odczytu po listen T6.
5. PRAWDA: NIE_ZMIERZONO oznaczone jawnie; FC też nie uruchamiał natywnej aplikacji.
6. PRAWDA: patrz TESTY.
TESTY (świeży worktree): node --test 217/217; tsc 0; cargo test --features gpu3d --lib 97 passed, 1 ignored; cargo test --lib 22 passed; clippy --all-targets -D warnings -A clippy::incompatible_msrv z gpu3d i bez: 0; fmt 0; git diff --check czysto. test:i18n pominięty zgodnie z dispatchem (locales bez zmian). Logi: fc-front.log, fc-cargo.log.
BLOKADY: brak
UWAGI (bez Obrony):
- Przełączanie w natywnym oknie podczas gry: NIE_ZMIERZONO.
- Przycisk jest w sekcji Ustawienia, domyślnie zwiniętej.
- Awaria okna 3D (GiveUp) zapisuje "2d" (gpu3d/mod.rs:335, 479), więc po restarcie gra zostaje w 2D mimo braku wyboru gracza. Zachowanie z części A, poza allowlistą; kandydat dla gpu3d.
- focus_map3d nadal nieużywane przez front; do decyzji właściciela.
- Komentarz ui/languageSwitch.ts:66 nieaktualny, poza allowlistą.
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora
DEPLOY/PUSH: NIE WYKONANO
