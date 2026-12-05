## Naruszenia

**PROJEKT 1**
- Przesada pewności: "wyraźnie mniej / wyraźnie więcej pustyni" w wariancie A. FAKTY.md nie mierzy wielkości efektu po naprawie, a wygląd map po wariancie A jest nieznany.
- Przesada pewności: "Każdy gracz, który go przesunie, widzi tę samą mapę co przy położeniu Normalnie". Pomiar dotyczy tylko liczby pól pustyni, a nie całej mapy.
- Wymyślony szczegół: "usunięcie suwaka... z zapisywanych ustawień gry". FAKTY.md nic nie mówi o zapisywanych ustawieniach.
- Żargon o mechanizmie w opisie sytuacji: "pasy klimatyczne", "wstępny etap tworzenia mapy". Do poprawienia na język gracza.
- Nie twierdzi, że problem zgłoszony przez właściciela został odtworzony.
- Liczby (504/503/503, 1053/1050/1052) i zastrzeżenia (nie zmierzono) są zgodne z FAKTY.md.
- Struktura jest poprawna: każdy wariant ma co najmniej 2 za i 2 przeciw, wariant A stoi pierwszy z dopiskiem, a czasu pracy nie szacuje.

**PROJEKT 2**
- Przesada pewności: "Dziś żadne z nich nie zmienia mapy". Zmierzono tylko ilość pustyni, a na pojedynczych mapach różnica wynosi 0–2 pola.
- Przesada pewności: "Gracze, którzy zostawią Normalnie, nie zauważą zmiany" oraz "nie zmienia map graczy, którzy zostawią Normalnie". FAKTY.md mówi, że to wymaga potwierdzenia pomiarem.
- Przesada pewności: "wyraźnie mniej / wyraźnie więcej". Wielkość efektu nie jest zmierzona.
- Przesada pewności: "asercja... przejdzie po zmianie". To obietnica niezmierzonego wyniku.
- Żargon w opisie wariantu: "czerwona asercja" w wariancie C (Przeciw) i "asercja" w opisach skutków.
- Meta-uwagi o procesie: "od tej decyzji zależy, czy kolejne prace nad mapami mają naprawiać suwak, czy go usuwać" oraz "kolejne prace nad mapami będą ją dźwigać".
- "Decyzja może zostać odłożona" jako zaleta wariantu C jest meta-uwagą o procesie.
- Pominięte: izolacja pomiaru (identyczne liczby, gdy zmienia się tylko suwak), czyli mocny dowód z FAKTY.md.
- Zalety: lepsze zastrzeżenie w rekomendacji i brak wymyślonych faktów o zapisie ustawień.

Zwyciezca: SYNTEZA (podstawa: Projekt 1, bo ostrożniej formułuje warunki testowe, z poprawkami z obu list)

## Pytanie finalne

# R-WEB-MAP-DESERT-SLIDER-DEAD-DECISION-Q65

**Sytuacja:** W kreatorze nowej gry, w ustawieniach zaawansowanych świata, jest suwak „Pustynia” z trzema położeniami: Mało, Normalnie, Dużo. Pomiar pokazał, że przesunięcie go nie zmienia ilości pustyni na mapie. Sprawdzono pięć różnych losowych map w rozmiarze Mały i pięć w rozmiarze Standardowy, każdą przy trzech położeniach suwaka.
- Na małych mapach pustyni jest łącznie około 500 pól, niezależnie od położenia suwaka.
- Na standardowych mapach jest łącznie około 1050 pól, również niezależnie od położenia.
- Gdy zmieniano tylko ten suwak, ilość pustyni na każdej z map była dokładnie taka sama przy wszystkich trzech położeniach.

Przyczyna jest taka, że suwak działa tylko na pierwszy etap tworzenia mapy. Potem gra układa strefy klimatyczne, które w strefie pustynnej ustawiają pustynię według stałego wzoru, więc zostaje tylko położenie tej strefy.

**Cel:** Ustalić, co ma robić suwak Pustynia: realnie zmieniać ilość pustyni, zniknąć z kreatora czy zostać bez zmian.

**Dlaczego teraz:** Opcja jest widoczna dla każdego, kto zakłada nową grę, i obiecuje wybór, którego gra nie daje. Od odpowiedzi zależy, czy suwak ma zacząć działać, czy zniknąć.

**Wariant A (Rekomendowane): suwak zacznie realnie zmieniać ilość pustyni.** Mało ma dawać mniej pustyni niż Normalnie, a Dużo więcej niż Normalnie. Wygląd Normalnie ma zostać taki jak dziś, ale to wymaga potwierdzenia pomiarem.
- Co zobaczy gracz: przy Mało mapa ma mniej pustyni, a przy Dużo więcej. Jak duża będzie ta różnica, nie zmierzono.
- Za: kreator dotrzymuje tego, co obiecuje, a gracz ma realny wpływ na wygląd świata.
- Za: żadna opcja nie znika z kreatora.
- Przeciw: mapy graczy, którzy ustawią pustynię inaczej niż Normalnie, będą wyglądały inaczej niż dziś.
- Przeciw: wpływ na równowagę gry (pustynia a zasoby i ruch) nie został zmierzony. Wyglądu map po zmianie nie sprawdzono w przeglądarce.
- Przeciw: trzeba powtórzyć pomiar na kilku mapach i rozmiarach. Bardzo duże rozmiary (Duży, Ogromny, Super Huge) w ogóle nie były mierzone.
- Konsekwencja implementacyjna: zmiana sposobu tworzenia mapy w miejscu, gdzie strefy klimatyczne dziś wymuszają wygląd pustyni, tak by ustawienie gracza miało wpływ na wynik. Kreator pozostaje bez zmian. Czasu pracy FAKTY nie podają.
- Konsekwencja testowa: dziś niezaliczone sprawdzenie ilości pustyni w ustawieniach świata powinno zacząć przechodzić, jeśli suwak zadziała. Trzeba dodać pomiar, czy Mało daje mniej pustyni niż Normalnie, a Normalnie mniej niż Dużo, na kilku mapach i rozmiarach.

**Wariant B: usunąć suwak Pustynia z kreatora.** Mapy zostają takie jak dziś u wszystkich graczy.
- Co zobaczy gracz: o jedną opcję mniej w ustawieniach zaawansowanych świata. Mapy bez zmian.
- Za: gra przestaje obiecywać wybór, którego nie ma.
- Za: wygląd map nie zmienia się u nikogo, a to najtańsze rozwiązanie.
- Przeciw: gracz nie może wybrać więcej ani mniej pustyni, nawet jeśli dziś ta opcja nic nie daje.
- Przeciw: ilość pustyni zostaje zawsze taka sama, bez wpływu gracza.
- Konsekwencja implementacyjna: usunięcie suwaka z kreatora. Sposób tworzenia mapy bez zmian.
- Konsekwencja testowa: dziś niezaliczone sprawdzenie ilości pustyni zostaje usunięte lub przepisane. Pozostałe sprawdzenia map bez zmian.

**Wariant C: zostawić jak jest.** Suwak nadal nie działa.
- Co zobaczy gracz: ten sam kreator, opcja bez efektu.
- Za: nic się nie zmienia w grze i nie trzeba nic pisać.
- Za: żadna mapa ani ustawienie nie zmienia wyglądu.
- Przeciw: gracz dalej widzi opcję, która obiecuje efekt, a go nie ma.
- Przeciw: rozbieżność między tym, co pokazuje kreator, a tym, co robi gra, zostaje.
- Konsekwencja implementacyjna: brak zmian.
- Konsekwencja testowa: dziś niezaliczone sprawdzenie ilości pustyni zostaje niezaliczone.

**Rekomendacja: wariant A.** Kreator oferuje wybór ilości pustyni, a pomiar pokazuje, że ten wybór nic nie zmienia. Naprawa przywraca to, co pokazuje kreator. Wariant B jest tańszy i nie ryzykuje zmiany map, ale zabiera opcję zamiast ją naprawić. Zastrzeżenie: wpływ na równowagę gry i wygląd map po naprawie nie został zmierzony, a rozmiary Duży, Ogromny i Super Huge nie były badane. Wybierz B, jeśli gęstość pustyni w ogóle nie powinna być wyborem gracza.

Szczegóły: pomiar z tematu R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1; refs/keep/WORLDDENSITY-r1-cand = f17070d5acae335d2e273139f7963f608af1aded; raport kontrolny 630142e47aa4eac20a6357a4bd46527dc2f75633; wyłączenie nadpisywania pustyni przez strefy klimatyczne przywraca działanie suwaka; źródło faktów: dyspozycje/autobot/runs/R-WEB-MAP-DESERT-SLIDER-DEAD-DECISION-Q65/FAKTY.md.