STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1
GOAL: w trybie recznym rozkaz ataku gracza zadaje cios (nie jest polykany); AUTO/komputer i _isUnitDoctrineAuto bez zmian.
ZMIANY/COMMIT: kandydat 719fb52eb; merge-base --is-ancestor a18ac343f 719fb52eb = TAK. diff --stat a18ac343f..719fb52eb: 7 plikow, +657 (kod gry: tylko gra/src/battle/battleScene.ts +6 w _manualOrderStrike; test gra/tools/battle-manual-order-strike-test.cjs nowy; reszta to runs/<ID>/**). Allowlista zachowana; _isUnitDoctrineAuto i sciezki AUTO nietkniete.
TESTY (wlasne, surowe EXIT na 719fb52eb, poziom maksymalny nie dotyczy: testy sondy 1 na 1):
- tsc --noEmit EXIT 0; logic-test, tech-tree-test, research-test, unit-replace-test, combat-test, units-battle-rules-data-test: EXIT 0 (wszystkie)
- battle-manual-order-strike-test EXIT 0; ten sam test z battleScene.ts z a18ac343f: EXIT 1 (swallowedOrderBlows 9, strikeTurns 0) = CZERWONY na bazie, ZIELONY po poprawce
- battle-full-move-strike-test EXIT 0; battle-manual-melee-manual-mode-test EXIT 0; battle-engagement-lock-test EXIT 0 (12 scen., 3 bitwy AUTO, 0 naruszen)
- NIE URUCHOMIONO: battle-cavalry-melee-exception, autobatch-engaged-target-priority, siege-archers, defeat-survivor-retreat-browser, neverrout-hold, line-advance-uniform, vite build (zmiana lokalna do jednej galezi _manualOrderStrike przy aktywnym _fullMoveRuleActive; ryzyko niskie, ale NIE ZMIERZONO)
OCENA ZARZUTOW:
1. (test nie dowodzi >=3 ciosow z rozkazu) SLUSZNY w czesci, ODDAL: na kandydacie 1 cios z rozkazu, tury 2-8 to LOCK_STEP tej samej jednostki w tego samego wiazacego. Literalne kryterium dispatchu niespelnione; test dowodzi braku polykania i ONE_STRIKE, nie wielokrotnych ciosow z rozkazu. Czy rozkaz ma wygrywac z blokada wzwarcia to decyzja gameplay (ABC), nie inzynierska.
2. (MUTATE=swallow) NAPRAWIONY: obecnie EXIT 1.
3. (guard bez pokrycia) ROZSTRZYGNIETY: guard byl zbedny i usuniety; ONE_STRIKE w _doAttack ma pokrycie (obrona: mutacja => EXIT 1; nie powtarzalem tej mutacji).
4. (brak pomiaru PO) SLUSZNY, NIE ZMIERZONO. Przyczyna regresji wzgledem 1a571aee1 NIEROZSTRZYGNIETA: w sondzie baza ma ten sam blad, wiec poprawka usuwa realny, udowodniony blad polykania, ale NIE jest dowiedzione, ze przywraca wyniki bazy (4/12) w pelnej bitwie.
BLOKADY: brak technicznych. Warunek przed deployem: pomiar PO w pelnych bitwach recznych (lustro Hastati, Hastati+Lucznik, ziarna 1-6, poziom maksymalny: predkosc idx 9, trudnosc x1,05) baza 1a571aee1 vs a18ac343f vs kandydat; oraz niewykonane regresje wyzej.
RUNDY: FC 1/5 (obrona 1/5)
NASTEPNY KROK: orkiestrator: integracja dopuszczalna jako poprawka niskiego ryzyka, ale READY_FOR_DEPLOY dopiero po pomiarze PO i pozostalych regresjach; pytanie ABC o pierwszenstwo rozkaz vs blokada wzwarcia.
UWAGI-DLA-ORKIESTRATORA: pytanie gameplay jw.; harness MEASMAN-r3 poza worktree.
DEPLOY/PUSH: NIE WYKONANO
