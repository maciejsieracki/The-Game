STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-REBEL-PROTECTION-RESPECT-LIMIT-Q1
GOAL: Wojna wymuszona z ochrony rebeliantow respektuje limit wojen (Q50=B); przejecie miasta zostaje.
ZMIANY-COMMIT: Ocena kandydata 63bdc6724 (baza 4aadd3f01). Allowlista: git diff --name-only = gra/src/main.ts, gra/tools/war-limit-rebel-force-live.cjs, runs/.../10-operator-claude.md — w allowliscie. main.ts: 1 warunek (usuniecie `!force &&`) + komentarz; brak zmian gra/data, diplomacy-war-limit.ts, zwyklych deklaracji. Brak osłabionych testów (zadnego istniejacego testu nie zmieniono).
TESTY (wlasne, surowe wyjscie):
- tsc --noEmit: EXIT 0.
- logic-test 213/213; tech-tree 20/0; research 33/33; combat 6/6; unit-power 6/0; unit-replace-archer-slinger 51 OK/0 FAIL.
- diplomacy-war-limit-unit 57/0; war-limit-ai-natural 15/0; war-limit-truce-count 19/0.
- Harness zywy war-limit-rebel-force-live.cjs na kandydacie: natural_X_po_S1=1, kontrola_S2=false, natural_X_po_wymuszeniu_S3=1, limit_przekroczony=false; miasto ownerId=1001 (przejete), rebelState=false. ZIELONY.
- WLASNA MUTACJA (przywrocenie `!force &&` w main.ts, nowy build): natural_X_po_S3=2, limit_przekroczony=true. CZERWONY. Mutacje cofnieto (git checkout).
- Poziomy ustawien: harness i bramki nie czytaja poziomow trudnosci/suwakow (sandbox ?playtest=mapa); maksimum nieistotne. NIE_ZMIERZONO dla poziomow.
- rebel-protection-live-test.cjs: NIE_ZMIERZONO (Operator tez nie dokonczyl; 15 endTurn w swiftshader > limit).
ZARZUTY:
1. Brak testu jednostkowego i brak testow (a) zdobywca bez wojny -> wojna wybucha, (c) jawna kontrola w tescie, (d) gracz jako zdobywca, (e) wojna epoki — dispatch pkt 3 wymagal; Operator sam przyznaje NIE_ZMIERZONO. Harness ma tylko scenariusz S0-S3 z limitem wyczerpanym.
2. Harness nie ma asercji: zawsze exit 0 (process.exit(0)), werdykt tylko drukowany; czerwony/zielony nie jest bramka automatyczna. Plik skopiowany bez zmian z galezi dispatchow, nie przepisany.
3. Efekt uboczny: w ownerDeclareWarOn przy force=true peaceUntilTurn pary jest kasowane PRZED bramka limitu (main.ts ~14507-14514); gdy limit zablokuje wojne, wojny nie ma, a karencja pokoju zostaje skasowana. Dispatch: zachowaj rejestr okna ochrony / spojnie obsluz skutki uboczne. Dowod: odczyt kodu; NIE_ZMIERZONO na zywo.
4. warLimitAllows bierze pod uwage tez wojny OBRONCY: wojna wymuszona jest teraz blokowana tez gdy poprzedni wlasciciel ma juz wojne naturalna. Dispatch opisuje tylko limit zdobywcy; przypadek nieprzetestowany.
5. Komunikat/zdarzenie przejecia bez wojny: brak obslugi (tylko console.debug); Operator nie wykazal sprawdzenia, czy istnieje.
UWAGI-DLA-ORKIESTRATORA: wlasne katalogi /tmp posprzatane; node_modules w worktree gra/.
RUNDY: Evaluator 1.
NASTEPNY KROK: Obrona -> Final Control.
DEPLOY-PUSH: NIE WYKONANO
