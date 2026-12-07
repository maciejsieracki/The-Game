# Obrona Operatora (runda po FC e5b756d7) — R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DETAIL-SETTING-AND-COAST-WIDTH-Q1
GOAL: ustawienie „Szczegółowość świata” (niska / średnia / wysoka) steruje szerokością płytkiej wody przy lądzie; średnia = świat jak dotąd (bit-w-bit).
KANDYDAT (wejście obrony): 275d1f4d2539124ac0bf0cbed18f22a67ce4aae3; raport Evaluatora e5b756d7255d49f780a966d5bc9bc33c9922a5a7.

## Odpowiedź na zarzuty

1. ZARZUT: szerokość pasa nie wynika z ustawienia (applyDoubleCoastRing po thicken) — PRZYJĘTE, naprawione.
   - Przyczyna: `applyDoubleCoastRing` (wołany w `finalizeCoastAndInlandWater`) dokładał pierścień po każdym `thickenCoastAndSmoothInlets`, więc pas był sumą pierścieni, a nie funkcją ustawienia.
   - Zmiana: `thickenCoastAndSmoothInlets` wołany z domyślnym `coastWidth = 2` (identycznie jak świat dotąd, także dla średniej i dla braku pola). Szerokość działa przez NOWĄ funkcję `shiftCoastBandRings(hexes, w − 2)` (gra/src/map/gen-helpers.ts) wołaną RAZ na końcu kształtowania wybrzeża, przed „Przebiegiem 4-fairplay-final” (gra/src/map/generator.ts). Niska: erozja warstwy zewnętrznej (Płytkie Morze stykające się z Morzem, nie z lądem, bez rzeki → Morze). Wysoka: jeden pierścień Morza przy Płytkim Morzu → Płytkie Morze. Średnia: brak zmian (delta 0).
   - Pomiar (Mały kontynenty s42, suwaki Normalnie, liczba heksów Płytkiego Morza wg odległości od lądu 1/2/3/4/5, dla wszystkich poziomów z tym samym ziarnem):
     - kandydat 275d1f4 (przed): low 682/649/502/106/85 · medium 682/649/502/422/108 · high 682/649/502/422/371
     - ta runda (po): low 682/649/440/128/81 · medium 682/649/502/422/108 · high 682/649/502/487/408
   - Wniosek (uczciwie): niska nie ma już pełnych pierścieni 1–3 jako stałych (pierścień 3 zjedzony częściowo, pierścień 4 prawie zniknął), ale efektywnie pas niskiej to ok. 3 pierścienie, a średniej 4, wysokiej 5. Dosłowne „1/2/3” NIE jest osiągalne bez zmiany mapy średniej — patrz DECISION_REQUIRED.

2. ZARZUT: pangea — niska = średnia, wysoka bez 3. pasa — PRZYJĘTE, naprawione.
   - Pomiar (Pangea Mały s42, Normalnie): płytka woda, liczba heksów: przed low 378 = medium 378 (low 186+192), high 384.
   - Po zmianie: low 201 (186 + 15 heksów rzek na 2. pierścieniu, których nie zdejmujemy) < medium 378 < high 576 (186/192/198 — 3 pierścienie).
   - Przyczyna: blok pangea między finalize (473) a „pre-rivers” wycinał pierścienie do 1 (zmierzone tymczasowym logiem, usuniętym). Przesunięcie działa po tym bloku, więc nie jest zjadane.

3. ZARZUT: brak testu kreatora/zapisu (genOpts, ADV_ORDER, round-trip) — PRZYJMUJĘ, NIE ZROBIONE w tej rundzie (brak dowodu = przyjęte). Otwarte.

4. ZARZUT: brak testu „grafika nie zmienia mapy” (mapQuality) — PRZYJMUJĘ, NIE ZROBIONE. Otwarte.

5. ZARZUT: brak metodycznego pomiaru czasu (≥6 ziaren, mediana, naprzemiennie baza/kandydat) — PRZYJMUJĘ, NIE ZMIERZONO metodycznie. Jednorazowe odczyty (Mały kontynenty s42, maszyna obciążona, n=1): low 15,2 s / 16,0 s; medium 12,8 s / 13,3 s; high 10,7 s / 12,6 s — NIE nadają się do wniosku.

6. ZARZUT: testy wybrzeża/rzek dla 1 i 3 pasów nie uruchomione — CZĘŚCIOWO: sprawdzony invariant „ląd nie styka się z Morzem” (kontynenty Mały s42: low/medium/high = 0/0/0; pangea: test world-detail-test). Pełne map-coast-*, river-coast-*, river-mouth-*, river-sea-buffer-*, world-density-test, map-gen-regression NIE uruchomiono (NIE ZMIERZONO).

7. ZARZUT: wiki/poradnik bez opisu ustawienia — PRZYJMUJĘ, NIE ZROBIONE. Plik istnieje pod `gra/src/data/wikiBundle.json` (nie pod ścieżką z zarzutu); nie edytowano w tej rundzie.

8. ZARZUT: Q69 w przeglądarce (prefs v4, oznaczenie odchylenia, „Przywróć domyślne”) — PRZYJMUJĘ, NIE ZMIERZONO (bez uruchomienia przeglądarki). Otwarte.

9. ZARZUT: deserializeGame zamienia nieznane wartości na „medium”, brak testu round-trip — PRZYJMUJĘ, NIE ZROBIONE. Otwarte.

## Zmiany w tym commicie

- gra/src/map/gen-helpers.ts: nowa `shiftCoastBandRings(hexes, delta)` (erozja / ekspansja pasa płytkiej wody, bez rand, rzeki zachowane); doc `thickenCoastAndSmoothInlets` zaktualizowany (koniec sztywnego „min. 2 pasy”).
- gra/src/map/generator.ts: `thickenCoastAndSmoothInlets(hexes, width, height)` (domyślne 2) + `shiftCoastBandRings(hexes, coastWidthFromWorldDetail(genOpts?.worldDetail) - 2)` przed Przebiegiem 4-fairplay-final.
- gra/tools/world-detail-test.cjs: dodany pangea low<medium<high, invariant „ląd nie styka się z Morzem” (low/medium/high), opis nagłówka.
- gra/tools/map-gen-hash-identity-test.cjs: 4 skróty `wdLow/wdHigh` przeliczone dla NOWEGO podejścia (poprzednie z r2 były dla stałej szerokości w thicken; wycofane). Skróty 16 istniejących (średnia, świat jak dotąd) NIETKNIĘTE.

## DECISION_REQUIRED (do właściciela przez orkiestratora; nie rozstrzygam sam)

Pytanie: jak ma działać „Szczegółowość świata”?
- Wariant A (obecny, zaimplementowany): średnia = dzisiejszy świat (kontynenty ok. 4 pierścienie płytkiej wody, pangea 2); niska o 1 pierścień węższa; wysoka o 1 szersza. Konsekwencja: mapa średnia bez zmian (hash-identity 16/16 obowiązuje), testy zmienione tylko dla low/high.
- Wariant B: dosłownie 1/2/3 pierścienie na każdym typie świata. Konsekwencja: mapa ŚREDNIA zmienia się na wszystkich typach (kontynenty z ok. 4 do 2 pierścieni, pangea z 2 do 2 + zmiana rozkładu), hash-identity 16/16 przestaje obowiązywać i wymaga nowych skrótów, a domyślne mapy gracza wyglądają inaczej. Wymaga osobnej zgody właściciela.

Rekomendacja Operatora: wariant A (nie zmienia domyślnego świata; zgodne z „średnia = świat jak dotąd”).

## TESTY (dowody, surowe wyniki)

- `npx tsc --noEmit` (gra/): exit 0.
- `node tools/world-detail-test.cjs`: OK mapowanie szerokosci pasa (low=1 medium=2 brak=2 high=3); OK medium jawnie == brak pola; OK determinizm low x2; OK determinizm high x2; OK plytka woda low<medium<high (2155 < 2641 < 3137); OK pangea: plytka woda low<medium<high (201 < 378 < 576); OK ląd nie styka się z Morzem (low/medium/high: 0/0/0); WORLD-DETAIL: PASS (exit 0).
- `node tools/map-gen-hash-identity-test.cjs` (przed aktualizacją 4 skrótów): 16/16 istniejących konfiguracji OK (w tym kontynenty/pangea/ziemia Mały i Standardowy, rzeki Normalnie/Dużo, pustynia, land80, seedy 7/42) — tożsamość średniej ZACHOWANA; 4 nowe skróty wd* FAIL, bo liczone były dla poprzedniego podejścia. Skróty zaktualizowane na wartości z tego przebiegu (ae0b4cde…, 776eeb67…, a81b5392…, d3507609…). NIE uruchomiono ponownie po aktualizacji skrótów — oczekiwany wynik 20/20 wynika z deterministycznego przebiegu, który te skróty wyprodukował.
- NIE ZMIERZONO w tej rundzie: testy kreatora newgame-*, zapis/wczytanie, Q69 w przeglądarce, pełne testy wybrzeża/rzek dla 1 i 3 pasów, pomiar czasu ≥6 ziaren.

## BLOKADY

- Otwarte zarzuty: 3, 4, 5 (metodyka), 6 (pełne testy wybrzeża/rzek), 7 (wiki), 8 (Q69 w przeglądarce), 9 (round-trip sejwu).
- Decyzja właściciela: wariant A vs B (sekcja DECISION_REQUIRED) — wpływa na dosłowne „1/2/3”.

## RUNDY

RUNDY: 3/5 (obrona po FC e5b756d7; ten sam ID).

## NASTĘPNY KROK

Evaluator: weryfikacja diffu (`git diff 275d1f4d2..HEAD` w tej gałęzi), bramki tsc + world-detail-test + hash-identity (20/20). Następna runda obrony: zarzuty 3, 4, 7, 9 (testy kreatora/sejwu, mapQuality, wiki) oraz pomiar ≥6 ziaren i pełne testy wybrzeża dla 1 i 3 pasów. Decyzja właściciela A/B przed zamknięciem.

DEPLOY/PUSH: NIE WYKONANO
