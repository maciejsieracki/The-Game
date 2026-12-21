STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-NATYWNA-PROBA-2-20261221
GOAL: natywna weryfikacja 4 punktów po df06fe283 - kontrola końcowa wyniku próby #2 (b82793ee9)
ZMIANY/COMMIT: b82793ee9; merge-base: c8ed224c0 i df06fe283 są przodkami (is-ancestor OK). diff c8ed224c0..HEAD = 7 plików wyłącznie w runs/<ID>/ (10-operator-r1.md + proba/: 2 PNG, app-stderr.txt, log.txt, wynik.json, xvfb.txt) - zgodne z allowlistą; brak zmian kodu gry/harnessu/gra/; git diff --check OK.
TESTY (ponowne pomiary w świeżym worktree):
- md5: 00-przed.png = 01-po-3d.png = a6d0119372ae3170fb4ff1e1e2a73f19; app-stderr.txt = bca6902f40ebf318469c06f552e07d2d - zgodne z raportami.
- app-stderr: "gpu3d: disabled: create_surface(map3d): the underlying handle is not available" - potwierdzone (3 linie, środkowa DRI3 pominięta w cytacie Operatora - kosmetyka).
- Analiza przyczyny potwierdzona w źródłach: src-tauri/src/gpu3d/mod.rs show() przed create_surface i hide() w ścieżce błędu; tao-0.35.3 linux/window.rs set_visible tylko wysyła WindowRequest::Visible kanałem, raw_window_handle_rwh_06 zwraca HandleError::Unavailable gdy GdkWindow == None. Naprawa df06fe283 nieskuteczna przy synchronicznym setup().
- Werdykty: P1 FAIL, P2-P4 NIE_ZMIERZONO - uczciwe, poparte dowodami. Natywnego uruchomienia NIE wykonywałem (limit 1 przebiegu wykorzystany przez Operatora); cargo nie budowałem (brak zmian kodu) - brak .target do usunięcia.
UWAGI: wynik próby negatywny dla gry (3D na Linux nadal niedostępne) - to wynik pomiaru, nie wada pracy tematu. Drobne przesunięcia numerów linii tao w raporcie.
BLOKADY: wada kodu gry poza allowlistą -> temat naprawczy R3D (Opus): realizacja okna przed create_surface (odroczenie/realize GTK/leniwe przy apply_view 3D) + test realny, potem ABC o próbę #3.
RUNDY: 1/5
NASTĘPNY KROK: orkiestrator - integracja dowodów i dispatch tematu naprawczego.
DEPLOY/PUSH: NIE WYKONANO
