STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-CLAUDE-TILE-YIELD-B-20261222
GOAL: panel kafla we froncie frontend-v2 jak web (hexContextTooltip, pin 07d2fbd72) zasilany GetTileYield; wartości z mostu, nie ze stałych RIVER_BONUS/FOREST_BONUS.

ZMIANY/COMMIT: oceniany abed3baf51926fb75b54589211a9c628217252cf (rodzic = baza e84ec2d56), 12 plików +869/-20. Przeczytany cały diff. Allowlista: src-tauri/frontend-v2/src/**, locales pl/en, plus tools/dom-harness/run-tile-yield.mjs (poza src/**; uznaję za "testy frontu / harness Chromium" z dispatchu). Bez Rust, gra/, package.json. merge-tree z czubkiem rust-port-wip/civ3-claude-20261220 (= baza) rc=0. Evaluator nie commitował.

TESTY (własny świeży worktree na abed3baf5):
- git diff --check rc=0; npm run typecheck rc=0; test:i18n 6/6; node --test src/**/*.test.mjs 137/137; npm run check rc=0 (niezgodnych=0); harness:mapa-duza rc=0; vite build OK; run-tile-yield.mjs rc=0 (13 ikon 16px, 0 błędów), --mutate rc=1.
- Drut: własny tymczasowy test Rust (CivEngineAdapter, seed 11, 60 heksów; usunięty, .target 390 MB usunięty): dekoder przyjął 60/60 (w tej próbce tylko rodzaj terrain), heks spoza mapy -> stan error z komunikatem silnika.
- Własne porównanie z ORYGINALNYM buildHexContextTooltipHtml z pinu (bundle vite, atrapy ikon i three; DTO liczone funkcjami weba, las wg stałej weba): 2304 przypadki (tereny x las x 24 zestawy ulepszeń x epoki 1/3/5 x obrabiany), 2016 identycznych tekstowo (bez białych znaków); 3 grupy różnic (bydlo/owce/lama) pokazane to wyłącznie etykiety odblokowań weba (odstępstwo 3, udokumentowane). To domyka brak automatycznego porównania bloku ulepszeń u Operatora.
- Mutacje: nieaktualny wybór (plony, Moc pola), mgła, surowce bez miasta, filtr >0, kontrola heksa, surowy wiersz ulepszenia: każda wywraca testy. DWIE PRZEŻYWAJĄ: patrz uwagi 1-2.
- Nazwy PL ulepszeń = gra/data/terrain-improvements.json z pinu (22/22).

UWAGI (żadna nie blokuje):
1. Luka testów: src/ui/hexInfoPanel.ts `improvementKeys: improvementLayers(dyn)` -> `[]` nie wywraca żadnego testu (137/137). To jedyne źródło ulepszeń bez plonu i produkcji (droga/fort/posterunek); regresja dałaby "brak — goły teren". Kod dziś poprawny. Ewentualny test: hexState.ulepszenia=['fort'], parts tylko terrain, production [] -> wiersz "Fort (postawione) → plony miasta: —", brak hex-no-improvement.
2. Usunięcie 'get_tile_yield' z COMMANDS_WITHOUT_STATE_EVENT (sessionEvents.ts:38) nie wywraca testów (efekt tylko w mapie żądań).
3. Legacy klucz 'pastwisko' (jest w enum Ulepszenie DTO): ramka niesie surowy klucz, parts znormalizowany 'bydlo' -> byłyby dwa wpisy (z lektury kodu; web normalizuje). Sesja portu dziś nie stawia ulepszeń; skraj.
4. Kolejność w panelu: sekcja plonów po mieście/jednostkach (web: miasto na końcu) — niewymienione w odstępstwach, kosmetyka.
5. Testy .mjs tematu i run-tile-yield.mjs nie są w CI (frontend-v2.yml uruchamia tylko test:i18n, typecheck, harness:mapa-duza) — stan zastany. Komunikaty błędów harnessu po polsku (reguła "nowy kod po angielsku").
6. get_field_power nie jest w COMMANDS_WITHOUT_STATE_EVENT — stan zastany, poza tematem.
7. Aplikacji natywnej Tauri nie uruchamiano: NIE_ZMIERZONO.

BLOKADY: brak.
RUNDY: 1/5
NASTĘPNY KROK: Final Control (Obrona niewymagana).
DEPLOY/PUSH: NIE WYKONANO
