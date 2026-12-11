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
