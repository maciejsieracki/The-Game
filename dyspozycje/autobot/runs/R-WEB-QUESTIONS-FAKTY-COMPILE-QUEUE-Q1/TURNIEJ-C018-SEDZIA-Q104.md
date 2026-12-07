## Naruszenia

**PROJEKT 1**
- Wymyślony fakt: "mały i średni rozmiar" mapy. FAKTY mówią tylko o rozmiarze Standardowym (do 6 rywali), a o "małym" i "średnim" nic.
- Sprzeczność: o wariancie z napisem mówi "najmniejsza zmiana spośród trzech". Wariant "zostaje jak jest" nie zmienia nic, więc jest zmianą mniejszą.
- Przemianowane litery. Rekomendowany wariant dostaje literę A, choć w FAKTY jest to C, a "zostaje" i "narody z Brązu" zamieniają się literami. Odwzorowanie liter ląduje w "Szczegółach". Gdy właściciel odpowie literą, grozi pomyłka przy zapisie decyzji.
- Przesadna pewność: "Za: nie wpływa na balans" stoi jako twierdzenie, a w tym samym zdaniu dopisano, że wpływu nie zmierzono. Fakt z hipotezą są pomieszane.
- Wzmianka o procesie w tekście pytania: "W dokumentach nie ma żadnego dowodu…" w rekomendacji.
- Zdanie "Nie wiadomo, czy gracze zauważą napis" to spekulacja spoza FAKTY, choć podana jako zastrzeżenie.
- Sytuacja nie twierdzi, że problem zgłoszony przez właściciela został odtworzony. To jest poprawne.

**PROJEKT 2**
- Wymyślone szczegóły testów spoza FAKTY: "Test limitu przeciwników zostaje. Bramki balansu bez zmian" oraz "zmienią się testy liczby cywilizacji, testy startu gry oraz bramki balansu". FAKTY nie podają żadnych testów. To sprzeczne z zakazem nazw testów i narzędzi (zakaz 1) oraz z zakazem wymyślania faktów (zakaz 3).
- Wymyślony szczegół wdrożenia: "liczba wyliczana z listy cywilizacji".
- Słowo "bramki" to żargon procesu w treści pytania.
- Meta-uwaga o procesie w "Dlaczego teraz": "zanim zamkniemy temat wyboru liczby rywali".
- Sformułowanie "zgłoszone … się nie powtarza" sugeruje próbę odtworzenia. FAKTY mówią tylko, że w tej konfiguracji objaw nie powstaje.
- Wariant A powtarza ten sam zarzut dwa razy: "gracz uzna, że wybór nie działa" oraz "brak wyjaśnienia limitu".
- Litery zgodne z FAKTY (C, A, B), rekomendowany wariant jest pierwszy, a liczby się zgadzają. To jest poprawne.

Zwyciezca: SYNTEZA (podstawą PROJEKT 2, z poprawkami powyżej, czyli bez wymyślonych szczegółów o testach i wdrożeniu, bez żargonu i bez meta-uwag).

## Pytanie finalne

# Pytanie do właściciela: ile rywali w Epoce Kamienia

**Temat:** R-WEB-NEWGAME-STONE-AGE-OPPONENTS-LIMIT-DECISION-Q104

**Sytuacja.** Na ekranie nowej gry gracz wybiera liczbę cywilizacji. W Epoce Kamienia do wyboru jest tylko osiem narodów, więc rywali może być najwyżej siedmiu. Przy rozmiarze mapy Standardowym gra oferuje najwyżej sześciu rywali, a przy Dużym i Ogromnym najwyżej siedmiu. W Epoce Żelaza, przy rozmiarze Ogromnym i wyborze czternastu cywilizacji, gra daje trzynastu rywali, czyli honoruje wybór gracza. Zgłoszony wcześniej objaw „wybieram czternaście, dostaję siedmiu” w tej konfiguracji nie powstaje. Czy w przeglądarce zapamiętany wybór bywa przycinany po zmianie epoki, nie zmierzono.

**Cel.** Ustalić, czy w Epoce Kamienia gracz ma zostać przy najwyżej siedmiu rywalach, i czy ma przy tym zobaczyć wyjaśnienie limitu, czy zamiast tego mają dojść nowe narody.

**Dlaczego teraz.** Zgłoszenie dotyczy liczby rywali i wymaga decyzji, czy w Epoce Kamienia cokolwiek zmieniać.

**Warianty**

**C. (Rekomendowane) Liczba rywali bez zmian, a ekran nowej gry mówi wprost, ile ich może być i dlaczego.**
- Co zobaczy gracz: po wybraniu Epoki Kamienia pojawia się napis w rodzaju „W tej epoce może być najwyżej siedmiu rywali, bo jest osiem cywilizacji”. Dokładną treść trzeba jeszcze ustalić.
- Za: gracz od razu wie, dlaczego nie wybierze więcej, zamiast trafić na ciche ograniczenie.
- Za: narody i start gry zostają takie same, więc nie wprowadzamy skutków, których nie zmierzono.
- Przeciw: gracz, który chce więcej rywali, nadal musi wybrać późniejszą epokę.
- Przeciw: na ekranie wyboru pojawia się dodatkowy tekst.
- Konsekwencja implementacyjna: jeden napis na ekranie nowej gry, widoczny tylko przy Epoce Kamienia. Przydział rywali i lista narodów się nie zmieniają.
- Konsekwencja testowa: trzeba sprawdzić, że napis pojawia się w Epoce Kamienia i że liczba rywali pozostaje taka jak dziś. Zakres zmian w sprawdzeniach nie zmierzono.

**A. Zostaje jak jest, bez żadnego napisu.**
- Co zobaczy gracz: w Epoce Kamienia wybór do siedmiu rywali, bez wyjaśnienia, dlaczego nie więcej.
- Za: żadnych zmian w grze ani na ekranie nowej gry.
- Za: nie zmienia się nic, czego nie zmierzono, więc nie ma nowego ryzyka dla początku gry.
- Przeciw: gracz, który spodziewał się więcej rywali, może uznać, że jego wybór nie działa, tak jak w już złożonym zgłoszeniu.
- Przeciw: limit pozostaje niewyjaśniony.
- Konsekwencja implementacyjna: brak zmian.
- Konsekwencja testowa: obecne sprawdzenia zostają bez zmian.

**B. W Epoce Kamienia dochodzi więcej cywilizacji z Epoki Brązu, więc wybór liczby rywali działa tak samo we wszystkich epokach.**
- Co zobaczy gracz: w Epoce Kamienia od początku gry pojawiają się narody, których dziś tam nie ma, a liczba możliwych rywali rośnie. Ile narodów dojdzie i które, nie ustalono.
- Za: wybór liczby rywali działa tak samo we wszystkich epokach.
- Za: gracz, który chce więcej rywali, dostaje ich już w najwcześniejszej epoce.
- Przeciw: zmienia się, które narody grają od początku gry. Wpływu na początek gry nie zmierzono.
- Przeciw: czasu generowania świata i tur komputerowych rywali przy większej liczbie rywali nie zmierzono. Przy trzynastu rywalach w Epoce Żelaza na mapie Ogromnej samo generowanie trwało ponad 35 minut, a dla siedmiu rywali nie zmierzono nic.
- Konsekwencja implementacyjna: dopisanie wybranych narodów z Epoki Brązu do Epoki Kamienia oraz dostosowanie listy narodów i przydziału rywali na ekranie nowej gry. Zakres prac nie zmierzony.
- Konsekwencja testowa: trzeba zmienić sprawdzenia liczby i składu narodów w Epoce Kamienia. Wpływ na pomiary balansu początku gry nie zmierzony.

**Rekomendacja: C.** Pomiary nie pokazują błędu w liczbie rywali. Limit siedmiu wynika z ośmiu dostępnych narodów, a zgłoszony objaw w zmierzonej konfiguracji nie powstaje. Pomiary objęły Epokę Żelaza na mapie Ogromnej na trzech ziarnach, więc nie dowodzą, że w przeglądarce nie ma przycinania wyboru. Wariant A niczego nie zmienia, ale zostawia gracza bez wyjaśnienia. Wariant C daje to wyjaśnienie bez zmiany tego, kto gra od początku. Wariant B zmienia skład narodów, a jego skutków dla początku gry i czasu generowania nie zmierzono, więc decyzja zapadłaby w ciemno.

Szczegóły: litery wariantów odpowiadają FAKTY (A zostaje, B narody z Brązu, C napis). Źródło: /home/user/The-Game/dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/FAKTY-Q104-limit-epoki-kamienia.md, pomiary z runs/R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-COUNT-HONORED-Q1 (FC PASS-WITH-NOTES, refs/keep/AICOUNT-r1-fc 4caf7a5df), trzy ziarna. Generowanie Ogromny + Żelazo: ponad 35 minut.