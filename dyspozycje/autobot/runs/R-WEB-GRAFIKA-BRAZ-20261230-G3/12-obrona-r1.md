STATUS: PASS-WITH-NOTES

DOMAIN: GAME

TEMAT: R-WEB-GRAFIKA-BRAZ-20261230-G3

GOAL: modele rydwanów (konny, kapadokijski, na wołach) w jakości co najmniej 5–6/10, w tym samym stylu Roblox co nowe jednostki epoki Kamienia z F1041.

ODPOWIEDZI NA ZARZUTY:

1. PRZYJMUJĘ — obie ręce "na poręczy" były rozciągnięte. Test na bazie 806cae64b potwierdził liczby Evaluatora: 0,892 i 0,859 przy zasięgu 0,59. Zmieniony został chwyt, a nie wysokość poręczy ani postaci.
   - Włócznik (braz-rydwan-kapadokijski-opus5.ts:211-216): lewa ręka trzyma drewniany uchwyt wystający z poręczy ku załodze (`m.rod(m.body, foot, tip, ...)`). Bark-dłoń 0,519.
   - Tarczownik (:240-246): tarcza trzymana oburącz za poprzeczny rzemienny uchwyt. Bark-dłoń 0,450 (lewa) i 0,559 (prawa).
   - Trójkąty: 29932 (limit 30000, zapas 68).
   - Dowód: `node tools/braz-rydwan-reach-test.cjs` daje po poprawce 14 PASS, 0 FAIL, a przed poprawką 12 PASS, 2 FAIL (dokładnie te dwie ręce).
   - Na zbliżeniach z przodu, z góry i 3/4 (przed i po) długie proste pręty do poręczy zniknęły.
   - Zrzuty, pomiary i punkty o włóczniku i tarczowniku w opisy-jednostek.md są odświeżone.

ZMIANY/COMMIT:
- Kod, test, opisy, zrzuty i pomiary: ece50e2ee95435766e8c799d35d6117487562355 (baza 806cae64b, gałąź claude-wip/braz-G3). Raporty 11 i 12 są w osobnym commicie na tej samej gałęzi.
- gra/src/render/braz-rydwan-kapadokijski-opus5.ts: tylko chwyty włócznika i tarczownika.
- gra/tools/braz-rydwan-reach-test.cjs (nowy, z allowlisty "testy w gra/tools dotyczące tych modeli"): sprawdza odległość bark-dłoń wszystkich 10 rąk obu rydwanów konnych i limit 30000 trójkątów.
- Katalog runu: opisy-jednostek.md, pomiary/stats.json, pomiary/kolor-gracza.json, zrzuty/kapadokijski-po.png, kapadokijski-przed-po.png, kolory-gracza.png.
- braz-rydwan-czesci.ts, rydwan konny i rydwan na wołach bez zmian. Ich zrzuty po ponownym uruchomieniu harnessu są identyczne bajt w bajt.

TESTY:
- `npx tsc --noEmit -p .` w gra/: exit 0. Z `--noUnusedLocals` 0 trafień w braz-rydwan*.
- `node tools/braz-rydwan-reach-test.cjs`: 14 PASS, 0 FAIL.
- `node tools/memory-unit-static-merge-test.cjs`: 9 pass, 0 fail (meshe 2673, draw calls 3608, bez zmian).
- `node tools/small-part-lod-test.cjs`: 24 pass, 0 fail.
- Harness zrzutów (sheets, po, stats, colors): 0 błędów strony.
- `git diff --check`: czysto.
- Rydwan Kapadokijski, przed poprawką -> po: trójkąty 29884 -> 29932, LOD d=8 26382 -> 26430, d=16 18056 -> 18104, d=32 13744 -> 13768. Draw calls 4 bez zmian, promień 0,577 bez zmian. Piksele gracza z przodu 17,1% -> 16,9%, z tyłu 10,3% bez zmian.

UWAGI:
1. Treść zadania Obrony zawiera "NIE zmieniasz gra/ (web tylko przez git show)", a zarzut dotyczy pliku w gra/src/render, który dispatch ma w allowliście. Wykonałem dispatch i zarzut: w gra/ zmieniony jest model i dodany test, nic więcej.
2. Zapas trójkątów kapadokijskiego zmalał ze 116 do 68.
3. Lewa ręka włócznika jest blisko łokcia woźnicy (załoga stoi co 0,5). Na zbliżeniach nie widać rażącego przenikania. Nie mierzyłem przenikania brył.
4. Nienumerowane uwagi Evaluatora (opis "jak rydwan na wołach" przy 30042, nieaktualny komentarz w konnym o dwóch poprzeczkach, lekkie przenikanie barków) zostawiłem bez zmian, bo nie były zarzutami do naprawy.
5. NIE_ZMIERZONO: wygląd w uruchomionej grze na mapie, FPS, pamięć, sprzęt z GPU. Próg 5–6/10 ocenia właściciel.
6. Zależności zainstalowałem przez `npm ci` w scratchpadzie z dowiązaniem gra/node_modules. Dowiązanie jest usunięte. Cargo i Tauri nie były używane, nie było npm run build ani dev.

BLOKADY: brak.

RUNDY: 1/10.

NASTĘPNY KROK: Final Control, potem ocena właściciela ze zrzutów.

DEPLOY/PUSH: NIE WYKONANO
