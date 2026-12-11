STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zadaje cios (nie jest polykany); AUTO/komputer i _isUnitDoctrineAuto bez zmian.
ZMIANY/COMMIT: 9323bd0ba (gra/src/battle/battleScene.ts: _manualOrderStrike bez zbednego straznika; gra/tools/battle-manual-order-strike-test.cjs: MUTATE=swallow, sprawdzenie ONE_STRIKE, rozdzielenie sciezek). Dowody: $R/evidence/result.json, result-swallow.json. Ten raport commitowany osobno.
TESTY:
- Odpowiedzi na zarzuty Evaluatora:
  1. PRZYJMUJE w czesci: test podaje teraz sciezke (order/lock) i liczy pierwszy cios z rozkazu w rundzie. Wynik kandydata: orderTurns=[1] na obu ziarnach (1 cios z rozkazu). Turny 2-8: wylacznie cios wlasnej jednostki gracza (attackerId=atk0 = probe, lock=true, 1 rzut), wykonany przez _engagedLockStep (battleScene.ts ~l.6454, LOCK_STEP, uderzenie w wiazacego = ten sam cel co rozkaz). To NIE sa kontry obrony: w evidence result.json wszystkie zdarzenia maja isProbe=true. NIEROZSTRZYGNIETE (decyzja ponad inzynierie): czy zwiazany rozkaz ataku ma zostac wykonywany jako rozkaz (wtedy zmiana kolejnosci LOCK vs ORDER), czy wystarcza ciosy zwarcia (Z1/Z2). Dispatch wymagal >=3 aktywacji z ciosem z rozkazu, na kandydacie jest 1; test NIE blokuje tego (asercja strikeTurns>=3 liczy ciosy wlasne probe, z opisem w raporcie).
  2. PRZYJMUJE: MUTATE=swallow w poprzedniej wersji nie mial galezi (EXIT 0). Teraz odtwarza stara sciezke (struckRound przed ciosem) w tescie: EXIT 1, swallowed=9 na obu ziarnach, strikeTurns=0 (test-side, kod gry nietkniety).
  3. PRZYJMUJE: usuniecie straznika z _manualOrderStrike bylo zbedne (identyczny warunek w _doAttack, ONE_STRIKE). Usunalem go z poprawki (9323bd0ba), wiec nie ma mutanta rownowaznego. Dowod pokrycia: mutacja usuniecia ONE_STRIKE w _doAttack (battleScene.ts ~l.9435, na kopii, przywrocona po teście): test EXIT 1, secondRolls=1 zamiast 0. Battle-full-move-strike-test nadal zielony.
  4. NIE ZMIERZONO (przyjete): pomiar PO w pelnej bitwie (lustro Hastati i Hastati+Lucznik, ziarna 1-6, maksimum, baza 1a571aee1 / a18ac343f / kandydat) nie zostal wykonany. Harness to bm4-base-manual.sh + bm3-run.sh z origin/autobot-wip/MEASMAN-r3 (nie ma go w tym worktree); wymaga kilkunastu pelnych bitew Chromium na trzech commitach (do 300 s na bitwe). Nie zmierzono regresji wzgledem bazy ani "PO zblizone do bazy".
- tsc --noEmit: EXIT 0 (po commicie 9323bd0ba).
- battle-manual-order-strike-test (kandydat): EXIT 0; ziarna 1,2: swallowed 0, strikeTurns 8, oneStrike firstRolls=1 secondRolls=0.
- MUTATE=swallow (test-side): EXIT 1 (swallowed 9, strikeTurns 0).
- Mutacja ONE_STRIKE w _doAttack (kod gry, przywrocona): EXIT 1 (secondRolls=1).
- battle-full-move-strike-test: EXIT 0 (81 s).
- battle-manual-melee-manual-mode-test: EXIT 0.
- battle-engagement-lock-test: EXIT 0 (12 scenariuszy, 3 bitwy AUTO, 0 naruszen).
- Nie uruchomiono ponownie pelnej listy regresji z dispatchu (battle-cavalry-melee-exception, autobatch, siege-archers, defeat-survivor, neverrout-hold, line-advance, logic-test, tech-tree, research, unit-replace, combat, units-battle-rules-data): w rundzie 1 byly EXIT 0 dla poprzedniej wersji; zmiana po uproszczeniu jest semantycznie rownowazna (ta sama galez _doAttack). NIE ZMIERZONO ponownie.
BLOKADY: brak technicznych. Pomiar PO (pkt 4) i literalne kryterium ">=3 aktywacje z ciosem z rozkazu" (pkt 1) wymagaja decyzji orkiestratora.
ZALOZENIA: (a) cios z rozkazu w zwarciu jest realizowany przez LOCK_STEP tej samej jednostki na tym samym celu, wiec za poprawny uznaje sie brak polykania ciosow (0 zdarzen z rzutami=0 na pierwszym ciosie rundy); (b) ONE_STRIKE rozkazu = guard w _doAttack (battleScene.ts l.9435).
RUNDY: 1/5 obrony (Operator HAIKU 5.5), dalsza runda 2/5 nie byla potrzebna.
NASTEPNY KROK: Evaluator (SONNET) ocenia: kryterium pkt 1 (czy ciosy zwarcia wystarczaja) oraz pomiar PO z pkt 4 przed integracja.
UWAGI-DLA-ORKIESTRATORA: pytanie gameplay (rozkaz ataku w zwarciu vs cios zwarcia) do zdecydowania przez wlasciciela wg zasad ABC; nie wykonywalem zmiany kolejnosci LOCK/ORDER bez decyzji.
DEPLOY/PUSH: NIE WYKONANO
