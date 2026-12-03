# R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1 — raport Operatora (runda 1/5)

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1 (okno bitwy barbarzyńskiej nad Menu gry przysłania Zapisz)
GOAL: potwierdzić na żywo, czy okno bitwy zasłania przycisk Menu gry i pozycję Zapisz; naprawić tylko potwierdzony błąd warstwy UI albo udokumentować NIE_ODTWORZONO z pomiarami.
BAZA: origin/main 554a62e45d8f2d41fdd8ac4fc901e5391205a88b (checkout --detach, worktree wf_4cde43bf-f46-1).

## Co zrobiono
- Odczytano dispatch (00-dispatch.md), DODATEK (00-dispatch-DODATEK-claude.md) oraz raport źródłowy 10-operator-claude.md i runner save241-starvation-t16-t30.cjs z gałęzi dispatchów.
- Analiza statyczna warstw (kod w bazie 554a62e45):
  - Okno bitwy: gra/src/battle/battleScene.ts ok. L2904–2915: `this.overlay` = div `position:fixed; inset:0; zIndex:'9999'; background:rgba(0,0,0,0.88)` dołączony do body. Jest to pełnoekranowa, nieprzezroczysta warstwa przechwytująca kliki.
  - Przycisk Menu: gra/src/ui/hud.ts L1590 (`menuBtn`, akcja `menu` L1684) → `onOpenMenu` (gra/src/main.ts ok. L29706) → `toggleGamePauseMenu()`. Kontener HUD `.civ-hud` ma z-index 310 (hud.ts L622); dolny dok narzędzi `Z_MAP_CONTROLS` = 309 (hudLayout.ts L12).
  - Menu pauzy: gra/src/ui/gamePauseMenu.ts L57 `.civ-pause` z-index 480, dołączane do body (L193).
  - Pre-bitewne: gra/src/ui/preBattle.ts L447 `.pb-overlay` z-index 9900, pełnoekranowe.
  - Wniosek statyczny: przy otwartym oknie bitwy (z-index 9999) przycisk Menu (z-index 310) i menu pauzy (480) leżą POD warstwą bitwy. Zapis z menu jest więc niedostępny, o ile w czasie bitwy nie istnieje inny element Menu o z-index > 9999. Kod battleScene.ts ok. L11375 (`_setBattleChromeForEndScreen`) mówi, że pasek Taktyka/Strategia, rail i minimapa mają z-index > overlay bitwy — Menu z toolbaru (hud.ts L1590) może być jednym z nich. NIE ROZSTRZYGNIĘTE statycznie.
- Nie wykonano pomiaru elementFromPoint w Chromium na 3 rozmiarach (1280x720, 1366x768, 1920x1080). Powód: brak gra/node_modules w worktree (wymagane npm ci) oraz brak uruchomionego harnessu wywołania bitwy barbarzyńskiej w tej rundzie. Pomiar: NIE_ZMIERZONO.

## Decyzja i zmiany kodu
- Nie wprowadzono zmian w gra/src ani gra/data. Nie utworzono gra/tools/battle-window-save-menu-*.cjs.
- Powód: bez czerwonego testu na bazie i bez pomiaru nie ma dowodu błędu. Kod battleScene.ts sugeruje, że pełnoekranowa bitwa jest świadomym projektem (ukrywanie chrome w końcowym ekranie), więc podniesienie Menu nad bitwę to zmiana zachowania UI, a nie minimalna poprawka z-index. Zachowanie gry (czy Menu/Zapis ma być dostępne w bitwie) jest sprawą gry i wymaga decyzji właściciela według ZASAD ABC, nie decyzji Operatora.
- Zapis z okna przedbitewnego w trakcie tury AI: NIE ZMIENIANO (zgodnie z dispatchem).

## Kryterium binarne
Ani (a) (brak testu czerwonego/zielonego), ani (b) (brak pomiarów elementFromPoint). Temat niezakończony w tej rundzie.

## TESTY
- Brak uruchomionych testów i bramek (brak node_modules; nie wykonano npm ci ani builda). Liczby: NIE_ZMIERZONO.
- Dowody: odczyty z kodu źródłowego (numery linii z origin/main 554a62e45).

## BLOKADY
1. Brak pomiaru na żywo (elementFromPoint, getBoundingClientRect okien i menu) — NIE_ZMIERZONO.
2. Czy Menu/Zapis ma być dostępne w oknie bitwy barbarzyńskiej, to sprawa gry: wymaga pytania ABC do właściciela przed zmianą kolejności warstw.
3. Dispatch przyjmuje „decyzja produktowa już zapadła w zasadzie”; nie znaleziono w rejestrze wpisu potwierdzającego to ustalenie. Operator nie przyjmuje tego jako decyzji.

## UWAGI-DLA-ORKIESTRATORA
1. Kandydat do rundy 2 (Operator): pomiar na żywo w Chromium (npm ci w worktree lub istniejący build), scenariusz bitwy barbarzyńskiej, elementFromPoint w środku przycisku Menu i pozycji Zapisz przy trzech rozmiarach okna. Bez pomiaru nie ma podstaw do zmiany z-index.
2. Jeśli pomiar potwierdzi zasłanianie: decyzja, czy nad bitwą ma być Menu (podniesienie z-index dolnego doku/Menu ponad 9999 albo przepuszczanie zdarzeń) — pytanie ABC do właściciela, z wariantami o skutku dla gracza.
3. Zapis z okna przedbitewnego w turze AI: wymaga osobnego sprawdzenia, czy snapshot zapisuje aiCmdResume (dispatch zakazuje zmiany w tym temacie; opisuję tylko jako ryzyko).
4. /tmp/code-sign w tym środowisku jest dowiązaniem do /opt/env-runner/environment-manager; podpis commitów próbowano zweryfikować przy commicie (patrz DEPLOY/PUSH).

ZMIANY/COMMIT: tylko ten raport (dyspozycje/autobot/runs/R-WEB-BATTLE-WINDOW-COVERS-SAVE-MENU-Q1/10-operator-claude.md). Kod gry bez zmian.
NASTĘPNY KROK: runda 2 Operatora z pomiarem live (lub pytanie ABC, jeśli orkiestrator uzna, że pomiar nie jest potrzebny do decyzji).
DEPLOY/PUSH: NIE WYKONANO
RUNDY: 1/5
