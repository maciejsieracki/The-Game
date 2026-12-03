STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1
GOAL: komunikaty o pelnym stosie stolicy przy generale (Q48=A), bez zmiany regul zakupu i narodzin.
ZMIANY/COMMIT: kandydat 8ba88dd97ab2f9c1c79329095434052360309f07; `git merge-base --is-ancestor 269a985da 8ba88dd97` = TAK. Diff vs baza (7 plikow, +492/-10): gra/src/game/generals.ts (5 czystych funkcji tekst/decyzja), gra/src/main.ts (oferta: freeSlots/stackWaits/disabledReason, helper toastu, hook removeAt), gra/src/ui/cityPanel.ts (widoczny tekst powodu + stala nota czekania), gra/tools/iron-commander-stack-wait-test.cjs, gra/tools/iron-commander-stack-wait-live-test.cjs, runs/.../10-operator, 30-obrona. Brak zmian w gra/data, WERSJE.md, regulach zakupu (hexHasRoomFor) i narodzin (canSpawnQueuedGeneral/generalMaySpawnForOwner nietkniete).
TESTY (wlasne uruchomienie FC, worktree z npm ci --ignore-scripts, surowe wyjscie):
- tsc --noEmit: EXIT 0
- logic-test: LOGIC OK (213/213); tech-tree: 20 pass/0 fail; research: 33/33; unit-replace: 21/21; combat: 6/6; unit-power: 6 pass/0 fail
- iron-commander-stack-wait-test (statyczny): ALL PASS; generals-limit-invariant-test: ALL PASS
- vite build (--outDir w /tmp) OK; iron-commander-stack-wait-live-test w Chromium: ALL PASS (22) - (i) 4, (ii) 6 asercji + brak bledow (toast, czekanie 3 tur, nota, narodziny po zwolnieniu miejsca, nota znika), (iii) 4, (iv) 4, (v) 3.
- Dowod mutacyjny: main.ts `stackWaitNote: undefined` -> live FAIL "(ii) karta pokazuje staly komunikat o czekaniu" (FAILURES 1/22); po przywroceniu zielone. Zmiana cofnieta (git checkout), worktree czysty.
- Zrzut ii-stos-pelny-general-czeka.png OBEJRZANY (Read): w panelu armii pod karta "Wodz" widoczne dwa teksty o pelnym polu i czekaniu generala; przycisk "Rekrutuj" wyszarzony.
- Poziom max ustawien: era Zelaza 3, Praca 100, zasoby maks., limit generalow 3 (z harnessu); trudnosc/koszty x4 przez formularz: NIE_ZMIERZONO (nie dotyczy logiki komunikatow).
- Test czerwony na bazie: nie uruchamiano osobno (funkcje/hook nie istnieja w bazie); nietautologicznosc pokazuje mutacja.
- Pozostale testy *general*/*recruit* poza wymienionymi: NIE_ZMIERZONO w tej rundzie.
OCENA ZARZUTOW: 1 (brak zwolnienia miejsca) zalatany - live (ii) zwalnia miejsce hookiem removeAt, general sie rodzi, nota znika (zmierzone). 2 (limit 3) zalatany - live (iv). 3 (powod tylko w tooltipie) zalatany - widoczny tekst data-general-disabled-reason, widac na zrzucie. 4 (prog 2 wolnych) zalatany - live (v) stos 498. 5 (duplikacja toastu) zalatany - wspolny helper notifyGeneralPurchaseStackWarning. 6 (brak zrzutow) zalatany - zrzuty zapisane, jeden obejrzany przez FC. Obrona uzasadniona; zadnego zarzutu nie utrzymuje jako FAIL.
UWAGI: (a) Widoczny powod pojawia sie tez przy limicie generalow (szerzej niz dispatch; spojne z istniejaca odmowa). (b) Hook removeAt w main.ts siedzi w bloku __civTest (poza literalna allowlista civ-test-hooks.ts, ale w istniejacym miejscu hakow testowych); bramkowanie ?civTest=1 tego konkretnego hooka: NIE_ZMIERZONO osobno. (c) Na zrzucie oba teksty w karcie sa jednolinijkowe i ucinane wielokropkiem przy waskim panelu; pelny tekst w DOM/title; kosmetyka. (d) Powod blokady i nota czekania pojawiaja sie naraz (500 + general w kolejce) - lekka redundancja.
BLOKADY: brak
RUNDY: FC 1/5
NASTEPNY KROK: integracja orkiestratora (merge 8ba88dd97 + ten raport, sprawdzenie ancestor/diff), deploy na ROBOCZA wymaga osobnej autoryzacji.
DEPLOY/PUSH: NIE WYKONANO
