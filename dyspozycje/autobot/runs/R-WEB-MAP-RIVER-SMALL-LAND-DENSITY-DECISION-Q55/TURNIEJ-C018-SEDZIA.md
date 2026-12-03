## Naruszenia

**PROJEKT 1**
- Wariant A, "Za": "przywraca liczbę rzek na wyspach" to przesada. Dla Kierunku 2 FAKTY mówią "NIE zmierzono", a zbliżony zmierzony wariant dał 53/61/62 rzek wobec 100/95/90 w obecnej grze, czyli nie pełny powrót.
- Wariant A: "Wyspy będą bardziej wodne" i uzasadnienie "zbyt małą liczbę rzek" to ocena niepoparta pomiarem. Wygląd wysp nie był mierzony.
- Wariant C: "gracz zobaczy ... te same rodzaje rzek co dziś" i "zbliżona do obecnej gry" to obietnice niezmierzonego wyniku (FAKTY: "wynik NIE zmierzony").
- Wariant B, konsekwencja testowa ("obecne sprawdzenia zostają"): FAKTY o testach nic nie mówią.
- Drobne: "Dalsze prace ... zależą od tego" (Dlaczego teraz) nie ma oparcia w FAKTY. Zmierzone liczby kandydata są tylko w "Szczegółach", a w tekście A brzmi, jakby nic nie wiedziano.
- Poza tym projekt jest uczciwy. Liczby są poprawne (około 3 razy mniej rzek, około 5-6 razy mniej pól wody). Nie twierdzi, że problem zgłoszony przez właściciela został odtworzony. Ma język gry, 2 za i 2 przeciw w każdym wariancie, rekomendowany wariant jest pierwszy.

**PROJEKT 2**
- Rekomendacja i Sytuacja: "Pomiar pokazał, że główną stratą na wyspach jest brak rzek różnej wielkości, a nie sama liczba rzek". To jest sprzeczne z FAKTY. Pomiar pokazał oba spadki (liczba rzek około 3 razy, pola wody 5-6 razy), a o "głównej stracie" nic nie mierzono. To najcięższe naruszenie: przesadna pewność w uzasadnieniu rekomendacji.
- Wariant C: "kilkanaście do kilkudziesięciu rzek" jest niezgodne z pomiarem (29/36/38, czyli kilkadziesiąt, nie kilkanaście). "Wyspy są czytelne i nie mają gęstej sieci wody" to wygląd, którego nie zmierzono.
- Wariant A: "znów pojawią się duże rzeki płynące w głąb lądu z odgałęzieniami", "duża wyspa i mała wyspa wyglądają różnie" i "wyspy odzyskują rzeki" to obietnice wyniku, który nie został zmierzony.
- Wariant A: "Za" i "Przeciw" są po jednym punkcie, z kilkoma zdaniami w środku, więc wymóg co najmniej 2 za i 2 przeciw jest spełniony tylko formalnie.
- Wariant B: "zmiana jest prosta" jest niezmierzone. "pomiar czasu generowania, którego dziś nie ma" nie ma oparcia w FAKTY.
- "Zmiana jest gotowa do wdrożenia na wersję roboczą" nie ma oparcia w FAKTY.
- Język: "bramki", "w generatorze" to żargon w opisach wariantów. Linia "dla orkiestratora, nie do czytania na głos" to meta-uwaga o procesie.
- Poprawne: liczby 90-100 i 30-40 są zgodne z pomiarem, 58/36/6 jest zgodne z FAKTY, lista "nie zmierzono" jest dobra.

Zwycięzca: SYNTEZA (baza: PROJEKT 1, bo ma mniej naruszeń i lepszą dyscyplinę niezmierzonego; z PROJEKTU 2 przejęte: jasne wskazanie, co dokładnie zostaje po zmianie, oraz podanie zmierzonego zbliżonego wariantu w opisie)

## Pytanie finalne

# Pytanie do właściciela: R-WEB-MAP-RIVER-SMALL-LAND-DENSITY-DECISION-Q55

**Sytuacja.** Wcześniej zdecydowano, że na małych lądach (od 8 do 56 pól) rzeki mają być krótkie, samodzielne i płynąć wprost do morza, a pełny układ rzek z dużymi, średnimi i małymi odnogami zostaje na większych lądach. Pomiar na mapach z wyspami, przy najwyższej gęstości rzek, pokazał skalę skutku. Rzek na wyspach jest około trzy razy mniej niż w obecnej grze (w pomiarze 29 do 38 wobec 90 do 100). Pól zajętych przez wodę jest około pięć do sześciu razy mniej. Na wyspach zostają tylko krótkie rzeki: nie ma już dużych, średnich ani małych odnóg, które w obecnej grze były. Jak to wygląda w samej grze i jak odbierze to gracz, nie zmierzono.

**Cel.** Ustalić, ile rzek ma być na wyspach i jakie mają być.

**Dlaczego teraz.** Pomiar pokazał skutek, którego wcześniejsza decyzja nie opisywała wprost: wyspy dostają znacznie mniej wody niż dziś i nie mają rzek różnej wielkości. Zanim ta zmiana trafi do gry, trzeba wiedzieć, czy tak ma zostać.

**A: dodać więcej krótkich rzek na małych lądach (Rekomendowane)**
- Co zobaczy gracz: na wyspach będzie więcej krótkich rzek płynących do morza niż po obecnej zmianie. Nadal nie będzie na nich dużych ani średnich rzek.
- Za: zachowuje wcześniejszą decyzję właściciela o krótkich rzekach na małych lądach i niczego z niej nie cofa.
- Za: na wyspach przybywa wody względem stanu po zmianie, a duże lądy nie są ruszane.
- Przeciw: nie wiadomo, o ile rzek i pól wody przybędzie. Zbliżony wariant, który zmierzono, dał na wyspach 53 do 62 rzek, czyli wciąż wyraźnie mniej niż 90 do 100 w obecnej grze. Dokładnie tego wariantu nie zmierzono.
- Przeciw: nie zmierzono, jak wydłuży się tworzenie mapy.
- Przeciw: wyspy nadal nie dostaną dużych ani średnich rzek.
- Konsekwencja implementacyjna: trzeba dopisać zasadę dodawania krótkich rzek na małych lądach i dobrać ich liczbę. Zmiana dotyczy tylko tworzenia rzek na małych lądach.
- Konsekwencja testowa: trzeba dodać pomiary liczby rzek, pól wody i czasu tworzenia mapy na wyspach. Obecne sprawdzenia dla wysp trzeba będzie ustalić na nowo.

**B: zostawić jak jest**
- Co zobaczy gracz: wyspy mają tylko krótkie rzeki do morza. Jest ich około trzy razy mniej niż w obecnej grze, a pól wody kilka razy mniej.
- Za: wynik jest już zmierzony i gotowy do wdrożenia.
- Za: nie wymaga dodatkowej pracy ani nowych pomiarów i jest zgodny z wcześniejszą decyzją właściciela.
- Przeciw: wyspy będą wyraźnie uboższe w wodę niż w obecnej grze.
- Przeciw: gracz nie zobaczy na wyspach dużych, średnich ani małych odnóg rzek, które znał z obecnej gry. Jak to wypadnie w grze, nie zmierzono.
- Konsekwencja implementacyjna: brak zmian w kodzie.
- Konsekwencja testowa: obecne sprawdzenia zostają bez zmian. Czy trzeba je potem korygować, nie zmierzono.

**C: przywrócić pełny układ rzek na większych małych lądach**
- Co zobaczy gracz: od pewnej wielkości lądu wrócą duże, średnie i małe rzeki z odnogami, jak w obecnej grze. Najmniejsze wyspy zostaną z krótkimi rzekami. Próg wielkości trzeba będzie ustalić osobno.
- Za: większe wyspy znów mają rzeki różnej wielkości, które gracz znał z obecnej gry.
- Za: najmniejsze wyspy pozostają lekkie w wodzie, a duże i małe lądy mogą wyglądać różnie.
- Przeciw: cofa część decyzji o krótkich rzekach, którą właściciel już podjął.
- Przeciw: nie wiadomo, ile rzek i pól wody wróci (nie zmierzono), ani jak wypadną wyspy po zmianie.
- Konsekwencja implementacyjna: trzeba wybrać próg wielkości lądu i zmienić zasady rzek dla lądów powyżej progu. Część zasady krótkich rzek zostanie dla nich wyłączona.
- Konsekwencja testowa: zmienią się sprawdzenia rzek na wyspach i trzeba je ustalić na nowo. Potrzebne będą nowe pomiary dla różnych wielkości lądów.

**Rekomendacja: A.** Wariant A zachowuje decyzję właściciela o krótkich rzekach na małych lądach i odpowiada na to, co pomiar pokazał wprost: rzek na wyspach jest około trzy razy mniej niż dziś. Wariant B zostawia ten spadek bez zmian. Wariant C cofa część wcześniejszej decyzji, a jego skutku nie zmierzono. Ograniczenie: dokładnego wpływu wariantu A na liczbę rzek, pola wody i czas tworzenia mapy nie zmierzono, a pomiary dotyczą tylko jednej wielkości mapy (84×60) i trzech losowych prób, więc przed wdrożeniem trzeba je uzupełnić.

Szczegóły: pomiar na mapie 84×60, 30% lądu, najwyższa gęstość rzek, próby losowe 42, 7 i 777, po jednym biegu na próbę. Liczba ścieżek rzek na wyspach: obecna gra 100/95/90, decyzja Q40=C 29/36/38, kandydat (Q40=C z rozszerzeniem od 57 pól) 53/61/62, wszystkie krótkie. Pola zajęte przez rzeki, próby 42 i 7: obecna gra 924 i 884, Q40=C 150 i 163, kandydat nie zmierzony. Rodzaje rzek w obecnej grze: próba 42 miała 58 głównych, 36 średnich i 6 dopływów, próba 7 miała 54, 30 i 11. Kontynenty: obecna gra 73/72/69, kandydat 100/118/62. Mapowanie: A = kierunek 2, B = kierunek 1, C = kierunek 3. Nie zmierzono: wygląd wysp w grze, odbiór przez gracza, inne rozmiary map, inne próby, koszt czasu tworzenia mapy, próg dla wariantu C. Źródło: dyspozycje/autobot/runs/R-WEB-MAP-RIVER-SMALL-LAND-DENSITY-DECISION-Q55/FAKTY.md.