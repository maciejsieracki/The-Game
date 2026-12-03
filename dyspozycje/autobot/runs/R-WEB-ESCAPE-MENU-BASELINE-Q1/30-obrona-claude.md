STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-ESCAPE-MENU-BASELINE-Q1
GOAL: Obrona kandydata be447413d (pomiar Escape vs menu pauzy, bez zmian gra/src) wobec zarzutów Evaluatora z c2554ee0f7ae03b374f5b733d2671a7ca7dbda89. Rozstrzygnięcie operatora bez zmian: SPÓJNE.

ZMIANY-COMMIT: brak zmian w gra/src i gra/data. Zmiana tylko w tym raporcie (runs/R-WEB-ESCAPE-MENU-BASELINE-Q1/30-obrona-claude.md). Nie zmieniano pomiaru ani wyników live-raw.json.

ODPOWIEDZI NA ZARZUTY:

Zarzut 1 (c: okno miasta NIE_ZMIERZONO na żywo): ODRZUCAM z DOWODEM (kod, nie pomiar na żywo).
- Escape ma jedną obsługę: gra/src/main.ts:50310-50330 (keydown na window). Nie zawiera żadnej gałęzi, która otwiera menu pauzy. Gałęzie to zamknięcia i wyjścia: isSaveLoadDialogOpen -> hideSaveLoadDialog, isGamePauseMenuOpen -> hideGamePauseMenu, tryb okolicy -> exitOkolicaMapMode, dismissPlayerUnitSelectionIfAny, na końcu hideCityPanelFull.
- Jedyne wywołanie otwierające menu w gra/src: toggleGamePauseMenu w gra/src/main.ts:29708 (onOpenMenu, przycisk HUD data-act="menu"). Definicja: gra/src/ui/gamePauseMenu.ts:315. showGamePauseMenu jest wywoływane wyłącznie z toggle (gamePauseMenu.ts:320).
- Żaden inny keydown listener (cityPanel.ts, cityUxFrame.ts, siegeMapPanel.ts, cityCaptureNotice.ts, cityAttackChoice.ts, unitForeignPick.ts, armyMergePanel.ts, diplomacyAudience.ts) nie wywołuje toggle ani show menu pauzy. gra/src/ui/cityPanel.ts nie zawiera słowa Escape.
- Wniosek: stan okna miasta nie może doprowadzić Escape do otwarcia menu pauzy, więc wniosek nie zależy od pomiaru okna miasta. Pomiar na żywo (c) pozostaje NIE_ZMIERZONO i jest jawnie zapisany w 10-operator-claude.md.

Zarzut 2 (d: haka captureCityByBarbarians na jedynym mieście, mierzony jeden wariant porażki): PRZYJMUJĘ jako zawężenie zakresu.
- Pomiar (d) dotyczy jednego wariantu porażki (utrata jedynego miasta przez zdobycie barbarzyńców; gra/tools/escape-menu-baseline-live.cjs, funkcja endTurnToLose). Ekran porażki i overlay (#__victory_screen__.vsc-overlay.lose, live-raw.json: victoryLoseOverlay 1) są te same co w grze, ale inne warianty porażki NIE_ZMIERZONO.
- Dlaczego to nie zmienia wniosku: handler Escape (main.ts:50310-50330) nie ma gałęzi zależnej od przyczyny porażki ani od stanu miast; menu otwiera tylko przycisk HUD (main.ts:29708).

ZMIANA W RAPORCIE OPERATORA: brak zmiany wyniku. Tabela (a)–(d) i rozstrzygnięcie SPÓJNE bez zmian.

POZIOM USTAWIEŃ: pomiar Escape nie zależy od trudności ani suwaków (zgodnie z dispatchem). Maksimum nie ustawiano; wpływ suwaków na Escape NIE_ZMIERZONO.

TESTY: nie uruchamiano Chromium ponownie w tej rundzie; obrona dotyczy zarzutów kodowych i zakresu. Wyniki żywe z live-raw.json (runda 1) potwierdził niezależnie Evaluator (20-evaluator-claude.md). Sprawdzenia kodowe: grep i odczyty wskazane wyżej na be447413d.

BLOKADY: brak. Luki jawne: (c) okno miasta NIE_ZMIERZONO na żywo (bez wpływu na wniosek, patrz zarzut 1); (d) jeden wariant porażki.

RUNDY: 1/5 (obrona w rundzie 1). Ostatni werdykt Evaluatora: PASS-WITH-NOTES.
NASTĘPNY KROK: Final Control (Sonnet) ocenia rozstrzygnięcie SPÓJNE na podstawie tabeli (a)–(d) z live-raw.json i powyższych dowodów kodowych.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Zarzut 5 z R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1 (Escape po powrocie) można zamknąć jako nie-regresję: Escape nie otwiera menu pauzy w żadnym sprawdzonym stanie (zwykła partia, po porażce, po powrocie).
- Jeśli właściciel uzna lukę panelu miasta za istotną, pomiar (c) z otwartym panelem miasta wymaga osobnego haka lub ścieżki UI; nie był częścią tego tematu.
