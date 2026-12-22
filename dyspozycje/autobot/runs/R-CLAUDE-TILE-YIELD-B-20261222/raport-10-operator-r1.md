STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TILE-YIELD-B-20261222
GOAL: panel kafla we froncie frontend-v2 jak web (hexContextTooltip w pinie 07d2fbd72) zasilany GetTileYield (A2 bad446095); wartości z mostu, nie ze stałych web RIVER_BONUS/FOREST_BONUS.

ZMIANY/COMMIT: abed3baf51926fb75b54589211a9c628217252cf (gałąź claude-wip/tile-yield-b, rodzic e84ec2d56), 12 plików, +869/-20. Bez Rust, bez gra/, bez package.json.
- controller/hexTileYield.ts: get_tile_yield + ścisły dekoder odpowiedzi (dokładne klucze, liczby skończone, zgodny heks); błąd mostu = stan error, nie zera.
- ui/hexTileYieldSection.ts: układ i teksty jak web: "Ulepszenia postawione:" (produkcja "+N X/t", "→ plony miasta"), "Ulepszenie: brak — goły teren", "Surowce z terenu (przy 👤)", "Plony miasta — rozbicie (przy 👤)", "Razem (miasto)", stopka. ui/hexTileYieldIcons.ts: te same ikony brandowe co web.
- controller/hexInfoPresenter.ts: panel od razu, potem plony i Moc pola; odpowiedź dla nieaktualnego zaznaczenia odrzucana; heks nieodkryty / poza mapą = zero zapytań.
- ui/hexInfoPanel.ts, main.ts: wpięcie; surowy wiersz "Ulepszenie: <klucz>" zastępowany blokiem webowym, gdy plony są.
- controller/sessionEvents.ts: get_tile_yield dodane do COMMANDS_WITHOUT_STATE_EVENT (komenda nie emituje zdarzeń; bez tego wpis żądania zostawałby w mapie).
- locales/{pl,en}/common.ftl: klucze tile-* (PL dosłownie z pinu, w tym nazwy ulepszeń z gra/data/terrain-improvements.json; EN szkic). Do common.ftl, bo rust-port/i18n wbudowuje tylko common.ftl i menu.ftl.
- testy: ui/hexTileYield.test.mjs (nowe), ui/hexInfoPanel.test.mjs (2 asercje regex na main.ts zaktualizowane do nowego wpięcia); tools/dom-harness/run-tile-yield.mjs (nowy, bez wpisu w package.json i CI).

TESTY:
PRZED (e84ec2d56, czyste drzewo): typecheck rc=0; test:i18n 6/6; node --test src/**/*.test.mjs 127/127; npm run check: niezgodnych=0.
PO: typecheck rc=0; test:i18n 6/6; node --test 137/137; npm run check rc=0; vite build OK (--outDir w scratchpadzie); harness:mapa-duza rc=0; git diff --check rc=0.
- node tools/dom-harness/run-tile-yield.mjs: rc=0 (6 ról, 13 ikon x 16px, błędów strony 0); --mutate: rc=1 (oczekiwane).
- Mutacje w kodzie (każda wywraca testy, po cofnięciu zielono): brak strażnika nieaktualnego wyboru; brak strażnika mgły; suma liczona z linii zamiast total; surowce z terenu bez miasta; brak kontroli heksa w dekoderze; zostawiony surowy wiersz ulepszenia; stała web FOREST_BONUS.handel=-1.
- Prawdziwy drut: tymczasowy test Rust (usunięty, poza commitem; cargo test --locked --test ... 7/7) zrzucił odpowiedzi mostu dla 40 heksów mapy fixture; dekoder przyjął 40/40 (rodzaje terrain, forest; rzeki i ulepszeń na tej mapie brak). .target (390 MB) usunięty.
- Parytet tekstowy: oryginalny buildHexContextTooltipHtml z pinu (git archive do scratchpadu, three i ikony zastąpione atrapami) vs renderTileYieldSection przy wartościach liczonych przez web: 6/6 przypadków identycznych (wiersze rozbicia, suma, surowce z terenu, stopka). Blok ulepszeń porównany tylko przeglądem kodu, nie automatycznie.

ODSTĘPSTWA OD WEBU (udokumentowane):
1. Las/rzeka w rozbiciu z silnika (terrain-yields.json: las Żywność -1, Praca +3, Podatek +2), nie ze stałych web (Podatek -1). Zgodnie z dispatchem (R-WEB #133).
2. "Surowce z terenu (przy 👤)" tylko dla centrum miasta: stan portu nie ma obrabianych pól (web: także heksy z 👤). Brak po stronie silnika.
3. Brak etykiet odblokowań przy ulepszeniach ("· ..."), wierszy "Surowce / zasoby", "Hodowla / złoże aktywne" i "Możliwe ulepszenia (teren)": HexYieldDto ich nie niesie.
4. Nieodkryty heks: bez zapytania i bez plonów (istniejąca polityka panelu portu; web po dwukliku nie sprawdza mgły).
5. Panel jest asynchroniczny (web synchroniczny); błąd mostu pokazany jako "Nie udało się pobrać plonów: ...".

UWAGI:
- Nowe teksty idą przez t() (język systemu, fallback EN), a starsze etykiety panelu są na sztywno po polsku: przy systemie nie-polskim panel jest dwujęzyczny (do tematu I18N-TEKSTY-UI).
- Portowany ui/hexContextTooltip.ts (HexTooltipViewDto, którego silnik nie produkuje) nietknięty; żywy panel to ui/hexInfoPanel.ts.
- Harness run-tile-yield.mjs nie jest w CI; test wpięcia w main.ts to asercja na źródle (natywnej aplikacji Tauri nie uruchamiano: NIE_ZMIERZONO).

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Evaluator, potem Final Control.
DEPLOY/PUSH: NIE WYKONANO
