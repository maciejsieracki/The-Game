## Naruszenia

**PROJEKT 1**
1. Kolejność wariantów. Wariant B jest oznaczony "(Rekomendowane)", ale stoi na drugim miejscu, po A. Zasady wymagają, żeby rekomendowany wariant był pierwszy.
2. Przesada w wariancie A. Napisano, że wariant "spełnia proponowany próg" i daje "wyraźną różnicę na obu wielkościach map". Pomiar to suma z pięciu map (mała +6,1%, standardowa +10,3%). Efektu na pojedynczych mapach nie zmierzono, a z faktów wynika, że pojedyncze mapy zachowują się nierówno. Tekst nie mówi przy tym, że liczby +6 i +10 są sumą z pięciu map.
3. Niedoprecyzowanie. Zdanie "jedna z dwóch zmierzonych losowych map" na standardowej mapie sugeruje, że zmierzono tylko dwie. Zmierzono pięć, a z dopisku odczytano tylko dwie.
4. Brak w pytaniu zestawienia z całych 10 map ("3 z 10", "4 z 10"). Wymóg uwzględnienia dopisku jest spełniony tylko częściowo, na przykładach.
5. Drobiazg formalny. Etykieta "Co się zmieni w sprawdzeniach automatycznych" zamiast "Konsekwencja testowa". Nie ma też zdania z samym pytaniem do właściciela.
6. Zalety:
   - Nie zawiera szacunków czasu pracy.
   - Nie twierdzi, że problem zgłoszony przez właściciela został odtworzony.
   - Liczby 98/0 i 95/3 oraz 0,649 i ×1,35 trafiły do Szczegółów.
   - Przyznaje, że wariant B nie rozwiązuje problemu pojedynczych map.

**PROJEKT 2**
1. Błędna interpretacja liczb w wariancie A. Napisano, że pokrycie wnętrza lądu na kontynentach wzrośnie do "około 65 procent zamiast dotychczas sprawdzanych około 59 procent". W faktach 0,591 to limit testu, a nie dzisiejsze pokrycie (0,649 to wynik zmierzony wobec limitu 0,591 + 5%). Dzisiejszej wartości nie podano, więc porównanie "59 → 65" nie ma oparcia w faktach.
2. Wymyślona jednostka. "Z 20 do 10 pól": w faktach jest tylko "minimalna długość rzeki 20 → 10", bez jednostki.
3. Przypisanie testu bez oparcia. Wynik 98/0 → 95/3 jest przypisany do map kontynentów. Fakty tego nie rozstrzygają.
4. Nieprawdziwe uzasadnienie rekomendacji. Napisano, że B jest "jedynym wariantem, który nie zmienia innych map", ale wariant C też nie zmienia niczego w grze.
5. Przesadna pewność. "Ryzyko przy dużych mapach jest zerowe" nie wynika z pomiarów. Zmierzono tylko 5 ziaren na rozmiar. "Gracz dostaje to, co już ma" to wypełniacz, a nie argument "za".
6. Żargon mechanizmu w opisach dla gracza: "czerwona kontrola", "automatyczna kontrola tego celu jest czerwona", "98 przypadkach bez błędu". Takie sformułowania powinny być w Szczegółach lub w konsekwencji testowej, a nie w Sytuacji i "Dlaczego teraz".
7. Dodatkowy szczegół o limicie wielkich rzek ("8 do 6", "do 5 nie dała różnicy") w Sytuacji. Sprawa jest związana z osobną decyzją i myli, bo Q66 jest odrębnym tematem.
8. Zalety:
   - B jest pierwsze i oznaczone jako rekomendowane.
   - Zawiera dopisek (4 z 10, 3 z 10, 16% i 4% mniej) poprawnie.
   - Wyraźnie zaznacza, że wariant A zmierzono tylko jako sumę.
   - Nie podaje szacunków czasu pracy i nie twierdzi, że problem właściciela został odtworzony.

Zwyciezca: SYNTEZA (struktura i kolejność wariantów z Projektu 2, ostrożność w liczbach z Projektu 1, poprawki wymienionych błędów)

## Pytanie finalne

**R-WEB-MAP-RIVERS-DENSITY-HIGH-SMALL-MAP-DECISION-Q73**

**Pytanie:** Czy w kreatorze nowej gry wybór "Rzeki: Dużo" ma dawać wyraźnie więcej rzek niż "Normalnie", nawet kosztem tego, że na mapach Ziemia i kontynenty rzek będzie więcej? Odpowiedz literą: A, B albo C.

**Sytuacja.** Ustawienie Rzeki w kreatorze ma trzy poziomy: Mało, Normalnie, Dużo.
- Na małej mapie Dużo daje tylko około 1 rzeki na 100 więcej niż Normalnie, więc gracz prawie nie zauważy różnicy. Mało daje wtedy około 14 na 100 mniej niż Normalnie.
- Na standardowej mapie Dużo daje około 9 na 100 więcej niż Normalnie.
- Na dziesięciu zmierzonych losowych mapach (po pięć na każdą wielkość) wyniki są nierówne.
  - W 4 z 10 map Dużo daje mniej niż 5 na 100 więcej niż Normalnie. W 2 z nich daje wręcz mniej niż Normalnie.
  - W 3 z 10 map kolejność Mało, Normalnie, Dużo jest złamana.
  - Przykłady: na jednej małej mapie Dużo ma o około 16 na 100 rzek mniej niż Normalnie, a na jednej standardowej o około 4 na 100 mniej.
  - Przyczyny tych przypadków nie zbadano. Nie wiadomo, czy to losowy rozrzut, czy skutek samych ustawień.
- Problem nie dotyczy więc tylko małej mapy.

**Cel.** Żeby Dużo wyraźnie dawało więcej rzek niż Normalnie. Proponowany próg to co najmniej 5 na 100 więcej, na każdej wielkości mapy. To cel wstępny, który wymaga Twojego potwierdzenia.

**Dlaczego teraz.** Dziś ten cel nie jest spełniony: automatyczne sprawdzenie dla małej mapy go nie zalicza. Trzeba zdecydować, czy zmieniać rzeki, czy przyjąć obecne zachowanie, czy szukać innego sposobu. Zmiana dotyczy tylko nowych gier. Zapisane gry zachowują swoją mapę.

**Wariant B (Rekomendowane): zostawić rzeki bez zmian.**
- Co zobaczy gracz: na małej mapie Dużo nadal wygląda prawie jak Normalnie (około 1 na 100 więcej). Na standardowej mapie Dużo nadal daje około 9 na 100 więcej. Nierówności na pojedynczych mapach zostają takie jak dziś.
- Za: mapy Ziemia i kontynenty wyglądają tak samo jak dotychczas.
- Za: żadna inna mapa nie dostaje nowych skutków ubocznych, bo mechanizm tworzenia rzek się nie zmienia.
- Przeciw: na małej mapie wybór Dużo nadal nie daje zauważalnej różnicy w stosunku do Normalnie.
- Przeciw: przypadki, w których Dużo daje mniej rzek niż Normalnie, nadal się zdarzają.
- Konsekwencja implementacyjna: w grze nic się nie zmienia. Trzeba tylko dopasować oczekiwanie automatycznego sprawdzenia dla małej mapy do obecnego zachowania i zapisać decyzję.
- Konsekwencja testowa: sprawdzenie dla małej mapy przechodzi po zmianie oczekiwania. Sprawdzenia dla Ziemi i kontynentów się nie zmieniają.

**Wariant A: zwiększyć liczbę rzek przy Dużo przez skrócenie najkrótszych dopuszczalnych rzek.**
- Co zobaczy gracz: przy Dużo będzie więcej, ale krótszych rzek, czyli więcej drobnych strumieni.
  - Na małej mapie około 6 na 100 więcej niż Normalnie, na standardowej około 10 na 100 więcej.
  - To wyniki zsumowane z pięciu losowych map, a nie z pojedynczych.
  - Na mapie Ziemia rzek przy Dużo będzie około 1,4 do 1,6 raza więcej niż dziś.
  - Na kontynentach wnętrza lądu będą gęściej pokryte rzekami, więcej, niż dotąd dopuszczał ustalony limit.
- Za: na obu wielkościach map Dużo wyraźnie różni się od Normalnie, w sumie z pięciu map.
- Za: zmiana dotyczy tylko poziomu Dużo, bo Mało i Normalnie zostają jak są.
- Przeciw: Ziemia i kontynenty dostaną przy Dużo wyraźnie więcej rzek, choć to pytanie ich nie dotyczy.
- Przeciw: efekt na pojedynczych mapach nie został zmierzony (nie zmierzono). Nie wiadomo, czy przypadki, w których Dużo daje mniej niż Normalnie, znikną.
- Konsekwencja implementacyjna: w mechanizmie tworzenia rzek skrócić minimalną długość rzeki dla poziomu Dużo, z 20 do 10.
- Konsekwencja testowa: sprawdzenie dla małej mapy zacznie przechodzić. Sprawdzenie pokrycia wnętrz lądu dziś zalicza 98 przypadków bez błędów, a po zmianie zaliczałoby 95 i nie zaliczałoby 3 przy dzisiejszym progu. Jego próg trzeba będzie zmienić, co jest też decyzją o wyglądzie map Ziemia i kontynenty.

**Wariant C: nic teraz nie zmieniać i zlecić osobny temat szukania innego sposobu na wyraźne Dużo.**
- Co zobaczy gracz: do czasu wyniku tego tematu tak samo jak w wariancie B.
- Za: może znaleźć rozwiązanie bez skutków ubocznych dla Ziemi i kontynentów.
- Za: może przy okazji wyjaśnić przyczynę nierówności na pojedynczych mapach.
- Przeciw: nie wiadomo, czy taki sposób istnieje (nie zmierzono).
- Przeciw: nie wiadomo, ile to potrwa (nie zmierzono). Do tego czasu Dużo pozostaje dla gracza niejasne.
- Konsekwencja implementacyjna: w grze nic się nie zmienia. Powstaje zadanie badawcze, a decyzja o zmianie zapada dopiero po jego wyniku.
- Konsekwencja testowa: sprawdzenie dla małej mapy zostaje niezaliczone do czasu wyniku (reszta bez zmian). Zakres dalszych zmian w sprawdzeniach nie zmierzono.

**Rekomendacja: B.**
- To jedyny wariant, który od razu rozstrzyga sprawę bez zmiany wyglądu Ziemi i kontynentów, których pytanie nie dotyczy. A zmienia ich wygląd, a C niczego jeszcze nie rozstrzyga.
- Pomiary dotyczą pięciu losowych map na każdą wielkość i nie dowodzą, że w innych przypadkach nic złego się nie stanie.
- B nie rozwiązuje problemu nierówności na pojedynczych mapach. Gracz nadal może trafić na mapę, gdzie Dużo daje mniej rzek niż Normalnie. Nie wyklucza to otwarcia osobnego tematu C później.

Szczegóły (dla orkiestratora, nie do czytania graczowi):
- Źródło: runs/R-WEB-MAP-WORLD-DENSITY-TEST-PREEXISTING-FAILS-DIAG-Q1 (r4) oraz dopisek z runs/R-WEB-INTEG-FALA966-GENERATOR-DETERMINISM-RIVERS-DESERT-Q1. Pomiar: ziarna 1, 7, 42, 99, 2026, suma ścieżek rzek.
- Mała (Mało/Normalnie/Dużo): 1492/1740/1757 (Dużo +1,0%, Mało = 0,86 × Normalnie). Standardowa: 2397/2799/3049 (Dużo +8,9%).
- Wariant A (minimalna długość 10, dziś 20): mała +6,1%, standardowa +10,3%.
  - Ziemia 168×120: pola rzek ×1,40–1,64, test pokrycia dopuszcza ×1,35, wynik 98/0 → 95/3.
  - Kontynenty 84×60: pokrycie 0,649 wobec limitu 0,591 + 5%.
  - Dziś pokrycie na kontynentach nie podane, a przypisanie 98/0 → 95/3 do konkretnej mapy nie rozstrzygnięte w faktach.
- Odrzucone pomiarowo (mała mapa, Dużo): minimalna długość 20 → +1,5%; limit wielkich rzek 5 → 0%; gęstsza siatka 4 lub 3 → +1,8%; +2 rundy dosadzania → 0%.
- Pojedyncze mapy, mała (Mało/Normalnie/Dużo):
  - ziarno 1: 248/285/287
  - ziarno 7: 317/356/370
  - ziarno 42: 345/344/378 (Mało o 1 więcej niż Normalnie)
  - ziarno 99: 283/427/359 (Dużo −15,9%)
  - ziarno 2026: 299/328/363
- Pojedyncze mapy, standardowa:
  - ziarno 1: 478/519/629
  - ziarno 7: 523/642/614 (Dużo −4,4%)
  - Pozostałe trzy ziarna standardowej mapy nie odczytane z dopisku. Zestawienie "3 z 10" i "4 z 10" pochodzi z raportu.
- Przyczyna nierówności: NIE ZBADANA. Poprawka kolejności (żeby Dużo nigdy nie dawało mniej niż Normalnie) nie została zaprojektowana ani zmierzona. Wariant A na pojedynczych mapach: NIE ZMIERZONO. Wariant C: NIE ZMIERZONO.
- Czas generowania: mała mapa Normalnie 16,3–16,6 s wobec bazy 17,3–17,6 s. Czas mapy standardowej: nie zmierzono na czysto.
- Próg 5% to cel wstępny orkiestratora, do potwierdzenia. Decyzja Q66=A (limit wielkich rzek dla Dużo 8 → 6) jest osobnym tematem.