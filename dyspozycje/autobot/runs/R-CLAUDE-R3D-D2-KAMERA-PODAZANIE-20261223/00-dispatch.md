# DISPATCH R-CLAUDE-R3D-D2-KAMERA-PODAZANIE-20261223 (dział D2 OKNO, pozycja D2-2)
TEMAT: R-CLAUDE-R3D-D2-KAMERA-PODAZANIE-20261223
RUNDA: 1/5
DATA: 2026-12-23
DOMAIN: GAME
ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: Operator, Obrona, Evaluator, Final Control: opus, low (praca 3D, dyspozycja właściciela 2026-12-23)

## WYZWALACZ
Przydział orkiestratora (ZADANIA-DZIALOW.md, D2 poz. 2) i zgoda właściciela w sesji D2 na realizację pozycji po kolei; poz. 1 (FOCUSHEX-UI) zamknięta przez FC.

## KONTEKST
Okno 3D ma animację ruchu jednostki (src-tauri/src/gpu3d/move_anim.rs) i kamerę (camera.rs). Nie ustalono, czy web przesuwa kamerę za ruszającą się jednostką.

## NAJPIERW
1. Stan PRZED: testy src-tauri gpu3d --lib.
2. Web, pin 07d2fbd72 (tylko git show): przejrzyj WSZYSTKIE drogi zmiany celu kamery (camera.ts: focusAt, pan, zoom, update; wszystkie użycia camCtrl i camera.position/lookAt w gra/src) oraz cały przebieg ruchu: start, każda klatka animacji, koniec, ruch AI i barbarzyńców, marsz wieloturowy, auto-zwiedzanie, ruch zakończony walką.

## GOAL
Kamera 3D podczas i po ruchu jednostki zachowuje się dokładnie tak jak w webie; jeśli web jej wtedy nie rusza, port też nie, a wynikiem jest raport „nie dotyczy” bez zmian kodu gry.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela runs/<ID>/tabela-kamera-ruch.md: każdy rodzaj ruchu z listy wyżej → czy web rusza kamerę → plik:linia dowodu, także dla odpowiedzi „nie”.
2. Dla każdego rodzaju ruchu, który okno 3D już obsługuje: porównanie z portem (plik:linia).
3a. Jeśli są różnice: poprawka oraz nowy test gpu3d, który czerwienieje po cofnięciu poprawki.
3b. Jeśli różnic nie ma: brak zmian kodu produkcyjnego. Dopuszczalny jest jeden test strażnik w src-tauri/src/gpu3d/camera.rs lub mod.rs („ruch jednostki nie zmienia celu ani odległości kamery”), tylko jeśli taki test jeszcze nie istnieje i czerwienieje po mutacji.
4. Rodzaje ruchu, których port jeszcze nie ma, są wypisane jako „brak źródła w porcie”, bez kodu.
5. Bramki zielone.

## ALLOWLISTA
src-tauri/src/gpu3d/** z wyjątkiem move_anim.rs i obsługi resize/pixel ratio; dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-KAMERA-PODAZANIE-20261223/**.
NIE: move_anim.rs, runtime ruchu (temat RUCH-SCIEZKA), skala ekranu i rozmiar surface (temat PIXELRATIO), renderer, engine, frontend-v2, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-kamera-podazanie, baza 2d23881733763a480a47a9224efc1162ada15627 (wip). Wynik D2-1 (camera.rs, mod.rs, battle.rs) jest na rust-port-wip/claude-d2-focushex-fc i nie jest w bazie: nie powielaj go; przy zmianie tych plików odnotuj możliwy konflikt.

## BRAMKI
src-tauri: cargo test --features gpu3d --lib; clippy (znany incompatible_msrv engine/bridge.rs:34 tylko zaraportuj); cargo fmt --check; git diff --check. Przy braku zmian w kodzie wystarczą: gpu3d --lib raz jako stan PRZED oraz diff --check.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
„Nie dotyczy” wolno napisać dopiero po przejrzeniu wszystkich użyć camCtrl i kamery w web, nie po samym grepie „follow”. Nazwa funkcji ani komentarz nie są dowodem, dowodem jest kod na ścieżce ruchu.

## PROCEDURA NAPRAWCZA PRZY FAIL
Evaluator wskazuje konkretny defekt (plik:linia, oczekiwana poprawka); kolejna runda na tym samym ID i tej samej gałęzi. Po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9. Bez natywnego uruchamiania aplikacji, więc zamiast zrzutu z przeglądarki dowodem jest test stanu kamery z mutacją. Decyzja produktowa: DECISION_REQUIRED.

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-kamera-podazanie-fc → integracja orkiestratora.
