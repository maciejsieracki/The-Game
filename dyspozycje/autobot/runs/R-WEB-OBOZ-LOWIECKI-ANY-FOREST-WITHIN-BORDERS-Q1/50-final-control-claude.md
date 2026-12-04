# Final Control — R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1

STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1
GOAL: obóz łowiecki buduje się na każdym lesie w granicach państwa, bez wymogu Tartaku (zero pozostałości wymogu w tekstach i kodzie).
ZMIANY/COMMIT: kandydat 762d29e0d (baza f3379986cc879ebed7022e76209f78ea4fa477a4 jest jego przodkiem: `git merge-base --is-ancestor` = TAK). 14 plików, +498/-71. Ten raport = jedyny plik dodany przez FC.

## Własne bramki (surowe wyniki, drzewo = 762d29e0d, node_modules z `npm install --ignore-scripts`)
- tsc --noEmit: exit 0
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0; ai-test 297/0
- save-block-ai-attack-window: REAL_FAIL=0 MUTANT_FAIL=0
- wiki-rules-text-guard-test: 18 fraz PASS, 0 FAIL; bundle-wiki-for-game.cjs: bez zmian w drzewie (zgodny); gen-tech-cards-top5 --check OK
- oboz-lowiecki-any-forest-test (nowy): 32/0 na kandydacie; 11 pass / 21 FAIL po cofnięciu improvement-build.ts i hexContextTooltip.ts do bazy (czerwony na bazie, zielony po zmianie: OK)
- oboz-lowiecki-wymaga-tartaku-test 33/0; oboz-lowiecki-las-test 94/0; map-improvement-qualify-test 134/0; hunting-camp-hill-no-flatten-test 20/0; tartak-oboz-wyscig-race-test uruchomiony (limit 200 s przekroczony przy pierwszym podejściu, wynik Operatora 13/0 nie odtworzony przeze mnie)
- vite build: NIE URUCHOMIONO przez FC (dysk 4,7 GB); wynik Operatora (exit 0) niezweryfikowany niezależnie
- pomiar AI (oboz-lowiecki-ai-40tur-measure.cjs, maksimum: pracaBudgetPercent 100, era 3), kandydat: oboz 6/7/0 = 13, tartak 6/7/0, wyrab 17/25/14. Zgodne z wynikiem Evaluatora i Obrony (seed 1337: wyrab 25 vs 27 na bazie).

## Ocena zarzutów (bez etykiet ról)
1. Brak żywego dowodu w Chromium: ZARZUT TRAFNY, NIE ZMIERZONO. Kryterium binarne dispatchu wymaga żywego dowodu; nikt go nie wykonał. Do wykonania w następnej rundzie (build poza repo, ?playtest=mapa&civTest=1) albo jawna decyzja orkiestratora o akceptacji NIE ZMIERZONO.
2. Zmiana wyrębu AI 27 -> 25 (seed 1337): ZARZUT TRAFNY, odtworzony przeze mnie. Zmiana powtarzalna, przyczyna nieustalona; dispatch zakazuje zmiany zachowania AI poza dopuszczeniem obozu bez tartaku. NAPRAW: ustalić mechanizm (np. czy obóz-kwalifikowany las zmienia kandydatów wyrębu/rezerwę lasu) i udokumentować jako skutek uboczny dopuszczenia obozu albo go usunąć.
3. Mutacja samego warunku lasu w createQualifier nie czerwieni testu: ODDAL (uwaga). Warunek lasu jest egzekwowany niezależnie w computeImprovementBuildImpact i w rezerwie; mutacja wszystkich warstw daje czerwień (3 FAIL wg Operatora/Obrony). Niski priorytet.
4. Nieaktualne komentarze w auto-improvements.ts: ODDAL jako naprawione w 762d29e0d (komentarze zaktualizowane; przejrzane, bez opisu gate'u jako obowiązującego).
5. Pliki poza literalną allowlistą (card-text-corrections.cjs, improvement-build.ts): AKCEPTUJĘ rozszerzenie. Zmiana improvement-build.ts jest istotą tematu; card-text-corrections.cjs to jedyna sankcjonowana ścieżka dla tekstu karty (gen-tech-cards-top5 --check OK).

## NOWY ZARZUT FC (wykryty przez grep, nikt wcześniej nie zgłosił) — decyduje o FAIL
6. Pozostałość wymogu Tartaku w tekście gracza: `docs/PORADNIK-GRACZA/28-katalog-ulepszen.md` linia 87: „**Warunek:** technologia Łowiectwo i ukończony Tartak na tym samym własnym heksie z nakładką Las.” — sprzeczne z linią 82 tego samego rozdziału („tartak na tym heksie nie jest potrzebny”) i z regułą kodu. Ta sama fraza siedzi w `gra/src/data/wikiBundle.json` (1 trafienie „ukończony Tartak na tym samym”), więc bundle „zgodny ze źródłami” zawiera ją na obu stronach. Strażnik wiki-rules-text-guard-test jej nie łapie. Kryterium binarne („grep Tartak w kontekście obozu = 0 pozostałości wymogu”) NIESPEŁNIONE. NAPRAW: usunąć/poprawić linię 87 (np. „technologia Łowiectwo; własny heks z nakładką Las”), przegenerować bundle (node gra/tools/bundle-wiki-for-game.cjs), rozważyć frazę zakazaną w strażniku. Pozostałe teksty (encyklopedia oboz_lowiecki.md, terrain-improvements.json, karta tech, tooltip) sprawdzone: bez wymogu.

## Punkty egzekwowania (zweryfikowane w kodzie 762d29e0d)
qualifies() i computeImprovementBuildImpact: las + terytorium (tartak usunięty); tooltip: filtr tartaku usunięty; kolejność AI bez zmian; relief-preserving/auto-improvements: tylko komentarze. Brak pozostałości wymogu w kodzie; pozostałość tylko w poradniku i wikiBundle (pkt 6).

BLOKADY: (a) pkt 6 — tekst poradnika i wikiBundle nadal głoszą wymóg Tartaku; (b) pkt 2 — niewyjaśniona zmiana wyrębu AI; (c) pkt 1 — brak żywego dowodu (NIE ZMIERZONO).
RUNDY: 3/5 wg numeracji dispatchu (Operator r1, Evaluator FAIL, Obrona r2, FC). Ostatni werdykt: FAIL.
NASTĘPNY KROK: runda poprawkowa Operatora (ten sam ID, baza 762d29e0d): poprawić poradnik linia 87 + bundle + frazę w strażniku, wyjaśnić wyrąb 1337, wykonać żywy dowód (lub orkiestrator akceptuje NIE ZMIERZONO), potem Evaluator i FC.
DEPLOY/PUSH: NIE WYKONANO
