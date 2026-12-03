STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ESCAPE-MENU-BASELINE-Q1
GOAL: Ustalić, czy Escape otwiera menu pauzy w zwykłej partii i po ekranie porażki; rozstrzygnąć spójność.
ZMIANY/COMMIT: kandydat 155f4791c (baza 4aadd3f01 jest przodkiem; merge-base --is-ancestor = OK). Diff: 5 plików, 312 wstawień, tylko gra/tools/escape-menu-baseline-live.cjs i runs/R-WEB-ESCAPE-MENU-BASELINE-Q1/** (zero zmian gra/src, gra/data) = zgodne z allowlistą.
TESTY (własne, surowe wyjście): tsc --noEmit exit 0 (0 błędów); logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0. Test tematu: własny build vite + realny headless Chromium, ponowny przebieg escape-menu-baseline-live.cjs, errors=[], wynik zgodny z live-raw.json: (a) Escape bez okien -> menu NIE otwarte; (b) Escape przy otwartym menu -> zamyka; (c) modal zapisu: 1. Escape zamyka modal (menu zostaje), 2. Escape zamyka menu, menuOpened=false; (d) po porażce i „Wróć na mapę” Escape -> menu NIE otwarte, przycisk Menu otwiera (pauseBox=1). Dowód kodowy: main.ts:50310-50330 handler Escape ma tylko gałęzie zamykające; escapeOverlayStack.ts tylko zamyka; jedyne wywołanie toggleGamePauseMenu = main.ts:29708 (przycisk HUD).
Pozostałe bramki referencyjne z §6 (generator mapy, mgła, AI buduje itd.) nie uruchamiane — brak zmian w gra/src, więc kandydat nie może ich zmienić względem bazy; NIE_ZMIERZONO.
ZARZUTY: (1) okno miasta NIE_ZMIERZONO na żywo — ODRZUCONY jako blokujący: handler nie ma gałęzi otwierającej menu, wniosek kodowy zgodny; luka jawnie zapisana (uwaga). (2) jeden wariant porażki (captureCityByBarbarians) — PRZYJĘTY jako zawężenie zakresu, bez wpływu na wniosek (handler nie zależy od przyczyny porażki).
ROZSTRZYGNIĘCIE: SPÓJNE — Escape nigdzie nie otwiera menu pauzy; menu tylko z przycisku „Menu”. Brak regresji po porażce. Poziom maksymalny ustawień nieistotny dla tego testu.
BLOKADY: brak
RUNDY: 1/5
NASTĘPNY KROK: integracja orkiestratora (artefakty pomiarowe); ewentualnie osobny temat produktowy "czy Escape ma otwierać menu" — decyzja ABC właściciela, poza zakresem.
DEPLOY/PUSH: NIE WYKONANO
