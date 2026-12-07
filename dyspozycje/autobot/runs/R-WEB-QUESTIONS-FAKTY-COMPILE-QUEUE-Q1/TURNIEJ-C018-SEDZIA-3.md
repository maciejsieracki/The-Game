## Pytanie finalne

### R-WEB-NEWGAME-WIZARD-GROWTH-BONUS-DIFFICULTY-DESC-DECISION-Q95

**Czy premia do wzrostu ludności na łatwiejszych poziomach trudności ma zostać w grze i czy gracz ma o niej przeczytać w kreatorze nowej gry?**

**Sytuacja:** Gracz-człowiek dostaje dziś premię do wzrostu ludności zależną od poziomu trudności: na Łatwym premia wynosi dwa, na Normalnym jeden, na Trudnym zero. Komputerowi przeciwnicy tej premii nie dostają. Opis poziomów w kreatorze mówi tylko o kosztach budynków i badań, o premii wzrostu nie ma w nim wzmianki. Koszt jednostek nie zależy od poziomu. Osobne ustawienie „Wzrost ludności" (wolny, normalny, wysoki) to inna sprawa i nie jest tematem tego pytania.

**Cel:** Rozstrzygnąć, czy premia wzrostu ma być częścią poziomu trudności i czy gracz ma o niej wiedzieć, zanim wybierze poziom.

**Dlaczego teraz:** Gracz wybiera poziom przed startem partii i dziś nie wie o tej różnicy, dopóki nie zauważy szybszego wzrostu w trakcie gry. Nie zmierzono, jaki wpływ ma premia na przebieg całej partii (na przykład w sześćdziesięciu turach), więc nie wiadomo, jak dużo ta różnica znaczy dla wyniku.

**Warianty:**

**A. (Rekomendowane) Premia zostaje, a kreator opisuje ją przy każdym poziomie.**
- Co zobaczy gracz: przy Łatwym i Normalnym pojawi się informacja o szybszym wzroście ludności, a przy Trudnym informacja, że takiej premii nie ma. Przebieg gry się nie zmienia.
- Za: gracz wie, co wybiera, i nie jest zaskoczony w trakcie gry.
- Za: zasady gry zostają takie, jakie działają dziś; zmienia się wyłącznie tekst.
- Przeciw: Łatwy nadal rośnie szybciej niż Trudny, więc gracz na wyższym poziomie może to uznać za nierówność.
- Przeciw: opis robi się dłuższy i trzeba go pilnować przy każdej przyszłej zmianie wartości premii.
- Konsekwencja implementacyjna: dopisać informację o premii do opisów poziomów trudności w kreatorze, z wartościami zgodnymi z tym, co gra faktycznie stosuje. Zasady wzrostu ludności bez zmian.
- Konsekwencja testowa: kontrole treści opisów poziomów w kreatorze trzeba będzie dostosować (nie sprawdzano, czy takie kontrole dziś istnieją). Kontrole samego wzrostu ludności bez zmian.

**B. Premia zostaje bez opisu (stan dzisiejszy).**
- Co zobaczy gracz: kreator bez zmian; różnicę we wzroście ludności zauważy dopiero w grze.
- Za: nic nie trzeba zmieniać ani w zasadach, ani w tekstach.
- Za: opisy w kreatorze pozostają krótkie.
- Przeciw: gracz wybiera poziom bez wiedzy o istotnej różnicy we wzroście.
- Przeciw: szybszy wzrost na Łatwym może wyglądać na błąd gry, a nie na świadomą zasadę.
- Konsekwencja implementacyjna: brak zmian.
- Konsekwencja testowa: brak zmian w testach; wpływ premii na całą partię pozostaje niezmierzony.

**C. Premia zostaje usunięta; wzrost ludności jest taki sam na każdym poziomie.**
- Co zobaczy gracz: wzrost ludności jednakowy na Łatwym, Normalnym i Trudnym; poziomy różnią się wyłącznie kosztami budynków i badań. Opis w kreatorze już dziś mówi tylko o kosztach, więc nie wymaga zmiany.
- Za: poziomy są przejrzyste i nie ma ukrytej przewagi.
- Za: nie trzeba niczego dopisywać do opisów w kreatorze.
- Przeciw: Łatwy i Normalny tracą dzisiejszą pomoc w rozwoju ludności.
- Przeciw: zmiana dotknie każdej partii na tych dwóch poziomach, a jej skutku dla przebiegu gry nie zmierzono.
- Konsekwencja implementacyjna: usunąć premię dla gracza-człowieka z reguł wzrostu ludności na poziomach trudności; opis kreatora bez zmian.
- Konsekwencja testowa: zmienią się oczekiwane wartości wzrostu ludności dla Łatwego i Normalnego (jeśli takie kontrole istnieją; nie sprawdzano). Brakuje pomiaru pełnych partii na trzech poziomach do sześćdziesięciu tur, który pokazałby skutek zmiany.

**Rekomendacja: A.** Gracz dowiaduje się o premii przed wyborem poziomu, a zasady gry nie są ruszane. Nie zmierzono, jak duży jest wpływ premii na całą partię, więc zmiana zasad (C) byłaby decyzją podjętą bez danych. B zostawia graczowi wybór poziomu bez informacji o tej różnicy. Jeśli późniejszy pomiar pokaże, że premia jest zbyt silna albo zbyt słaba, opis z A można poprawić razem z wartościami.

Szczegóły: temat R-WEB-NEWGAME-WIZARD-GROWTH-BONUS-DIFFICULTY-DESC-DECISION-Q95; dane `gra/data/population-growth-civ-bonuses.json`, klucz `difficultyBonus`; źródło faktów `dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/FAKTY-4-premia-wzrostu.md`; audyt r5 commit c50096ee5 (`runs/R-WEB-NEWGAME-WIZARD-SETTINGS-WIRING-AUDIT-Q1`); decyzja o kosztach jednostek z 2026-11-19. NIE ZMIERZONO: wpływ premii na pełną partię, różnica gracz kontra komputer przy tym samym poziomie. NIE USTALONO: czy progi wzrostu związane z poziomem działają w pełnej partii.