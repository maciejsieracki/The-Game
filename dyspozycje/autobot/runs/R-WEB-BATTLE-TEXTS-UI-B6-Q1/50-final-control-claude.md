STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-TEXTS-UI-B6-Q1
GOAL: teksty i UI bitwy po integracji B7: rubryki WRECZ/RZUT hybryd, podpowiedzi zasiegu, zasada zwarcia, K1 audyt, K5 dowod wizualny
ZMIERZONE-NA: kandydat 0f5bf1b96 (merge-base --is-ancestor 9a82fa4af 0f5bf1b96 = TAK; 18 plikow, +227/-91; git diff --check czysty)

ZMIANY/COMMIT:
- Allowlista: wszystko w gra/src/ui/**, gra/data/units.json (tylko pole Opis), docs/encyklopedia, docs/PORADNIK-GRACZA, gra/tools/*-test.cjs, runs/<ID>. WYJATEK POZA ALLOWLISTA: gra/src/main.ts (+6 linii: import i wypelnienie pola rzut w danych tooltipa bitwy). To wiring danych, nie logika bitwy, ale plik nie jest na allowliscie dispatchu (UWAGA).
- wikiBundle.json: ponowne uruchomienie node gra/tools/bundle-wiki-for-game.cjs nie zmienia drzewa = bundle zgodny z generatorem.
- Logika bitwy, battleScene.ts i liczby danych: bez zmian (units.json: tylko pole Opis).

TESTY (wlasne uruchomienie, surowe wyniki):
- tsc --noEmit: 1 blad znany, eventViewport.ts(38,24) TS2488
- unit-descriptions-hybrid 86/0; unit-context-card 29/0; wiki-rules-text-guard GREEN 28 fraz / 6 zakazanych / 0 FAIL; units-battle-rules-data 76/0
- logic 213/213; combat 6/6; tech-tree 20/0; research 33/0; unit-power 6/0; unit-power-sort 13/0; unit-card-stats-engine-canon PASS; unit-card-ranged-mult OK; unit-replace-archer-slinger 51/0; ai-unit-replace-same-rules 45/0
- zelazo-super-rzym-grecja-real-render-test.cjs: NIE URUCHOMIONO (wymaga build vite + Chromium)
- K5 PNG panelu hybrydy: NIE ZMIERZONO

OCENA ZARZUTOW EVALUATORA:
1. Rubryki WRECZ/RZUT w encyklopedii i poradniku: ODDALONY (naprawione w 0f5bf1b96: hastati.md, gaesatae.md, wojownik-germanski.md, 57-katalog-jednostek.md; asercje w tescie). Evocati/Thorakites/Druzynnik bez osobnej prozy, rubryka w Opis units.json i bundlu.
2. Podpowiedz zasiegu w bitwie: ODDALONY (hexContextTooltip + main.ts, asercje zrodlowe).
3. K5 brak PNG mimo zmiany UI: NAPRAWA (FAIL). Dispatch K5 wymaga 1-2 PNG z Chromium gdy UI zmieniony; R-PROC-AUTOBOT sekcja 9 pkt 6: temat wizualny/UX bez weryfikacji w zywej przegladarce = FAIL. Obrona sama zapisuje NIE ZMIERZONO. Etykiety zmienione w 4 widokach (unitInfoCard, cityPanel, unitAdapter, hexContextTooltip) bez renderu.
4. K1 niekompletny: CZESCIOWO ODDALONY (trzy wskazane miejsca poprawione); pelny ponowny skan gra/src/ui/** nie powtorzony. UWAGA, nie samodzielna podstawa FAIL.
5. Brak testu etykiet UI: ODDALONY (asercje zrodlowe 86/0). Slabosc: sprawdzaja zrodlo, nie render (stad K5).
6. Odmiana "2 pociski": ODDALONY (units.json poprawiony, asercja przeciw "N pocisków" po 2-4, formatPociski w UI; bundle zgodny).
7. Zasada zwarcia wg D2 (dystans zaatakowany wrecz nie strzela): POTWIERDZAM zgodnosc z USTALENIA D2 (straznik 28/6 zielony). Do zatwierdzenia przez orkiestratora, ze USTALENIA nadpisuja sformulowanie dispatchu. Medzaj (Dystans, zasieg 2): bez zmian, kandydat pytania do wlasciciela.

BLOKADY: K5 (PNG panelu hybrydy z zywego Chromium) niewykonany = powod FAIL; test zelazo-super NIE URUCHOMIONO.
RUNDY: FC po rundzie 3/5; ostatni werdykt FAIL; zostaja rundy 4-5.
NASTEPNY KROK: runda 4 do tego samego ID, wylacznie K5: build vite poza repo, HOTSEAT_CHROME_PATH=/usr/bin/google-chrome, 1-2 PNG panelu jednostki hybrydy (np. Hastati, Gaesatae; rubryki "Zasieg wreczy"/"Rzut (siła)"; poziom maksymalny), uruchomienie zelazo-super-rzym-grecja-real-render-test.cjs, dowod nietautologicznosci (mutacja etykiety -> test czerwony). Kod i teksty bez zmian; po K5 kandydat 0f5bf1b96 (lub potomek) jest gotowy do integracji.

UWAGI-DLA-ORKIESTRATORA:
- main.ts poza allowlista (+6 linii wiringu): zatwierdzic jawnie albo przeniesc.
- Zatwierdzic nadrzednosc USTALENIA D2 nad dispatchem ("dystans strzela do atakujacego wrecz").
- Medzaj: pytanie do wlasciciela (rola Dystans, zasieg 2).
- Pelny skan K1 gra/src/ui/** nie powtorzony (NIE ZMIERZONO w calosci).
DEPLOY/PUSH: NIE WYKONANO
