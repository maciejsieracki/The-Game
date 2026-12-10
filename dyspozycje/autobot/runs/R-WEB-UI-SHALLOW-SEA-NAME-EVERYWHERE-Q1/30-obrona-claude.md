STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-SHALLOW-SEA-NAME-EVERYWHERE-Q1
GOAL: teren przy wybrzeżu nazywa się „Płytkie morze” w widocznych dla gracza etykietach (Q123=A); klucze wewnętrzne bez zmian.
BAZA: a761524e7 (origin/main). Kandydat Operatora (runda 1): 8a68aa86e. Raport Evaluatora: 36188af8e.

ODPOWIEDZI NA ZARZUTY:
1. PRZYJĘTE. gra/data/terrain-improvements.json: pole „teren” ulepszeń (renderowane jako wiersz „Teren” w improvementAdapter.ts:167) zmienione na „Płytkie morze lub morze” (łodzie rybackie) i „Płytkie morze, złoże soli (hex.zloze=sol)” (warzelnia soli). Uwaga: człon „(hex.zloze=sol)” to klucz deweloperski widoczny dla gracza; NIE usuwany w tym temacie (poza zakresem GOAL), zgłoszone w UWAGI-DLA-ORKIESTRATORA.
2. PRZYJĘTE. docs/PORADNIK-GRACZA/05-budowa-mapa.md: „Wybrzeże/morze” -> „Płytkie morze/morze”; wikiBundle.json przegenerowany narzędziem gra/tools/bundle-wiki-for-game.cjs (2 linie różnicy).
3. PRZYJĘTE. Dowód identyczności: gra/src/battle/battle-terrain.ts:315 `case 'plytkie_morze':` to preset pola bitwy dla tego terenu, a 10-walka.md opisuje ten sam preset jako „wybrzeże (pas wody wzdłuż krawędzi)”. Zmienione w 10-walka.md: l.280 (preset), l.298 (nagłówek 63.3), l.300 (opis).
4. PRZYJĘTE (zakres nazwy terenu). Zmienione: PORADNIK-GRACZA/02-mapa-swiata.md l.61 („Morze, płytkie morze”) i l.315; PORADNIK-GRACZA-SPIS-TRESCI.md l.427, l.428, l.785; encyklopedia/ulepszenia/lodzie_rybackie.md:25. Pozostawione generyczne „wybrzeże” jako rzeczownik/warunek lokalizacji (np. „wybrzeże morskie lub rzeka” w budynkach, „wybrzeża” w opisie rzek, „bez wybrzeża” przy soli) — to nie nazwa terenu. Skan po zmianach: w docs/PORADNIK-GRACZA, SPIS i encyklopedii brak wielkiej litery „Wybrzeże” (test to pilnuje). GALERIA-ULEPSZEN-TERENU.md, KANON, decyzje/ i analiza/ to dokumenty wewnętrzne — NIE zmieniane (poza zakresem gracza).
5. PRZYJĘTE. Strażnik terrain-names-display-guard-test.cjs rozszerzony o: (a) literał „Wybrzeże” w cudzysłowie podwójnym i backtickach w src/ui/** i main.ts; (b) pole „teren” w terrain-improvements.json bez „Wybrzeże”; (c) użycie etykiety terenu w tytule bitwy i podsumowaniu; (d) brak „Wybrzeże” (wielka litera) w docs/PORADNIK-GRACZA, docs/encyklopedia i SPIS. Mutacja M3 (`const __mut = "Wybrzeże";` w gra/src/ui/hud.ts:2309) teraz daje FAIL=1 (przed zmianą PASS). Plik przywrócony, po przywróceniu PASS=14 FAIL=0.
   Pola gra/data/terrain-combat.json „Teren” i gra/data/terrain-yields.json „Teren” NIE są renderowane: czytane jako klucze wyszukiwania (combat.ts:674, economy.ts:421, ai.ts:1466), grep nie znajduje ich w ścieżkach wyświetlania. Zostawione jako klucze lookup, nie „Wybrzeże” wyświetlane.
6. PRZYJĘTE jako NIE ZMIERZONO (bez fałszywego PASS). K3 (save-roundtrip) i K5 (render na żywo, maksymalne ustawienia) NIE zostały uruchomione w tej rundzie. Zmiana jest czysto etykietowa i nie dotyka kluczy zapisu (potwierdzone grep-em: zapisy niosą klucz terenu, nie etykietę) — to rozumowanie, nie pomiar. K5 wymaga headless Chromium na żywo; nie wykonano.
7. PRZYJĘTE i NAPRAWIONE (błąd wyświetlania, gorszy niż zakładał Evaluator). Źródło tytułu: battleScene.ts:2927 `'Bitwa Automatyczna -- ' + opts.teren`, gdzie opts.teren to surowy klucz TerenBazowy z main.ts:39198 (`dHex4.terenBazowy`, dla terenu nadbrzeżnego „plytkie_morze”). Równolegle postBattleSummary.ts:412 `'Teren: ' + data.teren` dostaje ten sam surowy klucz przez battle-summary.ts:234 i battleScene.ts:11066 (`teren: this.terrain`). Czyli gracz widziałby „plytkie_morze” / „rownina” zamiast nazwy. Naprawa: nowa funkcja terenLabelDoWyswietlenia(raw) w gra/src/map/terrain-names.ts (mapa TEREN_LABEL_PL; nieznany klucz zwraca się bez zmian), użyta w battleScene.ts:2927 i postBattleSummary.ts:412. Uwaga: titleBar w battleScene.ts jest tworzony z display:none i w tym pliku nie znaleziono miejsca, które go odkrywa — zmiana jest poprawna, ale jej widoczność w grze NIE ZMIERZONO.

ZMIANY/COMMIT:
- docs/PORADNIK-GRACZA-SPIS-TRESCI.md, docs/PORADNIK-GRACZA/02-mapa-swiata.md, docs/PORADNIK-GRACZA/05-budowa-mapa.md, docs/PORADNIK-GRACZA/10-walka.md, docs/encyklopedia/ulepszenia/lodzie_rybackie.md: nazwa terenu „Wybrzeże” -> „Płytkie morze”.
- gra/data/terrain-improvements.json: pola „teren” (2 wiersze).
- gra/src/map/terrain-names.ts: funkcja terenLabelDoWyswietlenia.
- gra/src/battle/battleScene.ts: tytuł bitwy przez etykietę (+ import).
- gra/src/ui/postBattleSummary.ts: „Teren:” przez etykietę (+ import).
- gra/src/data/wikiBundle.json: przegenerowany narzędziem.
- gra/tools/terrain-names-display-guard-test.cjs: rozszerzony strażnik (4 nowe asercje).
Nie zmieniono: klucze danych (Wybrzeze/Wybrzeże w terrain-movement/yields/combat), terrain-names.ts dataLabel/movementAliases, logika terenu, koszty, generator.

TESTY (surowe wyniki):
- node gra/tools/terrain-names-display-guard-test.cjs -> PASS=14 FAIL=0 (przed rozszerzeniem: PASS=9).
- Mutacja M3 (literał "Wybrzeże" w gra/src/ui/hud.ts) -> FAIL=1 (wykryta), plik przywrócony.
- node gra/tools/terrain-names-equivalence-test.cjs -> PASS=23 FAIL=0.
- node gra/tools/wiki-rules-text-guard-test.cjs -> GREEN: 18 fraz PASS, 3 zakazane nieobecne PASS, 0 FAIL.
- gra: npm ci --ignore-scripts (dozwolone), npx tsc --noEmit (node_modules/.bin/tsc) -> 1 błąd: src/ui/eventViewport.ts(38,24) TS2488 (znany, przedistniejący). Brak nowych błędów typów.
- NIE URUCHOMIONE: K3 save-roundtrip; K5 render na żywo (headless Chromium, maksymalne ustawienia); logic-test, combat i pozostałe battle-* w tej rundzie. Powód: zmiana wyłącznie prezentacyjna; brak pomiaru = NIE ZMIERZONO.

BLOKADY: brak technicznych. NIE ZMIERZONO: K5 render (tytuł bitwy jest ukryty — widoczność nieustalona), K3 save-roundtrip.

RUNDY: 2/5 (runda obrony 1, Operator Haiku)
NASTĘPNY KROK: Evaluator (Sonnet) — weryfikacja zarzutów 1–7 wg powyższego i decyzja o K5 (wykonać na żywo przed deployem lub zapisać jako NIE ZMIERZONO w raporcie integracji).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- „(hex.zloze=sol)” w polu teren warzelni soli (gra/data/terrain-improvements.json) jest kluczem deweloperskim widocznym graczowi — osobny drobny temat (poza GOAL).
- Tytuł bitwy (battleScene.ts) ma display:none bez widocznego miejsca odkrycia — do potwierdzenia na żywo, czy gracz go w ogóle widzi.
- Dokumenty wewnętrzne (docs/obieg/GALERIA-ULEPSZEN-TERENU.md:100 „Wybrzeże”, docs/decyzje/*) nie zmienione — nie są widoczne dla gracza.
