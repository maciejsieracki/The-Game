STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-STATE-FIX-Q1 (tag SAVESTATEFIX)
GOAL: zapis i odtworzenie aiWonderStuckTurnsByOwner i aiGarrisonUnitIdByOwner; przebadanie pozycji z pkt 3 dispatchu.
ZMIANY-COMMIT: ocena kandydata 1b4293ea200dc027131680af8e6c999b15c6fe74 (baza aaae7b4f811c87a56bcb4ec7d4841d3ae3147419 jest przodkiem; merge-base OK). Ten plik = jedyna zmiana Evaluatora.
ALLOWLISTA: diff baza..kandydat = main.ts, save-load-ai-state-fields-test.cjs, ZAPIS-STAN-POPRAWKI-2026-11-28.md, 10-operator-claude.md -> w allowliscie. main.ts: +21/-0 (zapis meta x2, odtworzenie x2, clear w doStartGame x1); brak zmian logiki gry. Brak oslabionych testow (nowy plik, 0 usunietych linii).
TESTY (wlasne, surowe wyjscie; node_modules: npm ci --ignore-scripts w moim worktree):
- tsc --noEmit (TS 5.x z gra/): exit 0. (npx bez node_modules pobiera TS 6 i daje bledy srodowiskowe - nie dotyczy kandydata.)
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace 21/21; combat 6/6; ai-test 297/0; early-grace-15 33/0; society-breakdown 56/0; ai-city-order-need-wiring 267/0; save-load-ai-cs-absorption-state 27/0; save-load-podzial-pracy-representation 5/0; save-load-ai-state-fields 21/0 (T5: prog 1,6667 vs 1,0).
WLASNA MUTACJA (skrypt w scratchpadzie, main.ts przywracany po kazdej):
- keys() zamiast entries() w zapisie licznika cudu: CZERWONY (18/3).
- set(t, oid) zamiast set(oid, t) w odtworzeniu licznika cudu: ZIELONY 21/0 (mutant przezyl).
- if (false) zamiast if (savedWonderStuck?.length): ZIELONY (przezyl).
- if (false) zamiast if (savedGarrisonUnit?.length): ZIELONY (przezyl).
- set(uid, oid) zamiast set(oid, uid) w odtworzeniu garnizonu: ZIELONY (przezyl).
ZARZUTY:
1. gra/tools/save-load-ai-state-fields-test.cjs (T2): test sprawdza tylko kolejnosc clear -> odczyt -> wystapienie ".set(" w oknie 400 znakow; nie pilnuje argumentow set ani warunku petli. 4 semantyczne mutacje odtworzenia (zamiana argumentow x2, wylaczenie odtwarzania if(false) x2) zostaja ZIELONE. Dispatch pkt 4a wymaga mutacji semantycznych czerwonych dla kazdego pola; odtworzenie faktycznie niepilnowane.
2. 10-operator-claude.md / ZAPIS-STAN-POPRAWKI pkt 5: test live 4c (save-load-continuity-live.cjs, maks. rivals 9 / civTypes 14 / Trudny) nie uruchomiony i nie podjeto prob; dispatch wymagal opisu prob albo NIE ZMIERZONO z opisem. Warstwa B save-load-roundtrip-state-drift tez NIE ZMIERZONO.
3. 10-operator-claude.md: brak SHA commita w tresci raportu ("patrz pole sha") - drobne.
UWAGI-DLA-ORKIESTRATORA:
- Sama zmiana kodu gry poprawna: zapis opcjonalny w meta, stary zapis -> pusta mapa, clear w doStartGame i w restore, brak przecieku miedzy sesjami; tsc i wszystkie bramki zielone.
- Operator slusznie nie wdrozyl DECISION_REQUIRED: pendingForeignSpawnCities / pendingSameTypeRival* (zapis przed pierwszym miastem nie blokowany; wymaga decyzji o formacie zapisu albo UI), kandydat D playerStartHex (nie w zapisie; konsumenci canFoundPlayerCityAt/isInStartReveal przed stolica), aiTurnAwaitingBattle NIEROZSTRZYGNIETE. Zalecane osobne tematy z testem live przed pierwszym miastem.
- Test live licznika cudu > 0 nadal do wykonania.
RUNDY: ocena Evaluatora, runda 1/5.
NASTEPNY KROK: Obrona -> Final Control; sugerowana runda poprawkowa na zarzut 1 (wzmocnienie T2: argumenty set i warunek) i 2 (proba live lub opis prob).
DEPLOY-PUSH: NIE WYKONANO
