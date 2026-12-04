STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-OBOZ-LOWIECKI-ANY-FOREST-WITHIN-BORDERS-Q1
GOAL: obóz łowiecki budowalny na każdym lesie w granicach państwa, bez wymogu tartaku
ZMIANY/COMMIT: kandydat 420acdf25 (baza 762d29e0d jest jego przodkiem: merge-base --is-ancestor = tak). Diff 762d29e0d..420acdf25: 5 plików, +108/-2 (poradnik 28, wikiBundle.json, wiki-rules-text-guard-test.cjs, 2 raporty) — w allowliście r2. Kod gry (762d29e0d vs f3379986c): usunięty gate tartaku w improvement-build.ts (qualifies + computeImprovementBuildImpact), tooltip, teksty danych; obóz nadal wymaga lasu + terytorium + Łowiectwa + Pracy. Raport FC: ten plik.
TESTY (własny przebieg na 420acdf25, w gra/, node_modules z npm ci --ignore-scripts):
- tsc --noEmit: exit 0, 0 błędów
- logic-test 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; unit-power 6/0 (zgodne z wartościami referencyjnymi)
- oboz-lowiecki-any-forest-test 32/0; oboz-lowiecki-wymaga-tartaku-test (przepisany) 33/0
- wiki-rules-text-guard-test: 18 fraz PASS, 3 zakazane nieobecne PASS, 0 FAIL; na bazie 762d29e0d wikiBundle.json zawiera zakazaną frazę (1 trafienie), na kandydacie 0 => strażnik czerwony->zielony
- oboz-lowiecki-las-znika-render-test (żywy Chromium): 26/1; jedyny FAIL = TERRAIN_ALLOW.lodzie_rybackie, IDENTYCZNY na bazie 762d29e0d (26/1) = przedistniejący, niezwiązany z obozem
ZARZUTY (oceniane bez etykiet):
1. Brak żywego dowodu odmów (poza granicami, bez Łowiectwa, nie-las, tooltip): nota przyjęta. Odmowy pokrywa test silnika (32 asercje, w tym granice i tech) oraz mutacje; żywo zmierzono wariant commit. Brak haka canBuild w ?playtest=mapa to ograniczenie harnessu. NIE ZMIERZONO na żywo (b)(c)(d); nie blokuje PASS, bo tooltip i qualifies() współdzielą regułę i są testowane statycznie.
2. Mutacja samego warunku lasu w qualifies() nie czerwieni testu: odrzucone jako zarzut o poprawność. Obrona wykazała równoważność (commit-gate w computeImprovementBuildImpact odrzuca nie-las niezależnie); mutacja obu daje 3 FAIL. Redundancja warunku to dług, nie defekt.
3. Pomiar bazy (wyrąb 27) z raportu operatora, nie z własnego przebiegu: nota przyjęta. Wnioski opieram wyłącznie na różnicy w jednym środowisku (obozy 13=13); własnego pomiaru wyrębu nie powtarzałem: NIE ZMIERZONO przeze mnie.
4. Priorytet AI oboz_lowiecki przed wyrab: nota przyjęta jako DECYZJA BALANSOWA, nie wada kodu. Kolejność świadomie zostaje (komentarz w auto-improvements.ts); skutek (AI wycina o 2 lasy mniej na ziarnie 1337) to zamierzony efekt odblokowania obozu bez tartaku. Nie zmieniam kolejności bez zgody.
Obiekt „Obóz woiewicki” z dispatchu = literówka od „Obóz łowiecki”; żaden inny obiekt nie dotyczy.
Pozostałości tekstowe wymogu tartaku: fraza „ukończony Tartak na tym samym” = 0 w wikiBundle i poradniku; pozostałe wzmianki (02-mapa-swiata.md, sciencePicker) to listy możliwości, nie wymóg.
BLOKADY: brak blokujących. Nieblokujące: żywy dowód odmów i tooltipu NIE ZMIERZONO; wpływ AI na wyrąb do decyzji właściciela.
RUNDY: FC po rundzie 2/5
NASTĘPNY KROK: orkiestrator — integracja 420acdf25 do main (po decyzji o priorytecie AI), deploy tylko za zgodą na FALĘ.
UWAGI-DLA-ORKIESTRATORA: (1) lodzie_rybackie TERRAIN_ALLOW w las-znika-render-test czerwony już w bazie — kandydat na osobny temat; (2) rozważyć pytanie ABC (po polsku, wg zasad) czy AI ma wycinać las przed postawieniem obozu.
DEPLOY/PUSH: NIE WYKONANO
