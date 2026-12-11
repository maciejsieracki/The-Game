STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1
GOAL: jezioro (Q131=C) nie daje portu, statków ani szlaków morskich; rzeka nadal daje dostęp do wody.
ZMIANY-COMMIT: kandydat 25d8c2cd37987976a4d0b528c142f475dbec742f; base 38284195921c225a7a9402ae170400a5d12b3105 jest przodkiem (merge-base --is-ancestor: TAK). git diff --stat bazy: 8 plików (barbarians.ts +8, main.ts 6, 3 testy w gra/tools, 3 raporty w dyspozycje) — w allowliście; brak zmian w gra/data ani gra/src/map (generator nietknięty).

OCENA ZARZUTÓW (po treści, bez etykiet):
1 (piny czerwone): NAPRAWIONE. naval-water-access-gate 40/0, water-access-port-vs-mill ALL PASS (własny przebieg). Piny akceptują delegację main.ts->barbarians.ts i nadal wymagają treści cityPortWaterAccess = isCoastalCity || hasRiverWaterAccess; nie osłabione.
2 (brak testu bramki Naval): NAPRAWIONE. Sekcja (P) map-lakes-no-ships 40/0. MUTACJA własna: navalUnitWaterGateOk -> `return true` daje map-lakes-no-ships 39/1 (czerwony); plik przywrócony. Uwaga: pin naval-water-access-gate pozostaje 40/0 pod tą mutacją (sprawdza tekst main.ts, nie zachowanie) — zachowanie łapie (P). Akceptowalne.
3 (auto-łodzie): ODRZUCENIE UZASADNIONE. improvement-build.ts:1279 terrainOk wymaga isOpenSeaHex; testy (G)/(H) zielone.
4 (AI): ODRZUCENIE UZASADNIONE. main.ts:8239 to replaceAvailabilityCtxEmpireWide; bramki AI per miasto (48169, 49941) używają cityHasCoastOrRiverAccess -> cityPortWaterAccess (jezioro = nie). Brak testu zachowania AI = luka, nie wada.
5 (hash-identity): ZAMKNIĘTE. Własny pełny przebieg map-gen-hash-identity-test: 20/20 OK, "HASH-IDENTITY: PASS" (wcześniej przerwany w obronie). Wiersz pangea-Maly-rzNormalnie-s42-wdHigh obecny w hash-identity-diff.md (21 zmienionych -> Morze, 0 innych).
6 (BLOCK operatora): zakres domknięty w r4.

TESTY (własne, na 25d8c2cd3; wszystko z surowego wyjścia):
tsc --noEmit exit 0; logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; map-lakes-no-ships 40/0; naval-water-access-gate 40/0; water-access-port-vs-mill ALL PASS; map-lakes-end 25/0; freshwater-access 37/0; river-sea-buffer 9/0; fishing-boats-666 26/0; trade-sea-bonus-requires-port 30/0; barbarians 213/0; map-field-battle 24/0; map-gen-hash-identity 20/20 PASS; vite build poza repo (/tmp/fc/dist) exit 0.
world-density-test: 30 pass / 1 FAIL ("rzeki sum (>=5%) low=1492 med=1740 high=1757") — przedistniejący: operator zmierzył identyczne 30/1 na bazie 1a571aee1, a kandydat nie dotyka generatora (0 zmian w gra/data, gra/src/map). Nie jest to regresja tematu.
Poziom maksymalny: wd=High (wdHigh) i rzeki Dużo w konfiguracjach hash-identity.

BLOKADY: brak. Nie zmierzone: cmp.cjs 20 konfiguracji w pełni (hash-identity 20/20 pokrywa tożsamość mapy; kierunek zmian jezior dokumentowany w hash-identity-diff.md dla części wierszy); zachowanie AI osadnictwa nad jeziorem nie ma testu zachowania (tylko wniosek z kodu).
UWAGI-DLA-ORKIESTRATORA: (1) zamiana jednostki (replaceAvailabilityCtxEmpireWide, main.ts ~8219-8239) używa unii miast właściciela — imperium z miastem nad oceanem może zamienić jednostkę na Naval przy mieście nad jeziorem; decyzja projektowa do rozważenia (kandydat pytania ABC o skutek dla gry). (2) world-density czerwony przedistniejący (rzeki sum). (3) ślad: pin naval-water-access-gate jest tekstowy; zachowanie chroni sekcja (P).
RUNDY: FC po 4/5 rundach operatora/obrony.
NASTĘPNY KROK: integracja orkiestratora (merge-tree, bramki), potem READY_FOR_DEPLOY za zgodą właściciela na FALĘ.
DEPLOY/PUSH: NIE WYKONANO
