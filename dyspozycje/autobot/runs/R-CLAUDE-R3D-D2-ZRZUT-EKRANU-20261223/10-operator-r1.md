STATUS: PASS
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-ZRZUT-EKRANU-20261223
GOAL: Okno 3D ma zrzut ekranu dokładnie wtedy i tak, jak ma go web dla gracza; jeśli web go nie ma, wynikiem jest raport „nie dotyczy” bez kodu.
WYNIK: NIE DOTYCZY. Web (pin 07d2fbd72) nie daje graczowi zrzutu mapy ani okna.
ZMIANY/COMMIT: 96358f9defc2e3926a4bdc012eef8ff3c8e257f5; tylko dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-ZRZUT-EKRANU-20261223/tabela-zrzut.md (allowlista). Zero zmian w kodzie.
KRYTERIA: 1 PRAWDA (tabela: gracz osobno, narzędzia testowe osobno, wzorce i zakres); 2 PRAWDA; 3 nie dotyczy; 4 PRAWDA.
TESTY: git diff --check eaad84575..HEAD czysty; diff względem bazy: tylko katalog runu (dispatch i tabela). Pomiar PRZED = PO: kod bez zmian. Cargo i testy frontu pominięte zgodnie z BRAMKI dispatchu.
UWAGI:
- Analiza statyczna, gry nie uruchamiano.
- Najbliższe trafienia: miniatura jednostki z osobnego płótna (unitMiniPreview.ts:36,107), pobranie raportu czasów jako tekst (perfReport.ts:168), kopiowanie raportów tekstowych.
- Port ma tylko diagnostyczny zapis PNG (autopilot CIV_GPU3D_AUTOPILOT=1 i scene.rs), bez wejścia dla gracza.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: Evaluator
DEPLOY/PUSH: NIE WYKONANO
