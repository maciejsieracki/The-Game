STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-IN-AI-BATTLE-WINDOW-BLOCK-IMPL-Q1
GOAL: w oknie ataku AI zapis niedostępny (przycisk i menu), po bitwie działa (Q51=A)
ZMIANY-COMMIT: kandydat 89743f323; baza 269a985da jest przodkiem (merge-base --is-ancestor OK). Zmiany: gra/src/main.ts (+44, predykat isSaveBlockedByAiAttackWindow = aiTurnAwaitingBattle || aiCmdResume != null; bramki w menu pauzy, dialogu zapisu, persistSaveToSlot, doQuickSave, autozapis; saveBlockedNote w 3 oknach), gra/src/ui/preBattle.ts (przycisk Zapisz disabled + notka), gra/tools/save-block-ai-attack-window-test.cjs, gra/tools/savestate-live-r3.cjs, raporty i dowody w runs/. Allowlista zachowana: brak zmian gra/data, formatu zapisu, logiki tury AI, WERSJE.md.
TESTY (własne, surowe wyjście): tsc --noEmit: brak błędów; logic 213/213; tech-tree 20/20; research 33/33; unit-replace 21/21; combat 6/6; unit-power 6 pass 0 fail; save-block-ai-attack-window-test: REAL_FAIL=0 MUTANT_FAIL=0 (8 mutacji czerwonych). Dowody żywe (JSON/PNG operatora i Evaluatora) nie powtarzane przeze mnie.
OCENA ZARZUTOW:
1 (test tylko strukturalny): ODDAL z uwagą. Harness żywy jest teraz w repo (89743f323); test strukturalny kruchy przy refaktorze, ale mutacje działają. Nie blokuje.
2 (niezmierzone: Menu->Zapis, Ctrl+S, 6 tur po zapisie po bitwie, zapis poza oknem A2, tryb domyślny): ODDAL jako NIE_ZMIERZONO. Kod: te ścieżki objęte bramkami wspólnymi (doQuickSave/persistSaveToSlot), a flagi są zerowane po rozstrzygnięciu (main.ts 10561, 43763, 43781, 44123, 46445), więc ryzyko niskie, ale niezmierzone.
3 (autozapis bez ponowienia): ODDAL do decyzji orkiestratora; koszt: jeden autozapis rotacyjny pominięty; bezpieczne.
4 (wyszarzenie liczone przy budowie okna; blokada w turach z bitwą auto): wyszarzenie odrzucone (flaga ustawiana przed otwarciem okna), tryb bez okna NIE_ZMIERZONO.
BLOKADY: brak
RUNDY: 1/5 (FC po rundzie obrony)
NASTĘPNY KROK: integracja orkiestratora (merge, bramki); opcjonalnie osobny temat na pomiary (i)-(iv) i ponowienie autozapisu po rozstrzygnięciu.
UWAGI-DLA-ORKIESTRATORA: relayed request o Q52 (CITYSTATE-INHERIT) dotyczy innego tematu, nie wykonywano.
DEPLOY-PUSH: NIE WYKONANO
