STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-REBEL-PROTECTION-RESPECT-LIMIT-Q1
GOAL: Wojna wymuszona z ochrony rebeliantow (triggerRebelProtectionWarConsequence -> ownerDeclareWarOn(force=true)) respektuje limit wojen naturalnych zdobywcy-AI (Q50=B). Gdy limit wyczerpany: brak nowej wojny, miasto nadal przejete.
ZMIANY/COMMIT: gra/src/main.ts (ownerDeclareWarOn: bramka limitu nie jest juz pomijana przy force=true; zmieniony 1 warunek + komentarz); gra/tools/war-limit-rebel-force-live.cjs (harness zywy skopiowany z galezi dispatchow, bez zmian tresci); raport runs/R-WEB-WAR-LIMIT-REBEL-PROTECTION-RESPECT-LIMIT-Q1/10-operator-claude.md. Brak zmian w gra/data, diplomacy-war-limit.ts, zwyklych deklaracjach wojen, parametrach limitu.
  Diff main.ts: `if (!force && !isMe(attackerId) && ...)` -> `if (!isMe(attackerId) && ...)`. Gracz jako zdobywca nadal wylaczony (isMe). force uzywany wylacznie przez triggerRebelProtectionWarConsequence (jedyne wywolanie force=true, main.ts ~14576).
TESTY:
  - Zywy harness tools/war-limit-rebel-force-live.cjs (Chromium headless, ?playtest=mapa, realny vite build):
    BAZA 4aadd3f01: natural_X_po_S1=1, kontrola_S2_para_XA_w_wojnie=false, natural_X_po_wymuszeniu_S3=2, limit_przekroczony=true (CZERWONY). Miasto przejete: ownerId 1001 (zdobywca).
    PO POPRAWCE: natural_X_po_S1=1, kontrola_S2=false, natural_X_po_wymuszeniu_S3=1, limit_przekroczony=false (ZIELONY). Miasto przejete: ownerId 1001.
    Mutacja: stan BAZY to dokladnie przywrocone obejscie `!force`; czerwony wynik zmierzony na bazie. Osobnej mutacji nie wykonano.
  - npx tsc --noEmit: EXIT 0.
  - tools/logic-test.cjs: LOGIC OK (213/213).
  - tools/tech-tree-test.cjs: 20 pass, 0 fail.
  - tools/research-test.cjs: ALL GREEN.
  - tools/combat-test.cjs: All sanity checks passed.
  - tools/unit-power-test.cjs: 6 pass, 0 fail.
  - tools/unit-replace-archer-slinger-test.cjs: 51 OK, 0 FAIL.
  - tools/diplomacy-war-limit-unit-test.cjs: pass=57 fail=0.
  - tools/diplomacy-war-limit-analyze-test.cjs: pass=17 fail=0.
  - tools/war-limit-ai-natural-test.cjs: PASS 15 / FAIL 0.
  - tools/war-limit-truce-count-test.cjs: 19 pass / 0 fail.
  - tools/rebel-protection-live-test.cjs: NIE_ZMIERZONO (niezakonczony). Przebieg przeszedl bootstrap, krok A i 6 asercji kroku B (bunt, rebelState=true, 20 tur), po czym w petli 15 prawdziwych endTurn() przegladarka zostala zamknieta (timeout 500 s / ubicie procesu przeze mnie). Petla przy swiftshader jest zbyt wolna. Nie wiem, czy kryteria 2-7 bylyby zielone.
  - Kryteria (a) wojna bez wojny naturalnej, (d) gracz-zdobywca, (e) wojna epoki: NIE_ZMIERZONO jako osobne testy. Pokryte posrednio tylko scenariuszami S1-S3 harnessa (S2 = kontrola niewymuszona, S3 = wymuszenie przy limicie). Kryteria (a), (d), (e) zakladane bez zmian: warunek isMe i sciezka zwyklych deklaracji niezmienione (ZALOZENIE, nie pomiar).
  - Nie znaleziono osobnych jednostkowych testow ochrony rebeliantow poza rebel-protection-live-test.cjs; nie uruchamiano innych.
  - Poziomy trudnosci/suwaki: bramka i harness nie czytaja poziomow (domyslne ustawienia sandboksa playtest=mapa). Maksimum nieistotne dla tej bramki; nie ustawiano. NIE_ZMIERZONO dla poziomow.
BLOKADY: rebel-protection-live-test.cjs niedokonczony (patrz wyzej). Brak innych blokad.
RUNDY: 1/5 — ostatni werdykt: n/d (Operator). Decyzja wymagana: brak.
NASTEPNY KROK: Evaluator: zweryfikowac diff (1 warunek), powtorzyc harness na bazie i na poprawce, dokonczyc rebel-protection-live-test z dluzszym limitem czasu, ocenic zalozenie dla kryteriow a/d/e.
UWAGI-DLA-ORKIESTRATORA: (1) rebel-protection-live-test (15 endTurn) przy swiftshader przekracza 500 s — rozwazyc dluzszy timeout w bramce. (2) Komentarz nad ownerDeclareWarOn nadal opisuje force jako omijajacy isPeaceLockedBetween i czyszczacy peaceUntilTurn — dalej prawda; dopisano tylko zdanie o limicie.
DEPLOY/PUSH: NIE WYKONANO
