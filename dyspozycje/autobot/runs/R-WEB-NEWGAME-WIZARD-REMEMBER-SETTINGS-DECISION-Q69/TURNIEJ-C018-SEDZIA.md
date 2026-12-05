## Naruszenia

**PROJEKT 1**
- Sprzeczność z faktami: wariant C ma zarzut "porównanie z AI może być zaburzone bez wiedzy gracza". FAKTY mówią, że wspólne ustawienie dotyczy gracza i innych cywilizacji, więc nie ma podstaw, by twierdzić, że porównanie jest zaburzone. Sekcja "Dlaczego teraz" ("wolniejsze tempo mogło zmniejszać rozwój gracza względem AI") buduje na tym samym założeniu.
- Przesadna pewność: rekomendacja pisze, że C "nie usuwa przyczyny zgłoszenia". FAKTY podają to tylko jako możliwe źródło wrażenia i zaznaczają, że stan przeglądarki właściciela NIE został sprawdzony.
- Wariant A: "nic nie zmienia się bez wiedzy gracza" jest sformułowane zbyt mocno. Ten sam wariant przyznaje w "Przeciw", że gracz może przeoczyć oznaczenie.
- Wariant A: oznaczanie "ustawień różniących się od domyślnych" jest szersze niż FAKTY. Tam chodzi o ustawienia zmieniające tempo gry.
- Wariant B: dwa zarzuty "Przeciw" znaczą w praktyce to samo (trzeba wybierać od nowa, wybór nie wraca). Nie ma zarzutu o dotychczasowych graczach, którzy po zmianie stracą zapamiętane ustawienia zaawansowane.
- Wariant B: zaleta "kreator nie wymaga objaśnień o pamięci" nie wynika z FAKTY.
- Styl: pytanie mówi o właścicielu w trzeciej osobie ("Właściciel zgłosił"), a czyta je sam właściciel.
- Nazwy plików, testów i funkcji są tylko w linii "Szczegóły". Nie ma szacunków czasu pracy. Wariant rekomendowany stoi pierwszy.

**PROJEKT 2**
- Nazwy plików poza linią "Szczegóły": w opisach implementacji A i B stoi "(gra/src/ui/newGameFlow.ts)". To bezpośrednie naruszenie zasady 1. Dodatkowo w "Konsekwencja implementacyjna" pojawiają się "zapis i odczyt ustawień kreatora" w żargonie bliskim mechanizmowi.
- Wariant A: zarzut "trzeba sprawdzić, jak wygląda po zmianie (nie zmierzono)" jest uwagą o pracy, a nie skutkiem dla gracza.
- Wariant A: zaleta "decyzja o zachowaniu ustawień zostaje po stronie gracza" powtarza pierwszą zaletę.
- Wariant A: "ustawienia inne niż domyślne" są szersze niż FAKTY, które mówią o ustawieniach zmieniających tempo.
- Wariant C: zalety "brak pracy nad kreatorem" i "brak zmian, do których gracze mogliby się przyzwyczajać" to argumenty wykonawcze lub mało czytelne dla gracza.
- Wariant C: "zgłoszenie gracza nie zostaje rozwiązane" zakłada, że wariant naprawia zgłoszenie. To niesprawdzone.
- Błąd językowy: "inni cywilizacje".
- Zgodność z faktami: dobrze hedguje ("Nie sprawdzono, czy tak jest u tego gracza", "nie zmierzono"). Nie twierdzi, że problem odtworzono. Nie ma szacunków czasu. W sekcji "Dlaczego teraz" jest za mało konkretu. Wariant rekomendowany stoi pierwszy.
- Żaden z projektów nie mówi wprost, że ustawienie tempa działa tak samo na gracza i na inne cywilizacje (FAKTY).

Zwyciezca: SYNTEZA (podstawa: PROJEKT 1, bo ma lepsze Za i Przeciw oraz czystszy język. Z PROJEKTU 2 bierzemy ostrożne ujęcie zgłoszenia. Poprawiamy sprzeczność z FAKTY dotyczącą porównania z innymi cywilizacjami i dodajemy zarzut o dotychczasowych graczach w B.)

## Pytanie finalne

**Pytanie do właściciela: R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-DECISION-Q69**

**Sytuacja w grze:** Ekran nowej gry zapamiętuje wszystko, co wybrałeś w poprzedniej grze: epokę, cywilizację, ustawienia podstawowe i ustawienia świata, w tym tempo wzrostu ludności, poziom barbarzyńców i gęstość świata. Przy następnej grze pokazuje te wybory jako domyślne i nie mówi, że pochodzą z poprzedniej gry. Dla świeżej instalacji domyślne tempo wzrostu ludności to „Normalny” (×1,0). Jeśli jednak ktoś kiedyś wybrał „Wolny” (×0,5), następna gra też zacznie się na „Wolnym” i można tego nie zauważyć. To samo tempo działa jednakowo na Ciebie i na inne cywilizacje. Wczytanie zapisanej gry nie jest tym dotknięte, bo tam wartości biorą się z zapisu.

**Cel:** Zawsze wiesz, na jakich ustawieniach zaczynasz grę, i możesz jednym ruchem wrócić do ustawień standardowych.

**Dlaczego teraz:** 4 grudnia zgłosiłeś, że tempo ×0,5 znacząco zmniejsza rozwój i że inne cywilizacje rozwijają się szybciej. Możliwe, że część tego wrażenia wzięła się z ustawienia przeniesionego z poprzedniej gry. Nie sprawdzono, czy tak było w Twojej przeglądarce. Nie rozstrzygnięto też, czy samo to ustawienie tłumaczy różnicę w rozwoju względem innych cywilizacji. Decyzja określa, co zobaczysz na ekranie nowej gry przy każdej kolejnej grze.

**A (Rekomendowane): Zostawić pamiętanie wszystkich ustawień, ale pokazać, że pochodzą z poprzedniej gry, i dodać przycisk „Przywróć domyślne”.**
- Co zobaczy gracz: na ekranie nowej gry pojawia się napis „Ustawienia z ostatniej gry” i przycisk „Przywróć domyślne”. Ustawienia inne niż standardowe, zwłaszcza te zmieniające tempo gry (np. Wzrost ludności: Wolny), są wyraźnie oznaczone.
- Za: nie musisz od nowa wybierać tych samych ustawień, jeśli grasz stale tak samo.
- Za: tempo, którego nie pamiętasz, staje się widoczne przed startem gry.
- Za: powrót do standardu to jedno kliknięcie.
- Przeciw: ekran dostaje dodatkowy napis, oznaczenia i przycisk. Jak będzie wyglądał, nie zmierzono (do zaprojektowania przy wdrożeniu).
- Przeciw: kto nie przeczyta napisu i oznaczeń, nadal może przeoczyć wolne tempo i zagrać na nim.
- Konsekwencja implementacyjna: zmiana tylko ekranu nowej gry (napis, oznaczenia zmienionych ustawień, przycisk powrotu do standardu). Sposób zapamiętywania ustawień w przeglądarce zostaje bez zmian.
- Konsekwencja testowa: dotychczasowe testy zapamiętywania ustawień powinny zostać, bo to się nie zmienia. Dochodzą testy napisu, oznaczeń i przycisku.

**B: Nie pamiętać ustawień zaawansowanych świata.**
- Co zobaczy gracz: każda nowa gra zaczyna od standardowego tempa wzrostu ludności, standardowych barbarzyńców i standardowej gęstości świata. Zapamiętane zostają tylko cywilizacja, epoka i ustawienia podstawowe.
- Za: wolne tempo z poprzedniej gry nie może przypadkiem wejść do nowej.
- Za: nic nie dziedziczy się w tle, więc nie trzeba niczego oznaczać ani resetować.
- Przeciw: kto stale gra na tych samych ustawieniach świata, musi je wybierać przy każdej grze od nowa.
- Przeciw: gracze, którzy już mają zapamiętane takie ustawienia, po zmianie zobaczą, że ich wybory zaawansowane nie wracają.
- Konsekwencja implementacyjna: zmienić zapamiętywanie, by obejmowało tylko część ustawień, oraz sposób czytania starszych zapamiętanych ustawień, by pomijał te zaawansowane. Zmiany dotyczą ekranu nowej gry i zapisu w przeglądarce.
- Konsekwencja testowa: testy zapamiętywania i odczytu ustawień kreatora trzeba zmienić tak, by sprawdzały, że ustawienia zaawansowane nie wracają. Dochodzi test czytania starszych zapamiętanych ustawień.

**C: Zostawić bez zmian.**
- Co zobaczy gracz: to, co dziś. Ustawienia z poprzedniej gry wracają bez żadnej informacji, w tym ewentualne wolne tempo.
- Za: pełna wygoda zapamiętywania wszystkich wyborów.
- Za: ekran nowej gry się nie zmienia, więc nikt nie musi się do niczego przyzwyczajać.
- Przeciw: można dalej zacząć grę na wolnym tempie, nie wiedząc, że wróciło z poprzedniej gry.
- Przeciw: gracz nie ma sygnału, że jego dawny wybór wróci, i nie ma przycisku, który cofa do standardu.
- Konsekwencja implementacyjna: brak zmian w grze.
- Konsekwencja testowa: brak zmian w testach.

**Rekomendacja: A.** Zachowuje wygodę graczy, którzy grają stale na tych samych ustawieniach, i sprawia, że wolne tempo z poprzedniej gry nie startuje po cichu: widać je i można je cofnąć jednym kliknięciem. B odbiera wygodę tym graczom, a C zostawia możliwość startu na tempie, którego gracz nie pamięta. Nie wiadomo, ilu graczy zmienia ustawienia zaawansowane, ani czy to ustawienie wyjaśnia Twoje wrażenie, bo stanu przeglądarki nie sprawdzono.

**Nie zmierzono:** ilu graczy zmienia ustawienia zaawansowane; jak będzie wyglądał ekran nowej gry po zmianie; jaki stan zapamiętanych ustawień miała Twoja przeglądarka.

Szczegóły: ID R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-DECISION-Q69; plik gra/src/ui/newGameFlow.ts (zapis ok. wiersza 325, odczyt ok. wiersza 451, wywołania ok. 1928, 2522, 2541); klucz zapisu civ-new-game-prefs-v1 z migracją starszych wersji; źródła faktów: dyspozycje/autobot/runs/R-WEB-NEWGAME-WIZARD-REMEMBER-SETTINGS-DECISION-Q69/FAKTY.md oraz runs/R-WEB-POPULATION-GROWTH-PACE-PLAYER-VS-AI-VERIFY-Q1.