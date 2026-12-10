STATUS: PASS-WITH-NOTES (Evaluator r3; bez werdyktu koncowego)
DOMAIN: GAME (teksty/UI)
TEMAT: R-WEB-BATTLE-TEXTS-UI-B6-Q1
GOAL: niezalezna ocena kandydata 290d36d54 (baza 0f5bf1b96): K5 zrzuty z zywego Chromium, zelazo-super, porownanie ids-leak/entity-card
ZMIANY-COMMIT: tylko ten raport. Kandydat 290d36d54 vs 0f5bf1b96: 7 plikow, WYLACZNIE pod runs/R-WEB-BATTLE-TEXTS-UI-B6-Q1/ (10-operator-claude.md, K5/k5-panel.cjs, K5/k5-tooltip.cjs, 3x panel PNG, tooltip PNG). Zero zmian w gra/, docs/ i testach -> allowlista OK, zero oslabionych testow, zero zmian logiki.
TESTY (wlasny przebieg na detach 290d36d54; node_modules dowiazane z innego worktree, tylko odczyt):
- tsc --noEmit: 1 blad, znany eventViewport.ts:38 (TS2488) - zgodnie z dispatchem.
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; units-battle-rules-data 76/0; unit-descriptions-hybrid 86/0; wiki-rules-text-guard 28 fraz PASS, 6 zakazanych nieobecnych, 0 FAIL.
- zelazo-super-rzym-grecja-real-render (HOTSEAT_CHROME_PATH=/usr/bin/google-chrome, pelny): 92 pass, 0 fail (zgodne z raportem operatora).
- ids-leak-audit: 1731 ok, 1 FAIL (zgodne z raportem: przedistniejacy, poradnik 14-ai-zagrozenia snake_case). entity-card-contract: bledy ".webp loader" (wada bundlowania testu, zgodne z raportem; nie porownywalem z baza ebfb05805 osobno - kandydat nie zmienia kodu, wiec wynik jest wlasciwoscia bazy).
- PNG panel-Hastati.png obejrzany: rubryki "Zasieg wrecz 1 hex" i "Rzut (sila) 6", opis z "Zasieg wrecz: 1; rzut: sila 6, 2 pociski; po wyczerpaniu pociskow walczy wrecz" - zgodne z raportem.
- Wlasna mutacja: (M1) w gra/data/units.json Hastati "rzut: siła 6"->"siła 5" => unit-descriptions-hybrid nadal 86/0 (PRZEZYLA - zarzut 2); (M2) etykieta "Rzut (siła)"->"Rzut" w unitInfoCard.ts => 85/1 (wykryta). Mutacje cofniete (git checkout), drzewo czyste.
BLOKADY: brak.
ZARZUTY:
1. gra/data/units.json:939 (Top3 Hastati, pole "tekst"): "Może razić przeciwnika 2 oszczepami na zasięgu 2 przed przejściem do walki wręcz" - sprzeczne z USTALENIAMI/D2 i z rubryka zasieg wrecz 1; widoczne w panelu Hastati na PNG K5 (sekcja Top 3, obok poprawnych rubryk). Operator sam to znalazl (uwaga 1) i nie poprawil. Do sprawdzenia: units.json:208 (Top3 "Atak dystansowy 4 na zasięgu 2", Medzaj - zostaje wg decyzji orkiestratora) i :3862 ("zasięgu 2 heksów", jednostka do ustalenia - NIE ZMIERZONO czy hybryda); Top3 pozostalych 5 hybryd nie audytowane. Brak strażnika na fraze "na zasięgu 2" w tekstach hybryd.
2. gra/tools/unit-descriptions-hybrid-test.cjs: test sprawdza tylko obecnosc frazy "Zasięg wręcz: 1; rzut: siła ", nie zgodnosc liczb (sila, pociski) z danymi - mutacja M1 przezywa. Rubryki w encyklopedii/katalogu pilnowane literalnie (l.173-177), ale opis w units.json nie jest kontrolowany wzgledem missileAttack/pociskow. Zarzut slaby (dlug testowy, nie regresja kandydata).
3. NIE ZMIERZONO: podpowiedz zasiegu na hexie w zywej bitwie (potwierdza operator); K5 uzyl esbuild-bundla prawdziwych modulow UI ze stubami, nie pelnej gry - zrzut jest dowodem rubryk, nie scenariusza bitwy. Zastrzezenie, nie zarzut.
4. Karta jednostki (entity card) nie ma wiersza "Rzut: pociski" (uwaga operatora 2) - liczba pociskow tylko w Opisie; do decyzji orkiestratora.
UWAGI-DLA-ORKIESTRATORA: zarzut 1 jest jedynym merytorycznym niespelnieniem celu tematu (sprzeczny tekst widoczny graczowi); wymaga krotkiej r4 (tylko pole tekstowe w gra/data/units.json, ewentualnie bundle przez generator). Medzaj bez zmian - kandydat pytania do wlasciciela.
RUNDY: ocena r3 (limit 5)
NASTEPNY KROK: Obrona -> Final Control
DEPLOY-PUSH: NIE WYKONANO
