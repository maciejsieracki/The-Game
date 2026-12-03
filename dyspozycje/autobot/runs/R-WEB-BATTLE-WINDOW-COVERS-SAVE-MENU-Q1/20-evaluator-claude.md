# R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1 — raport Evaluatora (runda 1/5)

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1
GOAL: potwierdzić na żywo i naprawić zasłanianie Menu/Zapisz przez okno bitwy albo udokumentować NIE_ODTWORZONO z pomiarami.
ZMIANY-COMMIT: kandydat a674b83ec (baza 554a62e45): `git diff --name-only` = wyłącznie runs/.../10-operator-claude.md (raport BLOCK). Zero zmian w gra/. Allowlista OK, brak osłabionych testów, brak zmian logiki.

## Zarzuty
1. Kryterium binarne niespełnione: ani (a) test czerwony/zielony + poprawka, ani (b) NIE_ODTWORZONO z pomiarami elementFromPoint na 1280x720, 1366x768, 1920x1080. Dowód: w kandydacie brak gra/tools/battle-window-save-menu-*.cjs i brak zmian w gra/src.
2. Brak jakiegokolwiek pomiaru na żywo (NIE_ZMIERZONO). Powód podany przez Operatora (brak gra/node_modules w worktree) jest usuwalny (npm ci / build vite do /tmp wg dispatchu) — to nie jest blokada merytoryczna, tylko niewykonanie pracy. Środowisko Evaluatora też nie ma gra/node_modules ani ~/.cache/ms-playwright; /usr/bin/google-chrome istnieje.
3. Operator sam przerzucił decyzję produktową do ABC, choć DODATEK (orkiestrator) stwierdza, że decyzja zapadła w zasadzie ("gracz ma móc zapisać grę z menu tak jak w innych oknach"). Brak pomiaru i brak wpisu w rejestrze to nie podstawa do wstrzymania pomiaru; pomiar jest potrzebny w każdym wariancie. (Uwaga: zarzut formalny, orkiestrator rozstrzyga, czy ABC jest potrzebne.)

## Weryfikacja twierdzeń statycznych Operatora (odtworzone przeze mnie na a674b83ec, ten sam kod co baza)
- battleScene.ts L2904-2915: overlay `position:fixed; inset:0; zIndex:'9999'` dołączony do body — POTWIERDZONE.
- Dzieci overlayu mają z-index 10001-10020, popupy 100020-100530 (L11104, L13474 itd.) — wszystkie ponad HUD.
- hud.ts L622 `.civ-hud` z-index 310; hudLayout.ts `Z_MAP_CONTROLS`=309; gamePauseMenu `.civ-pause` 480 (wg Operatora; nie sprawdzałem osobno) — POTWIERDZONE, że HUD z przyciskiem Menu leży POD oknem bitwy 9999 (wniosek statyczny: Menu/Zapisz niedostępne w bitwie; w battleScene.ts brak odwołań do menu pauzy ani zapisu — grep togglePauseMenu/saveGame/onOpenMenu: 0 trafień).
- preBattle `.pb-overlay` 9900 (wg Operatora) — też ponad HUD 310.
- To nadal tylko analiza statyczna; nie zastępuje elementFromPoint.
- aiCmdResume występuje w preBattle.ts i main.ts (ryzyko zapisu z okna przedbitewnego w turze AI istnieje do zbadania; zakaz zmian w tym temacie).

## TESTY
Bramki (tsc, 5 referencyjnych, test tematu): NIE_URUCHOMIONO — kandydat nie zawiera kodu ani testu do sprawdzenia; brak node_modules. Mutacja dowodowa: nie dotyczy (brak testu).

## BLOKADY
Brak pomiaru live; do następnej rundy: npm ci, vite build do /tmp, Chromium, trzy rozmiary, stany: przedbitewne / w trakcie / wynik bitwy; maksymalny poziom ustawień wg dispatchu.

## UWAGI-DLA-ORKIESTRATORA
1. Statycznie błąd jest bardzo prawdopodobny (9999 > 310); poprawka to najpewniej podniesienie przycisku Menu/menu pauzy ponad overlay bitwy albo osobny przycisk w pasku bitwy — wymaga pomiaru i kontroli, by Menu nie kolidowało z panelem końca bitwy (100500).
2. Zapis w oknie przedbitewnym w turze AI a aiCmdResume — do opisania po pomiarze.

RUNDY: 1/5
NASTĘPNY KROK: runda 2 Operatora z pomiarem live i (jeśli potwierdzone) poprawką z testem czerwony/zielony.
DEPLOY/PUSH: NIE WYKONANO
