STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-CHARIOT-HIT-AND-RUN-EXCEPTION-Q1 (B2c)
GOAL: rydwany w wyjatku "uderz i odskocz" (jak konnica zwarciowa z B2b); strzelanie z dystansu bez zmian.
ZMIANY/COMMIT: ocena kandydata ea1a53a55cc2f53753a29bcb28b41d99a7910a63 vs baza 9e61f2c9f. Allowlista OK: battleScene.ts, 3x tools/battle-*, 10-operator-claude.md (brak gra/data, brak zmian poza zakresem; zmiana kodu gry = 1 linia: isMeleeCavalryExempt rydwan false->true). Testy nie sa oslabione (kontrola rydwanow w tescie wyjatku celowo przeniesiona do wyjatku).
TESTY (wlasne; node_modules podpiete z worktree wf_9db7225a-7c4-1, ten sam package-lock):
- tsc --noEmit: exit 0
- logic 213/213; tech-tree 20/0; research 33/0; combat 6/6; unit-power 6/0
- battle-cavalry-melee-exception-test: OK (7 bitew; cavStrikes=42 cavHops=8 chariotStrikes=28 chariotHops=2)
- battle-cavalry-melee-exception-mutation-test: 5/5 WYKRYTA (w tym CAV_PREDICATE_CHARIOT: chariotHops=0)
- battle-hybrid-salvo-test: OK (3 bitwy)
- battle-skip-equals-auto-resolve-test: 42 ok, 0 fail
- battle-engagement-lock-test: FAIL 5 na kandydacie; OK (12 scenariuszy) na bazie 9e61f2c9f (ten sam test, ta sama maszyna) => regresja kandydata.
- battle-natural-chariot-r5-test: build OK, przebieg konczy sie bez werdyktu PASS/FAIL w logu (errors "Unexpected token '<'" x3, prawdopodobnie zasoby/proxy); NIE ZMIERZONO werdyktu, brak porownania z baza.
- NIE ZMIERZONO: unit-replace, hybrid-salvo-mutation, engagement-lock-mutation (bramka lock czerwona), K6 tabela battle-* baza vs kandydat, K7 pomiar AUTO na maksimum (operator tez nie).
BLOKADY: brak
RUNDY: 1/5
NASTEPNY KROK: Operator r2: naprawa zarzutu 1 (scenariusz S7 'mounted-ranged-locked' + checkMounted) i uzupelnienie K5/K6/K7; potem ponowna ocena.
DEPLOY/PUSH: NIE WYKONANO

ZARZUTY
1. [gra/tools/battle-engagement-lock-entry.ts case 'mounted-ranged-locked' (~l.250-265) + gra/tools/battle-engagement-lock-asserts.cjs checkMounted (l.119-129)] Bramka battle-engagement-lock-test jest CZERWONA na kandydacie (FAIL 5: FxChariotArcher: atak wrecz nie zblokowal / zblokowana strzela / rusza sie / nie bije wrecz / zuzyla pociski), a zielona na bazie. Fixture FxChariotArcher (Rydwan egipski, kat. rydwan) nadal asertuje stare zachowanie (rydwan z lukiem zblokowany, nie odskakuje). Operator zmienil entry (isChariot) tylko w torze bitew AUTO, nie zaktualizowal S7/checkMounted i nie uruchomil tej bramki. Wymagana bramka z dispatchu K5 nie przechodzi. Poprawka: przepisac S7 dla rydwanu (nie zblokowany po ciosie, odskok dozwolony, wg decyzji o strzelaniu) i zostawic kontrole FxCavArcher.
2. [10-operator-claude.md TESTY] Operator nie wykonal K5 (logic, tech-tree, research, unit-replace, combat, unit-power, engagement-lock + mutacje, hybrid-salvo + mutacje, natural-chariot-*), K6 ani K7, a mimo to raport PASS-WITH-NOTES. Zarzut 1 jest bezposrednim skutkiem tego pominiecia.
3. [K7 / zasada testowania] Brak pomiaru AUTO na maksymalnym poziomie ustawien (>=4 ziarna, rydwany vs piechota/lucznicy: wynik, dlugosc, odskoki, zwiazania); operator przyznal, ze maksimum nie ustawiono. Pokrycie wyjatku w tescie = 2 bitwy z rydwanami, chariotHops=2 w sumie (prog >=1) - mutacja wykrywana, ale margines cienki.
4. [uwaga interpretacyjna, nie blokuje] Wyjatek obejmuje takze Rydwan egipski (atak dystansowy 10). Jak "nie zblokowany" laczy sie ze strzelaniem w praktyce (czy po ciosie wrecz moze jeszcze strzelic, czy odskok zuzywa pociski) nie jest opisane ani zmierzone (dispatch K3 wymagal opisu). Do potwierdzenia w FC/przez orkiestratora.
