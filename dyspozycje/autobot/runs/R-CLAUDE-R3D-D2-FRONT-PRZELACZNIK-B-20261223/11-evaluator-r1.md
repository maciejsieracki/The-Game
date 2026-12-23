STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-FRONT-PRZELACZNIK-B-20261223
GOAL: mapa 3D domyślnie przy gpu3d; przełączanie 2D/3D w trakcie gry w obie strony; wybór przetrwa restart.
ZMIANY/COMMIT: oceniono 85128744ade6d0b6cc35b7befa009426ab59fde5 względem d2d838efc; bez zmian kodu i commitów.
Zakres: 5 plików (dispatch, tabela, main.mapView.test.mjs, main.ts, settings.rs), wszystkie w allowliście; settings.rs to wyłącznie test.
KRYTERIA:
1. PRAWDA: tabela, 12 wierszy, obejmuje wszystkie scenariusze z NAJPIERW; najważniejsze dowody sprawdzone w kodzie.
2. PRAWDA: luki 1-3 potwierdzone w main.ts bazy (linie 173-181, presentSession bez przycisku) i naprawione. Rust ustawia fazę Failed i zwalnia blokadę przed zdarzeniem, więc ponowne get_map_view zwraca available=false.
3. PRAWDA: przycisk montowany w presentSession (main.ts:300), także po wczytaniu i założeniu miasta; test uruchamia prawdziwy main.ts, atrapą jest Tauri i kreator.
4. PRAWDA: własne mutacje: main.ts z bazy 8/8 czerwone; bez montażu 7 (T1-T5, T7, T8); stara obsługa zdarzenia T5; bez odczytu po listen T6.
5. PRAWDA: NIE_ZMIERZONO oznaczone jawnie; w tej ocenie natywnego okna też nie uruchamiano.
6. PRAWDA: patrz TESTY.
TESTY (własny świeży worktree): node --test 217/217; tsc 0; cargo test --features gpu3d --lib 97 passed, 1 ignored; cargo test --lib 22 passed; clippy -D warnings -A clippy::incompatible_msrv z gpu3d i bez: 0; fmt 0; git diff --check czysto. test:i18n pominięty zgodnie z dispatchem (locales bez zmian). Logi: eval-front.log, eval-cargo.log.
BLOKADY: brak
UWAGI (nie wymagają Obrony):
- Przycisk jest w sekcji Ustawienia, domyślnie zwiniętej; miejsce zgodne z dispatchem A ("pasek mapy/ustawienia").
- focus_map3d nadal nieużywane przez front; opisane w tabeli, decyzja właściciela.
- Awaria okna 3D zapisuje "2d" (gpu3d switch_to_2d, zachowanie z części A), więc po restarcie gra zostaje w 2D do ręcznej zmiany; poza allowlistą, kandydat dla gpu3d. Tabela (wiersz 10) tego nie wymienia.
- Komentarz ui/languageSwitch.ts "language is its only entry" nieaktualny, poza allowlistą.
RUNDY: 1/5
NASTĘPNY KROK: Final Control
DEPLOY/PUSH: NIE WYKONANO
