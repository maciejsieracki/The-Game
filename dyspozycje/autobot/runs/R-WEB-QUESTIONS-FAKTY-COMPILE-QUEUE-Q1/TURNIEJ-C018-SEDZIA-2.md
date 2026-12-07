## Pytanie finalne

### R-WEB-NEWGAME-WIZARD-MAP-QUALITY-AND-SEED-DECISION-Q96

**Pytanie:** Czy w kreatorze nowej gry ma być wybór jakości mapy oraz pole numeru świata, dzięki któremu gracz może wrócić do tej samej mapy?

**Sytuacja:** Dziś jakość mapy (niska, średnia, wysoka) zmienia tylko wygląd. Przy tym samym numerze świat wychodzi identyczny przy każdej z trzech jakości. W kreatorze nie ma pola na numer świata, więc każdy start daje losowy świat. Od ostatniej zmiany ten sam numer ma dawać tę samą mapę. Nie sprawdzono jeszcze w przeglądarce, czy kilka startów z rzędu z tym samym numerem daje za każdym razem tę samą mapę. Nie wiadomo też, czy gracze chcą mieć pole numeru w kreatorze.

**Cel:** Ustalić, co gracz widzi w kreatorze przy wyborze mapy i czy może sam zdecydować, do której mapy wraca.

**Dlaczego teraz:** Powtarzalność map jest już wdrożona w grze, więc kolejnym krokiem jest decyzja, co z tego widać na ekranie startu. Dopóki w kreatorze nie ma pola numeru, gracz nie ma w kreatorze sposobu, by świadomie wrócić do tej samej mapy.

**A. Wygląd zostaje, a w kreatorze pojawia się pole numeru świata (Rekomendowane).**
- Co zobaczy gracz: obok wyboru jakości pole z numerem świata. Wpisany numer ma dawać tę samą mapę. Jeśli gracz nic nie wpisze, start nadal daje losowy świat, jak dziś. Jakość nadal zmienia tylko wygląd.
- Za: gracz może wrócić do mapy, która mu się spodobała, i podać jej numer innemu graczowi.
- Za: z dzisiejszego kreatora nic nie znika, a wybór wyglądu zostaje taki, jaki gracz już zna.
- Przeciw: kreator ma jedno pole więcej, co może zmylić nowego gracza.
- Przeciw: jakość nadal nie zmienia świata, więc gracz, który oczekuje innej mapy przy wyższej jakości, może być zawiedziony.
- Konsekwencja implementacyjna: dodać pole numeru do ekranu kreatora i przekazać wpisany numer do tworzenia świata. Samo tworzenie świata nie wymaga zmian, bo powtarzalność jest już wdrożona. Ustawienie jakości zostaje bez zmian.
- Konsekwencja testowa: nowe sprawdzenia, że wpisany numer daje tę samą mapę przy kilku startach z rzędu, że puste pole daje losowy świat oraz że jakość nie zmienia świata. Kilka startów z rzędu w przeglądarce nie zostało dotąd zmierzone.

**B. Wygląd znika z kreatora, zostaje domyślny.**
- Co zobaczy gracz: kreator bez wyboru jakości. Mapa zawsze ma ten sam wygląd. Pola numeru nadal nie ma, a każdy start daje losowy świat.
- Za: prostszy kreator i mniej ustawień, które mogą mylić.
- Za: nie ma ustawienia, które dziś niczego nie zmienia w samym świecie.
- Przeciw: gracz traci wybór wyglądu, który dziś istnieje.
- Przeciw: gracz nadal nie może wrócić do tej samej mapy, mimo że powtarzalność jest już w grze.
- Konsekwencja implementacyjna: usunąć wybór jakości z ekranu kreatora i ustawić wygląd domyślny. Pole numeru nie jest dodawane.
- Konsekwencja testowa: usunąć sprawdzenia wyboru jakości w kreatorze i dodać sprawdzenie, że start działa z domyślnym wyglądem.

**C. Jakość zaczyna zmieniać sam świat.**
- Co zobaczy gracz: przy wysokiej jakości mapa ma więcej drobnych szczegółów terenu i jest inna niż przy niskiej, nawet dla tego samego numeru.
- Za: wybór jakości ma realny skutek w rozgrywce, a nie tylko w wyglądzie.
- Za: gracz, który chce bogatszej mapy, dostaje ją wprost.
- Przeciw: ten sam numer daje różne mapy przy różnych jakościach. Powtarzalność wciąż działa przy stałej jakości, ale gracz musi pamiętać i numer, i jakość.
- Przeciw: nie zmierzono, o ile wydłuży się tworzenie świata przy wysokiej jakości, więc nie wiadomo, czy start będzie wyraźnie wolniejszy.
- Konsekwencja implementacyjna: zmienić tworzenie świata tak, by jakość wpływała na gęstość szczegółów terenu, i przekazywać jakość do tworzenia świata razem z numerem.
- Konsekwencja testowa: zmienić oczekiwanie, że ten sam numer przy różnych jakościach daje tę samą mapę. Dodać pomiary czasu startu przy wysokiej jakości, których dziś nie ma.

**Rekomendacja: A.** Daje graczowi powrót do wybranej mapy i zostawia wszystko, co dziś jest w kreatorze. Wykorzystuje powtarzalność już wdrożoną w grze. B odbiera istniejący wybór wyglądu i nie daje nic w zamian. C osłabia zgodność map między jakościami i opiera się na czasie tworzenia świata, którego nie zmierzono. Przed udostępnieniem pola numeru warto potwierdzić w przeglądarce, że kilka startów z rzędu daje tę samą mapę. Tego dotąd nie zmierzono.

Szczegóły: źródło faktów to runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/FAKTY-5-jakosc-mapy-ziarno.md. Powtarzalność map wdrożono w FALI 969 (decyzja Q59=A). Zdanie w FAKTY o poprawce niewdrożonej jest nieaktualne. Nie zmierzono: powtarzalności w przeglądarce po kilku startach z rzędu, czasu tworzenia świata przy wariancie C, ani tego, czy gracze chcą pola numeru.