STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-ELIMINATION-SPECTACLE-VIEWPORT-SCROLL-Q1
GOAL: Potwierdzić w pełnej grze, że modal eliminacji (wariant widowiskowy i bez spectacle) mieści się w widoku i przewija do końca na 4 rozmiarach okna; poprawić układ, jeśli nie.
ZMIANY/COMMIT: baza 7dc590e0d (origin/main d6752ee5c). Allowlista: gra/src/ui/civElimNotice.ts (CSS karty .cen-card: max-height calc(100dvh-40px), overflow-y:auto) oraz gra/tools/elimination-window-scroll-test.cjs (rozszerzony harness). Raport: dyspozycje/autobot/runs/R-WEB-ELIMINATION-SPECTACLE-VIEWPORT-SCROLL-Q1/30-obrona-claude.md.

ODPOWIEDZI NA ZARZUTY:
- Zarzut 1 (brak pomiaru w pełnej aplikacji): PRZYJMUJĘ. NIE ZROBIONE w tej rundzie. Harness nadal renderuje modale bezpośrednio przez bundle. W gra/src/main.ts ani w gra/src/game/civ-test-hooks.ts nie znalazłem haka, który wywoła zdobycie ostatniego miasta miasta-państwa (showCityCaptureNotice to domknięcie w main.ts). Odtworzenie wymaga scenariusza wojny i podboju w żywej grze. Zgłoszenie właściciela (Milet, tura 32) pozostaje NIE_ODTWORZONE.
- Zarzut 2 (brak zmiany rozmiaru okna przy otwartym modalu i ponownego otwarcia): PRZYJMUJĘ i ZROBIONE w harnessie. Sekcja [4] runResizeCase: 1280x720 -> 1000x560 (otwarty), 1920x1080 -> 1366x768 (otwarty), zamknięcie „Wróć na mapę” i ponowne otwarcie w nowym rozmiarze. Wszystkie asercje PASS.
- Zarzut 3 (poziom MAKSYMALNY ustawień gry nie ustawiony): PRZYJMUJĘ. NIE ZROBIONE. Harness nie uruchamia gry, więc suwaki (Trudny, koszty x4, kultura/dyplomacja/barbarzyńcy, rivers=9, civTypesCount=14) nie są w nim ustawiane. Maksimum przyjęte dla treści modala w harnessie: wszystkie 15 surowców z gra/data/resources.json w sekcji „Pokaż wszystkie surowce” jako łup (15 rozwijanych) plus 15 jako „Zapas miasta” (wersja długa = 30 rozwijanych), oraz pozycja strat.
- Zarzut 4 (dane syntetyczne): PRZYJMUJĘ i ZROBIONE. Etykiety surowców są z gra/data/resources.json (Żywność, Drewno, Kamień, Glina, Ruda, ...) zamiast „Surowiec N”. Dodano „Przejęte miasta zależne”, „Złoto (skarbiec)”, „Praca (pula)”, „Punkty nauki”, „Cuda świata”, „Zniszczone budynki” (strata). Nadal nie jest to bilans z prawdziwej rozgrywki (to wymaga pkt 1).
- Zarzut 5 (civElimNotice.ts nie objęty pomiarem): PRZYJMUJĘ i ZROBIONE. Harness mierzy .cen-card (sekcja [5]: 4 rozmiary x długie i krótkie szczegóły). Na bazie (przed poprawką CSS) długa karta dała 16 FAIL na 1280x720, 1366x768 i 1000x560: dolna krawędź poza widokiem, overflow:hidden ucina przycisk OK. Po poprawce: PASS. Pomiar 1000x560 po poprawce: karta top=18, bottom=542 (innerHeight 560), scrollH 830 > clientH 520, overflow-y auto, przycisk OK w widoku po przewinięciu.
- Zarzut 6 (zrzuty nieobejrzane): PRZYJMUJĘ i ZROBIONE dla zrzutów obejrzanych przez Operatora (Read na PNG): after-spectacle-long-1280x720.png (modal 15..705, nagłówek ELIMINACJA! widoczny), after-report-spectacle-long-1000x560.png (modal w widoku, przewijanie), after-report-spectacle-long-1280x720.png (bilans: Elefantyna, Ur/Byblos/Sydon, Złoto +3 300 widoczne, dolna część przewijana), after-civelim-long-1000x560.png (karta ELIMINACJA! z przewijanym tekstem). Obejrzane 4 z 16; pełnego przeglądu nie zrobiłem.

TESTY:
- Harness gra/tools/elimination-window-scroll-test.cjs na bazie CSS (7dc590e0d) z nowymi asercjami: 116 PASS / 16 FAIL. Wszystkie 16 FAIL to civelim-long 1280x720, 1366x768, 1000x560 (czerwony przed poprawką; to jest też mutacja: bez max-height karta wychodzi poza ekran).
- Po poprawce CSS civElim i korekcie asercji (w 1920x1080 długa treść mieści się bez przewijania; asercja: mieści się LUB przewija): 136 PASS / 0 FAIL, exit 0. Surowy wynik: /tmp/claude-0/elim-q1-out/run-after.txt.
- git diff --check: OK. Bez npm run build/dev (tylko npm ci w gra/ dla node_modules).

BLOKADY:
- Kryterium binarne (pełna aplikacja, 4 rozmiary, oba warianty, ustawienia maksymalne) NIE jest spełnione. Brak haka w civ-test-hooks.ts na zdobycie ostatniego miasta miasta-państwa. Decyzja orkiestratora: (a) osobny temat z hakiem zdobycia i scenariuszem podboju (allowlista civ-test-hooks.ts i main.ts, tylko ?civTest=1), albo (b) przyjęcie pomiaru harnessowego jako wystarczającego, co wymaga decyzji właściciela. Nie rozstrzygam tego sam.
- Wariant bez spectacle i wariant spectacle w pełnej grze nie zostały zmierzone.

RUNDY: 1/5 (obrona)
NASTĘPNY KROK: Orkiestrator decyduje o pkt 1 i 3 (osobny temat z hakiem albo decyzja właściciela). Po decyzji: pełny pomiar w żywej grze na 4 rozmiarach.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- gra/node_modules zainstalowany przez npm ci w worktree (do usunięcia przy sprzątaniu).
- Harness tworzy katalogi /tmp/elim-window-scroll-* (os.tmpdir). Jest ich 9 w /tmp; nie kasowałem cudzych.
- Brak procesów Chromium po teście.
