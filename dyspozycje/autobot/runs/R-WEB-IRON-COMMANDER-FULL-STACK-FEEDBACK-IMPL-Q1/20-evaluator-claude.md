# 20-evaluator-claude — R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-IMPL-Q1
GOAL: przycisk/komunikaty przy pelnym stosie stolicy (Q48=A), bez zmiany regul zakupu i narodzin.
ZMIANY-COMMIT: oceniany kandydat 8f3a22762 (baza 269a985da). Allowlista: git diff --name-only = raport operatora, gra/src/game/generals.ts, gra/src/main.ts, gra/src/ui/cityPanel.ts, 2 testy gra/tools/iron-commander-stack-wait*. Wszystko w allowliscie; brak gra/data, brak osłabionych testów (tylko 2 nowe pliki), brak zmian reguł (gate narodzin recStackFree<=0 i hexHasRoomFor nietknięte; nowe funkcje używają tego samego stackFreeSlots/armyStackLimit).
TESTY (odtworzone samodzielnie, poziom maks.: era 3, Praca 100, zasoby 1 000 000 jak w harnessie; Trudny/Koszty x4 nie ustawiane — nie wpływają na tekst):
- tsc --noEmit: EXIT 0
- logic 213/213; tech-tree 20/0; research 33/33; combat 6/6; unit-power 6/0; unit-power-sort 13/0; unit-replace 21/21; unit-replace-archer-slinger 51/0; generals-limit-invariant ALL PASS
- iron-commander-stack-wait-test (statyczny): ALL PASS
- iron-commander-stack-wait-live-test (Chromium, bundle vite z kandydata): ALL PASS (12)
- CZERWONY NA BAZIE: main.ts+cityPanel.ts cofnięte do 269a985da, build, ten sam test live: FAILURES 3/12 (przycisk bez powodu, brak toasta, brak komunikatu w karcie). Zielone po zmianie — dowód red/green zmierzony (operator go nie zmierzył).
- WŁASNA MUTACJA: generalBirthWaitsForStack -> `return false && ...`: live FAIL (ii) komunikat w karcie (1/12), statyczny FAIL A1. Przywrócono, drzewo czyste.
BLOKADY: brak.
ZARZUTY (nieblokujące):
1. Brak dowodu scenariusza „po zwolnieniu miejsca generał się rodzi i komunikat znika” (wymagany w dispatchu pkt 3 (ii)); operator zgłosił NIE_ZMIERZONO (brak hooka usuwania jednostek). Znikanie wynika z kodu (stackWaits liczone z freeSlots przy każdym renderze), ale NIE zmierzone na żywo.
2. Brak w teście live scenariusza (iv) limit 3 generałów; pokryte tylko pośrednio przez generals-limit-invariant-test (statyczny) i kolejność disabledReason (limit przed stosem). Nie zmierzono live.
3. Scenariusz (i): dispatch mówił „odmowa z komunikatem”; wdrożenie wyszarza przycisk z tooltipem (title) — powód jest tylko w atrybucie title, nie w widocznym tekście; brak toasta przy pełnym stosie, bo klik jest zablokowany. Zgodne z wyborem operatora (dopuszczony przez dispatch), ale tooltip niewidoczny na ekranach dotykowych.
4. Toast ostrzegawczy uruchamia się przy freeSlots<=1 po zakupie; test live (ii) nie sprawdza progu granicznego (np. 2 wolne -> brak toasta) — jednostkowe A5-A7 pokrywają 1/0/200.
5. Duplikacja logiki toastu w dwóch blokach configureCityPanel (uwaga operatora; poza zakresem).
6. Zrzuty ekranu: test live ich nie zapisuje; dispatch wymagał „zrzuty OBEJRZANE” — brak zrzutów, weryfikacja tylko DOM-em.
UWAGI-DLA-ORKIESTRATORA: zarzuty 1, 2, 6 to luki dowodowe względem dispatchu, nie błędy kodu; decyzja o werdykcie u Final Control.
RUNDY: ocena kandydatu 8f3a22762 (runda 2/5)
NASTĘPNY KROK: Obrona, Final Control
DEPLOY-PUSH: NIE WYKONANO
