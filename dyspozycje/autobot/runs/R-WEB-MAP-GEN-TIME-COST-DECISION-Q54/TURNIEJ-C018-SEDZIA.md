## Naruszenia

**PROJEKT 1**
- Błąd liczbowy: "na małej mapie pangea czas wzrasta ponad czterokrotnie (z ok. 2 s do 9 s)". Według FAKTY to 2,3 s → 9,0 s, czyli wzrost o 287%, a więc około 3,9 raza (prawie czterokrotnie). "Ponad czterokrotnie" przesadza.
- Wariant A obiecuje "rzeki na każdej mapie". FAKTY tego nie stwierdza, bo nie podaje pokrycia map rzekami.
- Wariant A ma wewnętrzną sprzeczność. Zaleta "nie trzeba wykonywać dodatkowej pracy przed wydaniem" kłóci się z konsekwencją testową ("wynik trzeba ustalić przed wydaniem"). Wymóg ustalenia wyniku przed wydaniem nie pochodzi z FAKTY.
- Do pytania trafiła osobna kwestia starych zapisów gry. Jest ona jawnie niedecyzyjna, więc łamie zasadę "jedno pytanie = jedna decyzja".
- Żargon w tekście pytania: "mediany" i "pełny sprawdzian generatora". Sam tekst pytania wymaga osoby znającej projekt.
- Pozostałe liczby są zgodne z FAKTY: 13–18 s na dużych mapach, zakresy czasów dla mapy średniej i dużej. Projekt nie twierdzi, że problem został odtworzony u gracza. Czasy nieobciążone i nieprzeglądarkowe są oznaczone jako niezmierzone.

**PROJEKT 2**
- "kilkanaście do kilkudziesięciu sekund (najmocniej na mapach typu superkontynent)" przeczy pomiarom z FAKTY.
  - Na dużych mapach wzrost to 13–18 s, więc "kilkudziesięciu" jest zawyżone.
  - W wartościach bezwzględnych największy wzrost jest na Ziemi (+18 s), nie na pangei (+17 s).
  - Najmocniej rośnie względnie pangea, ale tekst tego nie rozróżnia.
- "u gracza mogą być krótsze" to nieuzasadniona pewność. FAKTY mówi tylko, że nie zmierzono czasu u gracza, więc mogą być inne, także dłuższe.
- "Rzeki w najbliższej wersji" wymyśla termin wdrożenia, którego nie ma w FAKTY.
- "Czas czekania dotyczy tylko startu nowej gry, nie rozgrywki" nie ma pomiaru w FAKTY. To rozsądne założenie, ale podano je jako fakt.
- Rekomendacja nazywa koszt "jednorazowym czekaniem". W rzeczywistości czekanie powtarza się przy każdym starcie nowej gry, więc to wprowadza w błąd.
- Wariant B: zaleta "docelowo gracz dostaje rzeki bez dłuższego czekania" jest sprzeczna z własnym "przeciw" (zysk nieznany). To przesadna pewność.
- Wariant C: "mapy powstają szybciej" bez wskazania, względem czego. Brak pomiaru, FAKTY mówi tylko o "mniejszym koszcie".
- Zmieniono nazwę typu mapy z "pangea" na "superkontynent", której FAKTY nie podaje.
- Do sytuacji i szczegółów wciągnięto wątek starych zapisów gry ("sprawdzono w teście na dwóch mapach"). Test na dwóch mapach dotyczył nowych zapisów, a nie starych, więc jest to przekręcenie źródła. Wątek jest też poza zakresem jednej decyzji.
- Meta-uwaga procesowa w konsekwencji testowej wariantu A: "Cel czasowy trzeba zapisać jako zmieniony".
- Sytuacja to jeden gęsty akapit z liczbami, trudniejszy do przeczytania na głos niż lista.
- Żargon w tekście: "pełny test tworzenia map".

Zwyciężył Projekt 1: jego liczby są bliższe FAKTY, a wady są drobne. Poniższy tekst to Projekt 1 z poprawkami. Błąd "czterokrotnie" został poprawiony, rzeki na "każdej mapie" usunięto, a wątek starych zapisów wypadł z pytania. Opisy opcji uproszczono językowo.

Zwyciężca: 1

## Pytanie finalne

### Pytanie do właściciela: R-WEB-MAP-GEN-TIME-COST-DECISION-Q54

**Sytuacja:** Nowe krótkie rzeki, które wpadają do morza, wraz z ich przedłużeniem na ląd od 57 pól, wydłużają czas oczekiwania po wybraniu "nowa gra", zanim mapa będzie gotowa. Wcześniej ustalony cel to wzrost czasu nie większy niż o jedną piątą. Ten cel nie jest spełniony. Większość wzrostu daje sama zmiana z krótkimi rzekami. Przedłużenie rzek na ląd dokłada wyraźnie czas tylko na jednej z zmierzonych map (duża mapa z kontynentami).

Typowe zmierzone czasy startu (pięć powtórzeń, komputer testowy obciążony innymi zadaniami; u gracza mogą wyjść inaczej, w przeglądarce gracza nie mierzono):
- mapa średnia (84×60), kontynenty: z 3,4–3,9 s do 5,9–7,5 s
- mapa średnia (84×60), pangea (jeden wielki ląd): z 2,3 s do 9 s, czyli prawie czterokrotnie dłużej
- mapa duża (168×120), kontynenty: z 56,5 s do 69,7 s
- mapa duża (168×120), Ziemia: z 33,9 s do 52,1 s
- mapa duża (168×120), pangea: z 14,4 s do 31,1 s

Nie zmierzono, który etap tworzenia mapy zabiera czas, ani czy gracz odbierze to jako problem.

**Cel:** Wybrać, co robimy z dłuższym czasem oczekiwania przy starcie nowej gry.

**Dlaczego teraz:** Od tej decyzji zależy, czy i kiedy nowe krótkie rzeki trafią do gry.

**A (Rekomendowane): zaakceptować dłuższe czekanie i od razu wprowadzić krótkie rzeki.**
- Co zobaczy gracz: mapy z krótkimi rzekami do morza od razu po wdrożeniu. Start nowej gry trwa dłużej: na mapie średniej o kilka sekund, na dużej o około 13 s (kontynenty), 18 s (Ziemia) i 17 s (pangea).
- Za: rzeki są zgodne z wcześniejszymi decyzjami właściciela i trafiają do gry bez zwłoki.
- Za: nie trzeba wykonywać dodatkowej pracy nad szybkością generowania.
- Przeciw: na dużych mapach gracz czeka wyraźnie dłużej przy każdym starcie nowej gry.
- Przeciw: cel "nie więcej niż o jedną piątą" zostaje przekroczony, a na średniej mapie z jednym wielkim lądem czas rośnie z 2,3 s do 9 s, co gracz może zauważyć.
- Konsekwencja implementacyjna: wdrożenie obecnej wersji rzek, bez nowego kodu. Cel czasowy trzeba formalnie zmienić.
- Konsekwencja testowa: pełny sprawdzian generatora map nie zakończył się w 30 minut ani na obecnej, ani na nowej wersji. Jego wynik nie jest znany i pozostaje do ustalenia.

**B: najpierw przyspieszyć generowanie mapy, dopiero potem wprowadzić krótkie rzeki.**
- Co zobaczy gracz: na razie mapy bez nowych rzek i bez zmiany czasu startu. Po udanym przyspieszeniu rzeki wchodzą z mniejszym wzrostem czasu albo bez wzrostu.
- Za: jeśli przyspieszenie się uda, gracz dostanie rzeki bez dłuższego czekania lub z krótszym.
- Za: rzeki zostają w pełnym zakresie, bez zmiany wcześniejszych decyzji.
- Przeciw: nie wiadomo, ile uda się zaoszczędzić, bo nie ustalono, który etap generowania zabiera czas.
- Przeciw: rzeki zostają opóźnione, termin nieznany.
- Konsekwencja implementacyjna: osobny temat przyspieszenia generowania (najpierw ustalenie wolnego etapu), a dopiero po nim wdrożenie rzek. Nakładu pracy nie oszacowano.
- Konsekwencja testowa: nowe pomiary czasu po przyspieszeniu, potem ocena rzek. Pełny sprawdzian generatora pozostaje nierozstrzygnięty.

**C: ograniczyć krótkie rzeki, żeby generowanie było tańsze.**
- Co zobaczy gracz: mniej krótkich rzek na mapie (na przykład tylko na mniejszych lądach). Koszt czasu będzie mniejszy niż w wariancie A, ale o ile, nie zmierzono.
- Za: mniejszy narzut czasu przy starcie nowej gry niż w wariancie A.
- Za: rzeki trafiają do gry bez długiego opóźnienia.
- Przeciw: zmienia dwie wcześniejsze decyzje właściciela, o krótkich rzekach do morza i o ich przedłużeniu na ląd.
- Przeciw: gracz dostanie mniej rzek, niż zapowiadano. Nie zmierzono, jak to odbierze.
- Konsekwencja implementacyjna: zmiana zasad rozmieszczania krótkich rzek i ich przedłużenia na ląd. Nakładu pracy nie oszacowano.
- Konsekwencja testowa: pomiary czasu i sprawdzenie rozmieszczenia rzek trzeba powtórzyć dla nowych zasad. Pełny sprawdzian generatora pozostaje nierozstrzygnięty.

**Rekomendacja: wariant A.** Decyzje o krótkich rzekach już zapadły. Wariant B opóźnia rzeki bez terminu i bez znanego zysku, bo nie ustalono, co zwalnia generowanie. Wariant C zmienia wcześniejsze decyzje właściciela, a jego zysk czasowy nie jest zmierzony. Wariant A ma jasny, zmierzony koszt (na dużych mapach około 13–18 s więcej przy każdym starcie nowej gry). Przyspieszanie generowania można zlecić osobno, bez wstrzymywania rzek.

Szczegóły: temat Q54 wynika z decyzji Q40=C (krótkie rzeki do morza) i Q47=B (przedłużenie na ląd od 57 pól). Źródło faktów: dyspozycje/autobot/runs/R-WEB-MAP-GEN-TIME-COST-DECISION-Q54/FAKTY.md. Mapowanie: A = kierunek 1, B = kierunek 2, C = kierunek 3.