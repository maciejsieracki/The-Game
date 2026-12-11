# Przyczyna: rozkaz ataku gracza w reczniej bitwie nie zadaje ciosu (R-WEB-BATTLE-MANUAL-ORDER-STRIKE-SWALLOWED-FIX-Q1)

Mechanizm (gra/src/battle/battleScene.ts, stan a18ac343f; numery po zmianie z tego commita ok.):
- `_manualOrderStrike` ustawial `ru.struckRound = this.roundNo` PRZED wywolaniem `_doAttack`.
- `_doAttack` przy aktywnym `_fullMoveRuleActive` sprawdza `attacker.struckRound === this.roundNo` (ONE_STRIKE) i konczy bez ciosu.
- `_fullMoveRuleActive` zwraca true dla jednostki gracza w trybie recznym, jesli `_isUnitDoctrineAuto` zwraca true. Dla jednostki bez grupy i bez `unitDoctrine` `_getEffectiveDoctrine` daje 'steady', wiec `_isUnitDoctrineAuto` = true, a regula jest aktywna.
- Skutek: kazdy cios z rozkazu, wydany po zatrzasku wzwarcia (`_meleeLatched`), jest polykany.

Pomiar (harness gra/tools/battle-manual-order-strike-test.cjs, Chromium, tryb reczny, atakujacy bez grupy, zatrzask ustawiony, 8 aktywacji z rozkazem ataku, ziarna 1 i 2):
- a18ac343f (kandydat): 8/8 ciosow z rozkazu polknietych (0 rzutow), 0 tur z ciosem. CZERWONY.
- 1a571aee1 (baza ROBOCZEJ): ten sam wynik 8/8 polknietych, 0 tur z ciosem. CZERWONY.
- Po poprawce (7c48e3a4b): 1 cios z rozkazu w turze 1 (2 rzuty), potem kontry blokady wzwarcia w turach 2–8 (1 rzut na ture). Zielony na obu ziarnach.

Wniosek dotyczacy regresji: w TYM harnessie baza 1a571aee1 ma ten sam blad, wiec NIE POTWIERDZONO, ze blad wprowadzil konkretny commit po 1a571aee1. Pierwotne wprowadzenie pre-markera: a52a198c0 (R-WEB-BATTLE-MANUAL-ORDERS-FULL-MOVE-STRIKE-AT-END-Q1), obecne w obu galeziach. Dispatch podawal 4/12 wygranych na bazie; tego nie odtworzono (mozliwa roznica to pelna bitwa z grupami i doktrynami, nie probe 1 na 1). NIEROZSTRZYGNIETE: dlaczego w pelnej bitwie baza czasem zadaje cios z rozkazu.

Poprawka: `_manualOrderStrike` przy aktywnej regule pelnego ruchu nie ustawia znacznika przed `_doAttack` (ONE_STRIKE sprawdza sie dopiero po zdjeciu `struckRound` przez wlasny cios); zachowano zakaz drugiego ciosu w tej samej rundzie. Poza ta sciezka zachowanie bez zmian. `_isUnitDoctrineAuto` i reguly AUTO/komputera nietkniete.

## Aktualizacja r3 (Operator HAIKU 5.5)

Pomiar pelnych bitew (ten sam harness, limit 30 tur, poziom maksymalny, 12 bitew na wersje): baza 1a571aee1 4/12 (137 ciosow), a18ac343f 0/12 (39 ciosow), kandydat 719fb52eb 5/12 (140 ciosow). Tabela: evidence/tabela-3-wersje-r3.json.

Mechanizm (zmierzony w probie 1 na 1 i w pelnej bitwie): w a18ac343f `_manualOrderStrike` (battleScene.ts l.~19793 przed poprawka) ustawia `ru.struckRound = this.roundNo` PRZED `_doAttack`. `_doAttack` (l.~9435, ONE_STRIKE przy `_fullMoveRuleActive`) widzi wlasny znacznik i konczy bez ciosu: cios z rozkazu jest polykany. Poprawka w 5b208ef3f: `_manualOrderStrike` przy `_fullMoveRuleActive` nie ustawia znacznika (cios ustawia `_doAttack`), reszta bez zmian.

Porownanie 1a571aee1 vs a18ac343f (ustalone diffem, bez zmian): `_fullMoveRuleActive` (l.9329 / l.9516), `_isUnitDoctrineAuto` (identyczne cialo), `_manualOrderStrike` (ustawia znacznik przed `_doAttack` w obu). Zmienione w miedzyczasie: wprowadzenie wlasnego znacznika zwarcia (41c6783c2, `_engagedLockStep`), reguła pelnego ruchu (16a640023). Ktory commit doprowadzil do tego, ze baza nie polyka ciosow w pelnej bitwie, NIE ROZSTRZYGNIETE; `git log -S` na struckRound / _fullMoveRuleActive / ONE_STRIKE w zakresie 1a571aee1..a18ac343f wskazuje 3afdb2413, 41c6783c2, bbaea1f38, 16a640023, 4e396efb6 (bez rozstrzygniecia, ktory zmienil zachowanie w pelnej bitwie).

Wniosek: nie jest potrzebne znac commit, aby uznac poprawke za zgodna z GOAL: na pomiarze pelnych bitew kandydat jest zblizony do bazy (5/12 vs 4/12). Kryterium >=3 aktywacji z ciosem z rozkazu nie jest spelnione (1-2); decyzja wlasciciela wariant A/B w 10-operator-claude.md sekcja 4.
