## Naruszenia

**PROJEKT 1**
- Rekomendacja na końcu jest błędna co do kierunku: "Jeśli zależy nam bardziej na ostrzejszym celu niż na liczbie rzek, wybierz B". B to luźniejszy próg, a ostrzejszy cel daje C. FAKTY.md ma tu niejasne sformułowanie, ale projekt je powtórzył bez korekty i może to zmylić właściciela.
- Wariant B: "Gracz zobaczy: mniej map, na których wnętrza są pokryte wyraźnie gorzej" jest nielogiczne i nie wynika z FAKTY. Poluzowanie progu nie zmienia samych map, tylko to, co uznajemy za dopuszczalne.
- Wariant B: "limit liczby rzek może ograniczyć krótkie odcinki" to niezmierzone twierdzenie. Wymagałoby zmiany generatora, o której FAKTY nic nie mówi.
- Wariant B: "zmiana wartości celu w ustawieniach generatora" to wymyślony szczegół implementacji.
- W treści pytania pada słowo "falą" ("jedną falą"), a FALA jest na liście zakazanych. Opis "mniejszych lądach" nieco zniekształca "większe małe lądy" z FAKTY.
- "Wykorzystano 4 z 5 możliwych rund" w "Dlaczego teraz" to meta o procesie. Jest tolerowalne tylko w przekazie, że C to ostatnia próba.
- Struktura jest poprawna: kolejność sekcji, 2 za i 2 przeciw w każdym wariancie, osobne konsekwencje implementacyjna i testowa. Brak czasów pracy. Pytanie nie twierdzi, że problem właściciela został odtworzony. Liczby (13/15, 6/9, 31%, 217–272 vs 69–81, 59+10=69, 1–7 naruszeń) zgodne z FAKTY.
- Pomija wzrost pól rzek na Ziemi (22–34%), który pomaga ocenić skalę zmiany.

**PROJEKT 2**
- W treści pytania występują kody decyzji: "Wybrałeś (Q56=A)" oraz "obiecano w Q56". Wolno je dać tylko w linii Szczegóły.
- Zła kolejność i rozbicie struktury: warianty (A/B/C) pojawiają się przed "Cel" i "Dlaczego teraz". Opis wariantu, konsekwencje i zalety/wady są w trzech osobnych blokach, więc trudno czytać każdy wariant z osobna. Konsekwencja implementacyjna i testowa są sklejone w jedną.
- Wariant B ma tylko jedną zaletę (wymagane co najmniej 2). W C dwie zalety są ściśnięte w jedno zdanie.
- Wymyślone lub przesadzone twierdzenia:
  - "koszt czasu i limitu jest wysoki" — FAKTY mówi tylko, że kolejna runda "kosztuje czas oraz limit".
  - "wiele nowych rzek to krótkie, dwupolowe odcinki" z przyczynowym "bo" — FAKTY mówi tylko "część".
  - "decyzja blokuje ich wdrożenie" — FAKTY mówi tylko, że wejdą jedną falą po osobnej zgodzie.
  - "gracz dostanie mapy wyraźnie gorsze od tego, co obiecano" — niezmierzone. Przy samym poluzowaniu progu mapy się nie zmieniają.
- Uwaga "wygląd nie zmierzony" jest tylko w Szczegółach, a nie przy opisie tego, co zobaczy gracz.
- Plusy: poprawny kierunek B i C w rekomendacji, trafna liczba 22–34% pól rzek, brak szacunków czasu, poprawne 10 z 69. Pytanie nie twierdzi, że problem właściciela został odtworzony.

Zwycięzca: SYNTEZA (struktura i dokładność liczb z projektu 1; poprawny kierunek B/C, liczba pól rzek i uczciwy opis B z projektu 2; bez ich naruszeń)

## Pytanie finalne

## Pytanie ABC: R-WEB-MAP-RIVER-Q56A-DECISION-Q63

**Sytuacja w grze.** Po wcześniejszych zmianach, dzięki którym rzeki płyną do morza i mają czytelnie rozstawione ujścia, w środku dużych kontynentów jest mniej rzek niż dawniej. Wybrałeś więc dokładanie krótkich rzek do morza, aż przeciętna odległość pola lądu od najbliższej rzeki wróci do dawnego poziomu (z dopuszczalnym odchyleniem 10 procent), przy zachowanych odstępach między ujściami. Po czterech rundach prac wynik jest blisko celu na większości map, ale nie na wszystkich:
- na 13 z 15 sprawdzonych map mieści się w granicy 10 procent;
- na trzech nowych numerach losowania mieści się w niej 6 z 9 przypadków, a na pozostałych odległość od rzeki jest większa od dawnej nawet o 31 procent;
- jak to wygląda w przeglądarce, nie zmierzono.

**Cel.** Zdecydować, czy mapy z nowym układem rzek wchodzą do gry w obecnym stanie, czy zmieniamy wymagania, czy próbujemy jeszcze jednej poprawki.

**Dlaczego teraz.** Wykorzystano 4 z 5 dozwolonych prób poprawek w tym temacie, więc kolejna byłaby ostatnia. Zmiana wejdzie do gry razem z już zatwierdzonymi zmianami o powtarzalności map i o rzekach na małych lądach, i to dopiero po Twojej osobnej zgodzie na wdrożenie całości.

**A (Rekomendowane): wdrożyć obecny stan.**
Gracz zobaczy: na większości map wnętrza kontynentów będą miały rzeki prawie tak blisko jak dawniej. Rzek będzie wyraźnie więcej: na kontynentach około trzy razy więcej osobnych rzek (217–272 zamiast 69–81), na Ziemi dwa do dwóch i pół raza więcej. Łączna liczba pól zajętych przez rzeki na Ziemi wzrośnie jednak tylko o 22–34 procent. Część nowych rzek to krótkie, dwupolowe odcinki przy brzegu, które nie sięgają w głąb lądu (wyglądu nie zmierzono). Ujścia nie będą się skupiać zbyt blisko siebie na żadnej sprawdzonej mapie. W obecnej wersji gry takie skupienia zdarzają się na tych samych dziewięciu mapach od 1 do 7 razy.
- Za: na większości map wnętrza wracają blisko dawnego poziomu, a ujścia są poprawnie rozstawione na wszystkich sprawdzonych mapach.
- Za: suwak gęstości rzek (mało, średnio, dużo) działa dla łącznej powierzchni rzek na wszystkich mapach i dla liczby rzek na Ziemi.
- Przeciw: na kilku mapach wnętrza są nadal gorzej pokryte niż dawniej, do 31 procent. Cel był strojony na sprawdzanych mapach, a na nowych nie spełniły go 3 z 9.
- Przeciw: na kontynentach liczba rzek nie rośnie wraz z suwakiem gęstości, a krótkie odcinki mogą wyglądać sztucznie.
- Konsekwencja implementacyjna: generator rzek wchodzi w obecnym kształcie; nie piszemy nowej poprawki algorytmu.
- Konsekwencja testowa: sprawdzenia pokrycia i liczby rzek dopasowujemy do zmierzonych wyników (dziś 59 z 69 przechodzi, 10 nie). Po dopasowaniu nie będą już pilnować pierwotnego progu 10 procent, co zapisujemy jako świadomy kompromis.

**B: zmienić cel.** Ty ustalasz luźniejszy próg odległości od rzeki (np. do 30 procent zamiast 10) i/lub górną granicę liczby rzek względem dawnej liczby. Wartości ustalasz Ty; dziś nie ma żadnych liczb do wpisania.
Gracz zobaczy: jeśli poluzowany zostanie tylko próg odległości, mapy będą takie same jak w A. Różnica jest w tym, że gorsze pokrycie wnętrz na części map uznajemy za dopuszczalne. Gdy dojdzie granica liczby rzek niższa niż obecna, mapy musiałyby się zmienić, a jak, nie zmierzono.
- Za: nie wymaga kolejnej poprawki algorytmu, a cel odpowiada temu, co udało się osiągnąć.
- Za: sam wybierasz, ile rzek i jak dalekie wnętrza uznajesz za dopuszczalne.
- Przeciw: nie poprawia map, a wnętrza części kontynentów zostają wyraźnie dalej od rzek niż wynika z pierwotnego celu.
- Przeciw: progi ustalane po obejrzeniu wyników mogą być dopasowane do tych konkretnych map; jak wypadną na innych, nie zmierzono.
- Konsekwencja implementacyjna: wpisanie wybranych przez Ciebie wartości jako nowego celu; samo wymuszenie limitu liczby rzek wymagałoby zmiany generatora, której zakres nie jest zmierzony.
- Konsekwencja testowa: sprawdzenia pokrycia i liczby rzek dostają nowe progi. Jak wypadną na mapach, nie zmierzono.

**C: jedna ostatnia próba poprawek, bez gwarancji.** Spróbujemy zbliżyć wszystkie mapy do dawnego pokrycia wnętrz (10 procent) i uporządkować liczbę rzek.
Gracz zobaczy: jeśli się uda, wszystkie mapy z rzekami blisko wnętrz i mniej krótkich odcinków. Nie wiadomo, czy się uda ani jaki będzie wygląd map.
- Za: może usunąć przypadki poza progiem i nadmiar krótkich rzek.
- Za: nie zmienia progów ani limitów, które już obowiązują.
- Przeciw: brak gwarancji, a to ostatnia z pięciu prób; po porażce i tak wracamy do wyboru A lub B.
- Przeciw: każda zmiana algorytmu zmienia układ wszystkich map, także tych, które dziś są dobre; zmierzono tylko sprawdzone numery losowania.
- Konsekwencja implementacyjna: nowa poprawka algorytmu generatora rzek; zakres pracy nie zmierzony.
- Konsekwencja testowa: wszystkie sprawdzenia trzeba powtórzyć, także na nowych numerach losowania; wynik nieznany.

**Rekomendacja: A.** Wynik jest blisko celu na większości map (13 z 15, a na nowych numerach 6 z 9), a ujścia są poprawnie rozstawione na wszystkich sprawdzonych mapach, czego nie ma w obecnej wersji gry. Kosztem jest wyraźnie więcej rzek, w tym krótkich odcinków, i kilka map z gorszym pokryciem. C niczego nie gwarantuje i po raz ostatni zmieniłoby wszystkie mapy. Jeśli wolisz ostrzejszy cel niż obecny stan, wybierz C. Jeśli wolisz jawnie luźniejszy próg lub limit liczby rzek, wybierz B i podaj wartości.

Szczegóły: wyniki operatora i kandydat w refs/keep/RIVQ56A-r4-op (9f23c3041) i RIVQ56A-r4-cand (57f85f60e); raport kontroli końcowej w RIVQ56A-r4-fc (e7425d8bb). Źródło: dyspozycje/autobot/runs/R-WEB-MAP-RIVER-Q56A-INTERIOR-COVERAGE-Q1 i FAKTY.md w runs/R-WEB-MAP-RIVER-Q56A-DECISION-Q63. Poprzednia decyzja: Q56=A. Czas generowania mapy: +2,4 procent (Kontynenty) i +0,4 procent (Ziemia) wg Operatora, niezależnie nie zmierzono.