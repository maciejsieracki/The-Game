# DISPATCH R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223 (dział D2 OKNO, pozycja D2-21)
TEMAT: R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223 · RUNDA: 1/5 · DATA: 2026-12-23 · DOMAIN: GAME · ŚCIEŻKA: A (Workflow)
MODEL + EFFORT: opus, low na wszystkich etapach (praca 3D)

## WYZWALACZ
Przydział orkiestratora z 2026-12-23 (D2 poz. 21, pierwsza po bieżących), uwaga FC z D2-1; zwolnione miejsce po D2-3.

## KONTEKST
D2-1 dostarczył controller/cameraFocus.ts (createCameraFocusTriggers) i tabela-focus.md, ale main.ts nie montuje żadnego panelu, z którego te wyzwalacze wychodzą. Dziś main.ts ma tylko ekran startowy, kreator nowej gry i widok sesji (mapa 2D SVG, założenie pierwszego miasta, zapis/wczytanie, rywale, ustawienia). Panele przeniesione z webu leżą w src/ui (m.in. hud.ts, minimapHud.ts, sidePanelHud.ts, empireOverlayHud.ts).

## NAJPIERW
1. Stan PRZED: testy frontu i tsc.
2. runs/<ID>/tabela-montaz.md: dla KAŻDEGO wyzwalacza z tabela-focus.md: panel źródłowy → jakich danych i komend wymaga → czy most Rust daje je dzisiaj (komenda lub pole DTO, plik:linia) → MONTUJĘ / ZABLOKOWANE (czego dokładnie brakuje i który dział to daje).

## GOAL
Każdy wyzwalacz fokusu, którego panel ma dziś w porcie komplet danych, działa w uruchomionej grze od kliknięcia lub klawisza do przesunięcia kamery 3D, tak jak w web.

## KRYTERIA KOŃCA (PRAWDA/FAŁSZ)
1. Tabela z NAJPIERW kompletna; żaden wyzwalacz nie jest pominięty.
2. Wszystkie pozycje MONTUJĘ są zamontowane w widoku sesji w main.ts istniejącymi, przeniesionymi panelami; dane pochodzą wyłącznie z mostu, bez wartości zmyślonych ani zastępczych.
3. Test na faktycznym main.ts (jak main.mapView.test.mjs): dla każdej zamontowanej pozycji klik lub klawisz w DOM → wywołanie gpu3d_input z właściwym q, r i dystansem; także po wczytaniu gry i po ponownej budowie widoku, bez podwójnych nasłuchów i podwójnych skoków.
4. Nowe testy czerwienieją po usunięciu montażu.
5. onMarchStep i skok po rozkazie marszu NIE są podłączone: robi to okno 3D (D2-2), inaczej kamera skoczy dwa razy.
6. Istniejące funkcje widoku sesji działają nadal (testy frontu zielone), język przełącza się także w nowych panelach.
7. Jeśli ŻADEN panel nie ma kompletu danych: zero zmian produkcyjnych, STATUS BLOCK z tabelą braków.

## ALLOWLISTA
src-tauri/frontend-v2/src/main.ts, src-tauri/frontend-v2/src/controller/cameraFocus.ts i jego test, nowe pliki w src-tauri/frontend-v2/src/controller/ (host wyzwalaczy, dane paneli z DTO) i ich testy, nowy test montażu src/main.cameraFocus.test.mjs, klucze locales tylko dla tekstów, które w web już istnieją, dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223/**.
NIE: przebudowa przeniesionych paneli w src/ui (są kopią web), Rust (gpu3d, lib.rs, engine), renderer, .github, gra/.

## IZOLACJA
Worktree i gałąź claude-wip/d2-montaz-main, baza c52d09bc247ec36b7cd7859a1d2b319f2a1afdaf (wip).

## BRAMKI
Z src-tauri/frontend-v2: node --test $(find src tools -name '*.test.mjs'), npx tsc --noEmit, npm run test:i18n, node tools/check-no-logic-imports.mjs src index.html vite.config.ts; git diff --check. Cargo nie jest potrzebne.

## REGUŁA PRZECIW SAMOOSZUKIWANIU
Panel zamontowany z pustą lub zmyśloną listą nie jest montażem. Test wołający createCameraFocusTriggers wprost nie zalicza kryterium 3. Pozycja ZABLOKOWANE wymaga wskazania brakującego pola lub komendy, nie stwierdzenia „za duże”.

## PROCEDURA NAPRAWCZA PRZY FAIL
Konkretny defekt (plik:linia, poprawka); kolejna runda na tym samym ID i gałęzi; po 5 rundach LIMIT-5-EXCEEDED.

## GRANICE
R-PROC-AUTOBOT.md §9, w tym poz. 6: zmiana widoczna na ekranie wymaga zrzutu z żywego Chromium (Playwright jest w kontenerze; strona frontu z atrapą mostu, dane z prawdziwego DTO) oprócz testów jsdom; zrzut zostaje w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223/, ścieżka i opis w raporcie. Bez natywnego uruchamiania aplikacji. Układ paneli jak w web; decyzja produktowa: DECISION_REQUIRED.

## ŚRODOWISKO (ten kontener)
KAŻDE cargo test/clippy/build poprzedzaj `flock /tmp/claude-0/s/463370339795/scratchpad/cargo.lock` (inne tematy działają równolegle; najwyżej jeden cargo naraz, 4 rdzenie, 15 GB RAM). Niezależne bramki frontu i fmt uruchamiaj równolegle. Poleceń i testów NIE uruchamiaj w głównym checkoucie /home/user/The-Game, tylko w worktree tematu lub własnym świeżym worktree; node --test zawsze z jawną listą plików. Logi i pliki pomocnicze trzymaj poza worktree, w /tmp/claude-0/s/463370339795/scratchpad/log-R-CLAUDE-R3D-D2-CAMERAFOCUS-MONTAZ-MAIN-20261223/. Mutacje cofaj przez kopię pliku, nie przez git checkout. Stopka commita jest dokładnie taka, jak podaje prompt (bez nazwy modelu).

## OBIEG
Operator → Evaluator → (Obrona) → Final Control → push na rust-port-wip/claude-d2-montaz-main-fc → integracja orkiestratora.
