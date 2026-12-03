STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-WAR-LIMIT-REBEL-PROTECTION-RESPECT-LIMIT-Q1
GOAL: Wojna wymuszona z ochrony rebeliantow (triggerRebelProtectionWarConsequence -> ownerDeclareWarOn(force=true)) respektuje limit wojen naturalnych zdobywcy-AI (Q50=B). Gdy limit wyczerpany: brak nowej wojny, miasto nadal przejete, karencja pokoju pary nietknieta.
ZMIANY/COMMIT: baza 63bdc6724 (kandydat Operatora). Commit obrony: patrz pole sha w odpowiedzi orkiestratora (czubek galezi).
  - gra/src/main.ts (ownerDeclareWarOn): bramka limitu przeniesiona PRZED blok `if (force) { peaceUntilTurn: undefined } else if (isPeaceLockedBetween) return`. Logika limitu bez zmian (ta sama warLimitAllowsDeclaration, ten sam warunek !isMe(attackerId)). Efekt: przy blokadzie limitu wojna nie wybucha i peaceUntilTurn pary zostaje.
  - gra/tools/war-limit-rebel-force-live.cjs: harness z asercjami (exit 1 przy niespelnionym kryterium) i scenariuszami WARLIMIT_SCEN = limit | bez_wojny | gracz.
  - Raport: runs/R-WEB-WAR-LIMIT-REBEL-PROTECTION-RESPECT-LIMIT-Q1/30-obrona-claude.md.
  - Brak zmian w gra/data, diplomacy-war-limit.ts, zwyklych deklaracjach wojen, parametrach limitu, WERSJE.md.

ODPOWIEDZI NA ZARZUTY EVALUATORA (f6f30dc39f65f31b511bd077235e017a3e3c0d47):
  1. PRZYJETE (czesciowo). Dopisano zywe scenariusze w harnessie: (a) bez_wojny -> PASS; (b) limit -> PASS; (c) kontrola S2 (zwykle wypowiedzenie drugiej wojny odrzucone) -> PASS; (d) gracz jako zdobywca -> PASS. (e) wojna epoki: NIE_ZMIERZONO (nie dodano osobnego testu; zmiana nie dotyka sciezki epoki, ale tego nie mierzono). Test jednostkowy w czystym module nie siegnie do ownerDeclareWarOn (main.ts jest zalezny od DOM), wiec test zywy jest tu wlasciwym testem.
  2. PRZYJETE. Harness konczy sie kodem 1, gdy kryterium scenariusza nie jest spelnione (`process.exit(result.werdykt.pass ? 0 : 1)`). Mutacja (baza) daje exit 1.
  3. PRZYJETE i naprawione (patrz ZMIANY). Przed poprawka: peaceUntilTurn kasowane przed bramka limitu. Po poprawce: bramka pierwsza, kasowanie dopiero po przejsciu. Uwaga: dla wywolan niewymuszonych kolejnosc bramki limitu wzgledem isPeaceLockedBetween zmienila sie (oba zwracaja void); jedyna roznica to dodatkowy wpis console.debug [war-limit], gdy para jest w pokoju ORAZ limit blokuje. Zachowanie gry bez zmian.
  4. ODRZUCAM z dowodem. Dispatch wymaga, by wojna wymuszona przechodzila TE SAME sprawdzenie co zwykle wypowiedzenie. Zwykla sciezka i wymuszona uzywaja jednej funkcji warLimitAllowsDeclaration -> warLimitPermits, ktora sprawdza zdobywce (attacker) i obroncy (victim) przez warTypesForOwner. Regula obroncy jest czescia czystego modulu diplomacy-war-limit: gra/tools/diplomacy-war-limit-unit-test.cjs linie 71-72 (obronca ma naturalna -> nowa naturalna zabroniona) i 88-90, wynik pass=57 fail=0. Nie ma osobnego testu zywego dla przypadku "obronca ma wojne" (NIE_ZMIERZONO na zywo), ale regula jest ta sama co dla zwyklych deklaracji.
  5. ODRZUCAM z dowodem. Dispatch: komunikat/zdarzenie o przejeciu bez wojny "jesli istnieje". Jedyny sygnal odmowy limitu to console.debug w warLimitAllowsDeclaration (grep: `console.debug(\`[war-limit] tura ...\`)`). Komentarz nad warLimitPermits (gra/src/main.ts) mowi, ze odmowa jest celowo "log konsolowy (bez UI)". Nowego komunikatu dla gracza nie dodano: to decyzja o tresci gry, nie zmiana techniczna. Patrz UWAGI-DLA-ORKIESTRATORA.

TESTY (surowe wyniki, Chromium headless, ?playtest=mapa, vite build do /tmp/rb-warlimit-op/build):
  - npx tsc --noEmit: EXIT 0 (po zmianie main.ts).
  - Zywy harness, poprawka (WARLIMIT_SCEN=limit): exit 0, pass=true; natural_X_po_S1=1, kontrola_S2_para_XA_w_wojnie=false, wojna_zdobywca_A_po_S3=false, natural_zdobywca_po_S3=1, miasto_przejete=true, limit_przekroczony=false.
  - Zywy harness, poprawka (WARLIMIT_SCEN=bez_wojny, kryterium a): exit 0, pass=true; wojna_zdobywca_A_po_S3=true, natural_zdobywca_po_S3=1, miasto_przejete=true.
  - Zywy harness, poprawka (WARLIMIT_SCEN=gracz, kryterium d): exit 0, pass=true; wojna_zdobywca_A_po_S3=true (gracz-A), miasto_przejete=true.
  - CZERWONY NA BAZIE (main.ts z 4aadd3f01, WARLIMIT_SCEN=limit): exit 1, pass=false; natural_zdobywca_po_S3=2, wojna_zdobywca_A_po_S3=true, limit_przekroczony=true. Mutacja = przywrocone obejscie `!force` = stan bazy; czerwien zmierzona.
  - Bramki (exit kod i wynik z surowego wyjscia):
    tools/logic-test.cjs EXIT 0 | LOGIC OK (213/213)
    tools/tech-tree-test.cjs EXIT 0 | 20 pass, 0 fail
    tools/research-test.cjs EXIT 0 | ALL GREEN
    tools/combat-test.cjs EXIT 0 | All sanity checks passed.
    tools/unit-power-test.cjs EXIT 0 | 6 pass, 0 fail
    tools/unit-replace-archer-slinger-test.cjs EXIT 0 | 51 OK, 0 FAIL
    tools/diplomacy-war-limit-unit-test.cjs EXIT 0 | pass=57 fail=0
    tools/diplomacy-war-limit-analyze-test.cjs EXIT 0 | pass=17 fail=0
    tools/war-limit-ai-natural-test.cjs EXIT 0 | PASS 15 / FAIL 0
    tools/war-limit-truce-count-test.cjs EXIT 0 | 19 pass / 0 fail
  - tools/rebel-protection-live-test.cjs: NIE_ZMIERZONO w tej rundzie (poprzedni przebieg Operatora nie zakonczyl sie w limicie czasu, 15 endTurn w swiftshader). Nie uruchamiano ponownie.
  - Scenariusz (e) wojna epoki: NIE_ZMIERZONO.
  - Poziomy trudnosci i suwaki: bramka i harness nie czytaja poziomow; uzyto domyslnych ustawien sandboksa playtest=mapa. Maksimum nieistotne dla tego testu, nie ustawiano. NIE_ZMIERZONO dla poziomow.

BLOKADY: brak blokad technicznych. Otwarte: (e) i rebel-protection-live-test NIE_ZMIERZONO (patrz wyzej).
RUNDY: obrona, runda 1 (po Operatorze 1/5). Ostatni werdykt: n/d. Decyzja wymagana: brak.
NASTEPNY KROK: Evaluator: zweryfikowac diff bramki i nowe scenariusze harnessa (zarzuty 1-3 przyjete, 4-5 odrzucone z dowodem); FC: integracja tylko przez orkiestratora.
UWAGI-DLA-ORKIESTRATORA:
  (1) Znalezisko poza zakresem: brak komunikatu dla gracza przy odmowie limitu wojen (tylko console.debug). Jesli wlasciciel chce widocznego powiadomienia, to pytanie ABC o tresc gry, nie zmiana techniczna.
  (2) Harness domyslnie zapisuje wynik do gra/war-limit-rebel-force-result.json, jesli nie podano WARLIMIT_OUT. Plik nie jest commitowany.
  (3) Install: gra/node_modules w worktree przez npm ci --ignore-scripts (71 pakietow), nie commitowany.
DEPLOY/PUSH: NIE WYKONANO
