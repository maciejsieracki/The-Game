STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-RIVER-LEVEL-REFHASH-VERIFY-Q1
GOAL: kandydat rzek a6b8974cf gotowy do integracji: (1) odswiezone wzorce map (REF_HASHES) po zamierzonej zmianie Normalnie/Duzo; (2) jednorazowy bieg dlugich bramek z surowymi logami. Obrona: zarzuty Evaluatora nr 1 i nr 2.
ZMIANY/COMMIT: w tej rundzie zmieniono wylacznie raport i logi (allowlista kodu bez zmian: gra/tools/map-gen-hash-identity-test.cjs, 14 linii REF_HASHES). Dodano: r1/pomiary/*.log (6 plikow, surowe wyjscie stdout+stderr z EXIT=). Kod gry, generator, gen-helpers.ts: nietkniete.
  Baza kodu: a6b8974cf. Kandydat (poprzedni): c02bf2210. Commit obrony: SHA w polu sha zwrotki.

ODPOWIEDZI NA ZARZUTY EVALUATORA
Zarzut nr 1 (logi nie w commicie): PRZYJMUJE. Logi zostaly ponownie wygenerowane w tej rundzie (nie z pamieci) i dolaczone do commita w r1/pomiary/:
  - hash-verify.log (map-gen-hash-identity-test.cjs, bez --capture, pelny bieg)
  - map-gen-regression.log (kandydat)
  - river-grid-coverage.log (kandydat)
  - world-detail-coast-river.log (kandydat)
  - BASE-map-gen-regression.log (baza a6b8974cf, dla zarzutu nr 2)
  - PRE-b8e3129-map-gen-regression.log (main sprzed zmiany gestosci, b8e312917, dla zarzutu nr 2)
  Liczby w raporcie ponizej sa z tych plikow.

Zarzut nr 2 (nowe czerwone w map-gen-regression nie zmierzone na bazie): PRZYJMUJE i ZMIERZONO. Wynik: nowe czerwone POJAWIAJA SIE PO zmianie gestosci rzek, a NIE przez REF_HASHES.
  - PRE b8e312917 (main sprzed a6b8974cf): EXIT=0, wszystkie bloki PASS, w tym "0 sierot w sieci: PASS (0 hex)", "0 tras bez ujscia: PASS (0 zlych)", "0 sierot sieci rzecznej: PASS (0)", "poprawnosc generatora: PASS (0 twardych naruszen)".
  - BASE a6b8974cf: EXIT=1, FAIL dokladnie te same: "seed=7 typ=pangea rivers=medium: 1/335 bez ujscia", "seed=123 typ=wyspy rivers=medium: orphans=2", "0 sierot w sieci: FAIL (2 hex)", "0 tras bez ujscia: FAIL (1 zlych)", "0 sierot sieci rzecznej: FAIL (2)", "poprawnosc generatora: FAIL (2 twardych naruszen)".
  - KANDYDAT c02bf221: identyczne FAIL jak BASE (diff linii PASS/FAIL miedzy BASE a kandydatem: zero roznic).
  Wniosek: REF_HASHES jest tylko stalymi testu hashu i nie wplywa na map-gen-regression. Regresja pochodzi z commita a6b8974cf (zmiana gestosci rzek "Normalnie"/"Dużo"). Decyzja o naprawie lub akceptacji nalezy do orkiestratora/wlasciciela; NIE naprawiano (poza zakresem tematu, zakaz zmian logiki gry).
  Uwaga: wynik "PRE" pochodzi z jednego biegu na main b8e312917 z tym samym testem; nie zmierzono wariantow posrednich (7fde83c24, 6c653d809).

TESTY (liczby z surowych logow w r1/pomiary/):
  (a) hash-verify (bez --capture, 20 konfiguracji): HASH-IDENTITY: PASS, 20/20 linii "OK", EXIT=0. Log: r1/pomiary/hash-verify.log. (Pierwszy bieg w tej rundzie zostal przerwany limitem 500 s na 12/20 — bez wyniku; powtorzony bez limitu, pelne 20/20.)
  (b) map-gen-regression kandydat: EXIT=1; FAIL = 4 linie (seed=7 pangea 1/335 bez ujscia; seed=123 wyspy orphans=2; sieroty 2 hex; poprawnosc generatora 2 twarde naruszenia). Pozostale bloki PASS. Log: r1/pomiary/map-gen-regression.log.
  (c) river-grid-coverage kandydat: EXIT=1, 13 PASS / 4 FAIL. FAIL = dokladnie znane: kontynenty Standard hierarchia 3 etapow (6 naruszen); kontynenty Standard max suchy plat nizin (145 > 30); Ziemia Standard hierarchia (2); Ziemia Ogromny hierarchia (5). Log: r1/pomiary/river-grid-coverage.log. Zgodne z dispatchem (13/4), brak nowych czerwonych.
  (d) world-detail-coast-river kandydat: EXIT=1 (znany czerwony). landTouchingSea z JSON: pangea 42/7/123/4242/99/2026 = 66/52/63/46/69/64; kontynenty 42/7/123/4242/99/2026 = 27/19/9/43/11/10; badMain=0 i badGaps=0 we wszystkich przypadkach. Znany wzorzec "landTouchingSea ~48" nie jest w pelni odtwarzalny; zakres 9–69. Log: r1/pomiary/world-detail-coast-river.log.
  (e) map-gen-regression BASE a6b8974cf: EXIT=1, FAIL identyczne jak kandydat (zob. zarzut nr 2).
  (f) map-gen-regression PRE b8e312917: EXIT=0, 0 FAIL.
  Srodowisko: npm ci --ignore-scripts w gra/ (w worktree, bez build/dev). Dlugie biegi uruchamiane nohup w tle, odpytywane w petlach <=590 s.

ZASADA TESTOWANIA (poziom maksymalny): hash-identity obejmuje wszystkie 20 konfiguracji (w tym Normalnie/Dużo). map-gen-regression uzywa wariantow rivers=medium i rivers=high (wyzszy = maksimum w tym tescie). Dla river-grid-coverage i world-detail-coast-river nie sprawdzono, czy skrypt wymusza najwyzszy poziom rzek; NIEZMIERZONO na poziomie maksymalnym poza tym, co testy same ustawiaja.

BLOKADY: brak blokad operatora. Nowa regresja (zarzut nr 2) do decyzji orkiestratora — NIE blokuje REF_HASHES (hash 20/20), ale blokuje "gotowe do integracji" bez decyzji, czy akceptowac czerwone w map-gen-regression z a6b8974cf.
RUNDY: 2/5 (r1 operator, r2 obrona). Ostatni werdykt Evaluatora: zarzuty nr 1 i nr 2. Decyzja wymagana: TAK — akceptacja lub naprawa regresji map-gen-regression z a6b8974cf (poza zakresem tego tematu; orkiestrator/wlasciciel).
NASTEPNY KROK: Evaluator/FC: zweryfikowac allowlist (git diff --name-only a6b8974cf..HEAD = test .cjs + katalog runu), powtorzyc hash 20/20 i porownac logi z r1/pomiary/. Orkiestrator: decyzja o regresji map-gen-regression (BASE vs PRE).
DEPLOY/PUSH: NIE WYKONANO
