## Naruszenia

**PROJEKT 1**
- Przesada pewności w wariancie A. Pisze "prawie każde miejsce w głębi lądu będzie w pobliżu wody, jak w dawnej wersji" oraz "wnętrza lądów znów są bliżej wody" jako gwarancję. FAKTY.md mówi tylko, że pętla ma dokładać rzeki "aż pokrycie wróci do poziomu wcześniejszej wersji", a efektu nie zmierzono. Obietnica w trybie oznajmującym łamie zasadę "nie obiecuj wyników niezmierzonych". Rekomendacja ostrożnie dodaje "przed wdrożeniem trzeba go zmierzyć", ale to dotyczy tylko kosztu, a nie samego osiągnięcia poziomu.
- Wariant B: zdanie "najdalszy punkt 9 pól, zmierzono na jednej dużej i jednej mniejszej mapie" jest mylące. Na mniejszej mapie najdalszy punkt to 6 pól i się nie zmienił, a 9 dotyczy tylko mapy "Ziemia".
- "Około 2%" (wcześniej) to wartość wyliczona z 68/3078, a nie z FAKTY.md. Jest poprawna, ale nie jest podana w faktach.
- "Limit został właśnie zatwierdzony" jest lekkim dopowiedzeniem. FAKTY.md nie podaje daty.
- Wariant A, "Za": "nie cofa żadnej wcześniejszej decyzji" jest słabym argumentem. Wariant B też niczego nie cofa.
- Poza tym projekt jest zgodny z FAKTY.md. Liczby 101/148, 2,34/1,2, 11,6%, 9/8, 6 pól na mapie 84×60 i 1,22→1,49 są poprawne. Brak szacunków czasu pracy. Brak nazw plików i testów w treści pytania. Odnośniki są w "Szczegóły".

**PROJEKT 2**
- Niespójność dotycząca pewności w wariancie A. Za A: "Przywraca pokrycie wnętrza do poziomu z poprzedniej wersji". W rekomendacji: "nie zmierzono... czy na pewno osiągnie poziom". Pierwsze zdanie obiecuje niezmierzony wynik.
- Wymyślony fakt w wariancie A: "rzeki są równomiernie rozłożone na wybrzeżu, więc nie powstają duże przerwy między ujściami". FAKTY.md mówi tylko o limicie 7 pól, a nie o "równomiernym rozłożeniu".
- Wymyślony fakt w wariancie C: "wraca do stanu, który był w grze wcześniej". FAKTY.md mówi o wersji z wcześniejszej rundy pomiarowej, a nie o wersji, która była w grze. Argument "najlepsze pokrycie, bo już był mierzony" jest niewłaściwie uzasadniony (to nie jest powód, dla którego pokrycie jest najlepsze).
- Wariant B: "układ rzek, który właściciel już zatwierdził". Właściciel zatwierdził limit, a nie ostateczny układ. "Za: nie zwiększa liczby rzek" jest trywialnym argumentem. "W poprzedniej wersji było to mniej" jest niedoprecyzowane (brak 68 pól i 2,2%).
- "Dlaczego teraz: układ rzek na większych lądach jest już ustalony" jest nieoparte na FAKTY.md.
- "Co zobaczy gracz: dużo rzek na dużych lądach" jest zbyt ogólne. Opis skutków dla wyglądu map jest mniej konkretny niż w projekcie 1.
- Plusy: uczciwa rekomendacja z jawnym "nie zmierzono", poprawne liczby (357, 68, 9, 8, 2,3, 1,2, 101, 148), brak szacunków czasu.

Zwycięzca: SYNTEZA

Podstawa: projekt 1, który jest dokładniejszy i bliższy faktom. Dodane z projektu 2: uczciwe zastrzeżenie, że osiągnięcie poziomu wcześniejszej wersji nie jest zmierzone. Dodane z FAKTY.md: liczby 90% lądu do 6 pól (wcześniej 3), 10 pól dalej niż 8 pól (wcześniej 0), 89 wobec 42 krótkich rzek. Usunięte: obietnica wyniku w wariancie A i wymyślone twierdzenia z projektu 2.

## Pytanie finalne

**R-WEB-MAP-RIVER-INTERIOR-COVERAGE-DECISION-Q56**

**Sytuacja.** Wcześniej zdecydowałeś, że ujścia rzek na jednym lądzie mają być od siebie oddalone najwyżej o 7 pól. Ten warunek jest teraz spełniony na wszystkich 9 testowanych mapach. Zmierzony skutek uboczny dotyczy wnętrz dużych lądów, które częściej leżą daleko od rzeki. Na dużej mapie "Ziemia" (168×120, 3078 pól lądu) wygląda to tak:
- rzek (ścieżek) jest 101 zamiast 148, z czego krótkich rzek do morza 42 zamiast 89, a duże rzeki są takie same (59);
- pól lądu dalej niż 5 pól od rzeki jest 357, czyli 11,6% lądu (wcześniej 68);
- pól dalej niż 8 pól od rzeki jest 10 (wcześniej 0), a najdalsze pole jest 9 pól od rzeki (wcześniej 8);
- średnio pole lądu leży 2,34 pola od rzeki (wcześniej 1,2), a 90% lądu leży do 6 pól od rzeki (wcześniej do 3).

Na mniejszej mapie "Kontynenty" (84×60) najdalsze pole się nie zmienia (6 pól), a średnia rośnie z 1,22 do 1,49 pola. Liczba pól dalej niż 5 pól od rzeki zostaje taka sama (8). Pomiary wykonano na jednej mapie każdego rodzaju. Nie zmierzono: wyglądu w grze, odczucia gracza, wpływu na rozmieszczenie miast, innych map i rozmiarów oraz czasu generowania.

**Cel.** Zdecydować, czy wnętrza dużych lądów mają wrócić do dawnego, lepszego pokrycia rzekami, i czy ma to się stać kosztem limitu 7 pól.

**Dlaczego teraz.** Limit 7 pól jest już spełniony i jego skutek dla wnętrz został zmierzony. Od Twojej decyzji zależy, czy dalej pracujemy nad rzekami w głębi lądów.

**A. Dokładać dalej krótkie rzeki do morza, aż pokrycie wnętrz wróci do dawnego poziomu, przy zachowaniu limitu 7 pól (Rekomendowane)**
- Co zobaczy gracz: na dużych lądach więcej krótkich rzek niż teraz. Celem jest, by wnętrza lądów znów leżały blisko rzeki, jak w wersji sprzed limitu. Limit 7 pól między ujściami zostaje. Czy ten poziom da się osiągnąć przy limicie, nie zmierzono.
- Za: zachowuje Twoją decyzję o limicie 7 pól.
- Za: odpowiada wprost na zmierzony skutek uboczny, czyli oddalone od rzek wnętrza.
- Przeciw: rzek będzie więcej. Na mapie "Ziemia" dawna wersja miała ich 148, ale ile będzie przy tym wariancie, nie zmierzono.
- Przeciw: generowanie mapy może potrwać dłużej (o ile, nie zmierzono) i nie ma pewności, że dawny poziom pokrycia uda się osiągnąć przy zachowaniu limitu.
- Konsekwencja implementacyjna: zmienić regułę kończenia dokładania krótkich rzek. Dziś kończy się ona po osiągnięciu limitu 7 pól, a miałaby dokładać dalej, aż pokrycie wnętrza wróci do dawnego poziomu. Duże rzeki bez zmian.
- Konsekwencja testowa: sprawdzenie limitu 7 pól zostaje. Dochodzi sprawdzenie pokrycia wnętrz oraz pomiar liczby rzek i czasu generowania na obu mapach.

**B. Zostawić jak jest**
- Co zobaczy gracz: obecny układ rzek. Wnętrza dużych lądów częściej są daleko od rzeki (na mapie "Ziemia" średnio 2,34 pola, a 11,6% lądu dalej niż 5 pól).
- Za: limit 7 pól jest spełniony na wszystkich 9 testowanych mapach.
- Za: mniej krótkich rzek (na mapie "Ziemia" 42 zamiast 89) i brak dodatkowej pracy ani dłuższego generowania.
- Przeciw: w głębi dużych lądów jest częściej sucho. Najdalsze pole jest 9 pól od rzeki, a 10 pól leży dalej niż 8.
- Przeciw: gorsze pokrycie wnętrz zostaje na stałe. Czy gracz to zauważy, nie zmierzono.
- Konsekwencja implementacyjna: brak zmian w sposobie tworzenia rzek.
- Konsekwencja testowa: brak zmian w sprawdzeniach.

**C. Wrócić do dawnej wersji rzek z lepszym pokryciem wnętrz, kosztem limitu 7 pól**
- Co zobaczy gracz: więcej krótkich rzek i wnętrza bliżej wody. Na mapie "Ziemia" średnia odległość od rzeki wraca do 1,2 pola, a pól dalej niż 5 pól od rzeki jest 68. Ujścia na jednym lądzie mogą być oddalone o 8 do 16 pól, co na 7 z 9 map by wystąpiło.
- Za: najlepsze zmierzone pokrycie wnętrz spośród trzech kierunków (148 rzek na mapie "Ziemia").
- Za: nie trzeba projektować nowej reguły, bo ta wersja już istnieje i została zmierzona.
- Przeciw: cofa Twoją decyzję o limicie 7 pól.
- Przeciw: na 7 z 9 map odstępy między ujściami przekraczają ten limit, więc na wybrzeżach powstają większe przerwy.
- Konsekwencja implementacyjna: przywrócić dawny sposób dokładania krótkich rzek i zdjąć warunek limitu 7 pól.
- Konsekwencja testowa: sprawdzenie limitu 7 pól trzeba usunąć lub zastąpić innym progiem, a pomiary pokrycia wnętrz i liczby rzek wykonać ponownie.

**Rekomendacja: A.** Zachowuje Twój limit 7 pól i jako jedyny celuje w poprawę zmierzonego skutku ubocznego bez cofania decyzji. Uczciwie: nie zmierzono ani ile rzek i ile czasu doda ten wariant, ani czy faktycznie osiągnie dawny poziom pokrycia przy limicie. Wariant B nic nie kosztuje, ale zostawia gorsze pokrycie wnętrz. Wariant C daje najlepsze zmierzone pokrycie, ale cofa Twoją decyzję.

Szczegóły: temat R-WEB-MAP-RIVER-INTERIOR-COVERAGE-DECISION-Q56; kierunki w dokumencie faktów (/home/user/The-Game/dyspozycje/autobot/runs/R-WEB-MAP-RIVER-INTERIOR-COVERAGE-DECISION-Q56/FAKTY.md): A = kierunek 2, B = kierunek 1, C = kierunek 3; pomiary z rund 4 i 5 tematu R-WEB-MAP-RIVER-Q47B-COAST-STREAMS-Q1 (kontrola końcowa PASS-WITH-NOTES).