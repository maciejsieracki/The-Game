STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-ESCAPE-MENU-BASELINE-Q1
GOAL: Niezależna ocena kandydata be447413d (pomiar Escape vs menu pauzy, bez zmian gra/src) względem bazy 4aadd3f01.
ZMIANY/COMMIT: kandydat be447413d; ten raport. Allowlista: git diff --name-only 4aadd3f01..be447413d = 10-operator-claude.md, a-normal-escape.png, live-raw.json (runs/R-WEB-ESCAPE-MENU-BASELINE-Q1/) oraz gra/tools/escape-menu-baseline-live.cjs. Wszystko w allowliście; zero zmian gra/src i gra/data; żaden test nie osłabiony (nie dotknięto istniejących).

TESTY (własne, odtworzone przeze mnie):
- Build: vite build do /tmp (npm ci --ignore-scripts), bundle z be447413d (gra/src identyczne z bazą).
- Chromium headless, ?playtest=mapa, skrypt kandydata ponownie uruchomiony: (a) Escape zwykła partia: pauseBox 0->0, menu NIE otwarte; (b) menu otwarte -> Escape: 1->0; (c) modal zapisu -> Escape: sl 1->0, pause 1 zostaje; (c2) drugi Escape: pause 0; (d) lose overlay 1 -> po „Wróć na mapę” 0 -> Escape: pauseBox 0; kontrola przycisku „Menu”: pauseBox 1. errors: []; fatal: brak. Wyniki identyczne z live-raw.json operatora.
- Kod: main.ts:50310–50330 (handler Escape) tylko zamyka (save/load, menu pauzy, okolica, zaznaczenie, panel miasta) — brak gałęzi otwierającej menu; dok. R-ESC-PELNY-EKRAN-Q1 (menu pauzy bez zmian) zgodne z raportem.
- MUTACJA własna: w handlerze Escape dopisałem toggleGamePauseMenu() po hideCityPanelFull(); przebudowa + ten sam skrypt: wiersz (a) zmienia się na menuOpened=true (pauseBox 1). Test dowodowy jest więc czuły na zmianę zachowania, a Escape faktycznie dociera do handlera (wynik nie jest pusty). Mutacja cofnięta (git checkout), worktree czysty.
- Poziom ustawień: dla Escape nieistotny (nie zależy od trudności/suwaków); zgodnie z dispatchem nie ustawiano maksimum.

ZARZUTY (nieblokujące):
1. (c) okno miasta: NIE_ZMIERZONO na żywo — zmierzono tylko modal zapisu; operator zapisał to jawnie i oparł wniosek o kod (hideCityPanelFull jako ostatnia gałąź + stos overlayów). Luka niska; nie zmienia rozstrzygnięcia SPÓJNE dla (a)/(d).
2. Pomiar (d) używa haka captureCityByBarbarians na jedynym mieście (stan sztuczny, ale ten sam ekran porażki co w grze); mierzy jeden wariant porażki.

Brak zarzutów dotyczących allowlisty, osłabionych testów, zmian logiki gry, fałszywych liczb. Rozstrzygnięcie operatora (SPÓJNE; zarzut 5 DEFEATMAP = nie regresja) potwierdzone niezależnie.

BLOKADY: brak.
RUNDY: ocena Evaluatora dla rundy 1/5; werdykt końcowy należy do Final Control.
NASTĘPNY KROK: Obrona -> Final Control.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: opcjonalnie pomiar (c) z panelem miasta, jeśli właściciel uzna lukę za istotną; nie ma poprawki do zgłoszenia.
