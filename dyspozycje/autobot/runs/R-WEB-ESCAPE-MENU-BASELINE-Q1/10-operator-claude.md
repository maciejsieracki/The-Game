STATUS: PASS
DOMAIN: GAME
TEMAT: R-WEB-ESCAPE-MENU-BASELINE-Q1
GOAL: Ustalić, czy klawisz Escape otwiera menu pauzy w zwykłej partii (bez porażki) i po ekranie porażki „Wróć na mapę”. Rozstrzygnąć: SPÓJNE / REGRESJA lub NIESPÓJNOŚĆ / udokumentowane zamierzenie.
BAZA: origin/main 4aadd3f01 (FALA 953), worktree odłączony na 4aadd3f01. Zmian w gra/src i gra/data: brak.

ZMIANY/COMMIT: pomiar bez zmian w grze. Dodane: gra/tools/escape-menu-baseline-live.cjs (narzędzie pomiaru, allowlista), dyspozycje/autobot/runs/R-WEB-ESCAPE-MENU-BASELINE-Q1/ (ten raport, live-raw.json, a-normal-escape.png).

TESTY (żywy pomiar, realny headless Chromium, bundle Vite `?playtest=mapa` zbudowany do /tmp/escmenu-29561, viewport 1366x768, świeży profil; po teście przeglądarka zamknięta przez skrypt):

| Stan | Escape | DOM po Escape: .civ-pause-box / .civ-sl / overlay porażki | Wynik |
|---|---|---|---|
| (a) zwykła partia na mapie, bez okien | naciśnięty | 0 / 0 / 0 | Escape NIE otwiera menu |
| (b) menu pauzy otwarte (przycisk HUD „Menu”) | naciśnięty | 1 → 0 | Escape zamyka menu |
| (c) modal zapisu (z menu) otwarty | naciśnięty | pause 1, sl 1 → sl 0, pause 1 | Escape zamyka najwyższy modal, menu zostaje |
| (c2) drugi Escape po (c) | naciśnięty | pause 1 → 0 | Escape zamyka menu pauzy |
| (d) po porażce (overlay lose = 1) | — | 0 / 0 / 1 | ekran porażki widoczny |
| (d) po „Wróć na mapę” | — | 0 / 0 / 0 | overlay schowany |
| (d) po powrocie, Escape | naciśnięty | 0 / 0 / 0 | Escape NIE otwiera menu |
| (d-kontrola) przycisk „Menu” po powrocie | klik | pause 1 | przycisk działa, menu się otwiera |

Błędy konsoli / pageerror w przebiegu: 0 (pole errors pusta, live-raw.json).

Pomiar poziomu ustawień: test nie zależy od suwaków ani trudności; mierzono w jednym, domyślnym ustawieniu playtestu (?playtest=mapa, era ustawiona na 1 przez hak setPlayerEraForTest). Poziom maksymalny (Trudny, Koszty jednostek x4, pula Pracy 100%) NIE jest istotny dla Escape i nie był ustawiany: NIE_ZMIERZONO dla wpływu suwaków na to zachowanie.

NIE_ZMIERZONO: (c) z oknem miasta — panel miasta nie został otwarty w tym pomiarze (brak publicznego haka do otwarcia panelu miasta w ?playtest=mapa; zmierzono modal zapisu jako okno nakładkowe). Zachowanie Escape przy panelu miasta wynika z kodu (patrz niżej), nie z pomiaru.

ŹRÓDŁO KODU:
- gra/src/main.ts:50309–50330: handler `keydown` na Escape: kolejno zamyka save/load (isSaveLoadDialogOpen), menu pauzy (isGamePauseMenuOpen → hideGamePauseMenu), tryb okolicy, zaznaczenie jednostki, na końcu hideCityPanelFull. Brak gałęzi, która OTWIERA menu pauzy.
- gra/src/ui/gamePauseMenu.ts:132 `showGamePauseMenu` i :200–205: menu wpięte w stos pushOverlay; Escape zamyka je jak „Wróć do gry” (komentarz R-ESC-PELNY-EKRAN-Q1).
- Jedyny punkt otwarcia menu: gra/src/main.ts:29708 (`onOpenMenu` → `toggleGamePauseMenu`), wywoływany przyciskiem HUD (gra/src/ui/hud.ts:1684, `data-act="menu"`).
- Dokumentacja: docs/decyzje/R-ESC-PELNY-EKRAN-Q1.md:53 — „menu pauzy bez zmian” (Escape nie otwiera menu, zamierzone). Nie znaleziono w docs/ ani w danych wiki zapisu, że Escape ma otwierać menu.

ROZSTRZYGNIĘCIE: SPÓJNE. Escape nigdzie nie otwiera menu pauzy (zwykła partia, po porażce i po powrocie), a zamyka je i modale wyłącznie gdy są otwarte. Menu otwiera się tylko przyciskiem „Menu” w HUD, także po porażce (kontrola d). Nie ma regresji ani niespójności między (a) a (d). Brak poprawki do zgłoszenia zarzutu 5 z R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1 w zakresie Escape — zarzut wynikał z braku założenia, że Escape ma otwierać menu; to zachowanie nie jest zamierzone w kodzie.

BLOKADY: brak. Jedyna luka: panel miasta jako okno przy Escape (c) — NIE_ZMIERZONO (patrz wyżej).

RUNDY: 1/5. Ostatni werdykt: — (Operator, pierwsza runda).
NASTĘPNY KROK: Evaluator (Sonnet) weryfikuje tabelę (a)–(d) względem live-raw.json i źródeł; opcjonalnie dopisać pomiar panelu miasta, jeśli Evaluator uzna lukę za istotną.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Skrypt gra/tools/escape-menu-baseline-live.cjs wymaga argumentów: katalog bundla, plik wyjściowy JSON, katalog na zrzuty. Bundle zbudowany poza repo do /tmp/escmenu-29561.
- W worktree wykonano `npm ci --ignore-scripts` w gra/ (node_modules ignorowane przez git); npm run build/dev nie uruchamiano.
- Zgłoszenie zarzutu 5 (DEFEATMAP) należy zamknąć jako „nie regresja” — Escape nie jest mechanizmem otwierania menu w żadnym stanie.
