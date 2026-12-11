STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-NO-SHIPS-NO-PORTS-Q1
GOAL: jezioro daje slodka wode, ale nie port/statki/lodzie rybackie/rajdy morskie (Q131=C)
ZMIANY-COMMIT: kandydat 6ee8746cc vs baza 2191b65e6: barbarians.ts, main.ts, freshwater.ts, map-lakes-no-ships-test.cjs (nowy), naval-water-access-gate-test.cjs (pin zmieniony). Allowlista OK.
TESTY (wlasne, na 6ee8746cc): tsc --noEmit 0 bledow; map-lakes-no-ships 12/0; map-lakes-end 25/0; freshwater-access 37/0; river-sea-buffer 9/0; naval-water-access-gate 40/0; fishing-boats-666 26/0; trade-sea-bonus-requires-port 30/0; water-access-port-vs-mill FAIL=1 (pin "cityHasCoastOrRiverAccess = isCoastalCity || cityHasWaterAccess"; na bazie ALL PASS => regresja kandydata); map-gen-hash-identity timeout 250 s (NIE ZMIERZONO). Pelnej listy bramek z dispatchu nie powtorzono.
Mutacja / czerwien na bazie: NIE ZMIERZONO (kopia samego src nie buduje sie bez ../data).
ZARZUTY:
1. Lodzie rybackie na jeziorze nadal budowalne: gra/src/map/improvement-build.ts:1276 (isWaterTerrain) i :1344; main.ts demo ~19212. Wprost wymagane w dispatchu; test tego nie pokrywa.
2. Regresja: gra/tools/water-access-port-vs-mill-test.cjs czerwony (pin starej definicji cityHasCoastOrRiverAccess), zielony na bazie; kandydat zaktualizowal tylko naval-water-access-gate-test.
3. Brak inwentaryzacji (inwentaryzacja.md) i raportu operatora w runs/<ID>/; brak potwierdzenia odswiezenia wzorcow hash-identity (krok 4).
4. Niekompletny zakres: nie sprawdzono/nie zmieniono ruchu/zaokretowania statkow (units/setup.ts, embarkation.ts), auto-improvements/ai (lodzie_rybackie, osadnictwo nadmorskie), handlu morskiego; test nie obejmuje lodzi rybackich ani jednostek morskich (dispatch pkt 3).
5. Test (E)/(F): (F) to pin tekstowy na zrodle (kruchy), a brak testu zachowania dla budowy portu/statku.
NASTEPNY KROK: runda 2 Operatora z tym samym ID.
DEPLOY-PUSH: NIE WYKONANO
