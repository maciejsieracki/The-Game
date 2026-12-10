STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-UI-RESOURCE-ZERO-MARK-AND-TERRAIN-NAMES-Q1
GOAL: (a) bez mylącego „×0" przy surowcach dostępowych (Sól, Koń, Żelazo) w kategoriach i w dropdownie ofert; (b) spójne nazwy terenów (K1) — (a) dostarczone, (b) NIE dostarczone.
ZMIANY/COMMIT: kandydat 1037a4654 jest potomkiem bazy be5c12797 (merge-base --is-ancestor = tak). Zmiany kodu r2: gra/src/main.ts (import + 1 wywołanie priceableGoodOptionLabel w priceableTradableGoodOptions, ok. l. 3929-3937), gra/src/ui/diplomacyGoodsLabel.ts (nowy priceableGoodOptionLabel), gra/tools/resource-zero-mark-test.cjs (+9 asercji). Reszta: raporty runs/<ID>/. Wszystko w rozszerzonej allowliście (main.ts tylko miejsce dropdownu); diplomacy-goods.ts, gra/data, wikiBundle NIE ruszone. git diff --check czysto.
TESTY (własny przebieg FC, świeży worktree, npm ci --ignore-scripts, 1037a4654):
- tsc --noEmit: jedyny błąd = znany src/ui/eventViewport.ts(38,24) TS2488.
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6.
- resource-zero-mark 22/0; diplomacy-goods-kat 18/0; diplomacy-resource-trade-pick 13/0; wiki-rules-text-guard 18 PASS/0 FAIL.
- Mutacja własna FC: priceableGoodOptionLabel bez goodsCategoryDisplayLabel => 19 pass / 3 FAIL (Sól, Koń, Żelazo „×0"); po cofnięciu 22/0. Test jest dowodowy dla funkcji etykiety.
OCENA ZARZUTÓW:
1. Brak testu dowodowego: ODDAL jako uwaga. Logika wyniesiona do priceableGoodOptionLabel i mutacja ją łapie (zmierzone). Luka: samo wywołanie w main.ts (wewnątrz boot(), nietestowalne bez DOM) nie jest pokryte — pominięcie wywołania nie zostałoby wykryte; jednowierszowe, sprawdzone przez tsc, ryzyko niskie.
2. K5 render w Chromium: ODDAL jako uwaga (NIE ZMIERZONO). Zmiana czysto prezentacyjna (tekst etykiety). Przed deployem zalecany krótki pomiar live na maks. ustawieniach.
3. K1 nazwy terenów niezrobione: ZARZUT TRAFNY, ale nie blokuje integracji dostarczonej części (a). Część (b) GOAL pozostaje NIEDOSTARCZONA — zadanie #252 nie jest zamknięte.
4. Kolizja 'ruda' + zbiór NO_COUNT: obrona ZMIERZYŁA kolizję (Ruda + Ruda żelaza => 1 wpis ruda, ilosc 5; test utrwala stan obecny) bez zmiany mapowania. Słusznie: zmiana zmienia ofertę/ilości = decyzja o grze (DECISION_REQUIRED: A zostawić / B osobny klucz ruda_zelaza). Klasyfikacja Sól/Koń/Żelazo vs econ-params handel_surowce (ceny ilościowe) oraz Złoto/Węgiel: NIE ZWERYFIKOWANE.
5. Duplikat formatowania w main.ts: NAPRAWIONE (użyty formatTradeGoodDisplayLabel przez helper).
BLOKADY: brak blokady technicznej. Niedostarczone: K1 (nazwy terenów), K5 (render), rozstrzygnięcie rudy/zbioru NO_COUNT (DECISION_REQUIRED).
RUNDY: 2/5 zużyte (r1 FC PASS-WITH-NOTES, r2 FC PASS-WITH-NOTES).
NASTĘPNY KROK: integracja 1037a4654 (część a) przez orkiestratora; temat NIE zamykać — wydzielić K1 nazwy terenów (r3 / nowy temat) i K5 live; pytanie ABC o 'ruda' i klasyfikację Sól/Koń/Żelazo wg zasad ABC (język gry, turniej C-018).
UWAGI-DLA-ORKIESTRATORA: ryzyko niskie; wdrożenie tylko z falą gry po zgodzie właściciela.
DEPLOY/PUSH: NIE WYKONANO
