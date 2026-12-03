## Naruszenia

**PROJEKT 1**
- Sytuacja: "do najbliższego ujścia jest 112 pól" przekręca fakt. FAKTY.md podaje najgorszy odstęp 112 pól wzdłuż brzegu lądu 265 pól, a nie odległość do najbliższego ujścia.
- Wariant C, "Przeciw": "Lądy 145 i 265 pól nie są jeszcze sprawdzone" jest niezgodne z faktami. Te lądy były przeszukiwane w ograniczonym budżecie i nie znaleziono dla nich nawet pełnego drzewa rzek.
- Wariant A, "Za": "jedyny wynik, który już został sprawdzony testami" wprowadza w błąd. Zielone są testy układu rzek, a limit 7 pól na dużych lądach jest czerwony i w A zostaje po prostu wyłączony.
- Wariant C, "Co zobaczy gracz": "zostaje wariant A albo B" to teza spoza FAKTY.md.
- Wariant B, "Konsekwencja testowa": "test limitu 7 pól nadal czerwony" jest podane jako pewnik. FAKTY.md mówi tylko, że osiągnięcie 7 pól nie jest wykazane.
- Wariant B, "Przeciw": "często nie miały dopływów" osłabia fakt. Dodatkowe rzeki były krótkie i bez dopływów.
- W wariancie A (Za) argument "najszybsze domknięcie" nie ma poparcia w FAKTY.md poza stwierdzeniem "bez dalszych poszukiwań".
- Poza tym zgodne: liczby 22–112, 14–40, 83 pola i brzeg 34, 7056 pól, 11 lądów, 83–590, a także rekomendacja A, struktura i zakaz nazw własnych. Nie twierdzi, że B lub C osiąga 7 pól. Nie twierdzi, że rozwiązanie nie istnieje. Nie twierdzi, że działa w żywej grze.

**PROJEKT 2**
- Sytuacja: "dwie zasady nie dają się dziś pogodzić" to za mocne. Fakt brzmi: w zmierzonym zakresie i w ograniczonym budżecie nie udało się ich pogodzić.
- Wariant B, "Przeciw": zacieranie różnicy między krótkimi a małymi rzekami to hipoteza spoza FAKTY.md, choć dopisano "nie zmierzono".
- Wariant A ("Niewielka praca") i wariant B ("Średnio duża praca") to szacunki pracy spoza FAKTY.md. Wariant C ("Czas nieznany", "duża przebudowa generatora") ma ten sam problem.
- Wariant C, "Co zobaczy gracz": "duże lądy wyglądają jak dziś" jest nieudokumentowane. Kod z pomiarów nie jest w grze, a wygląd nie był mierzony.
- Wariant A, "Konsekwencja testowa": zdanie "Trzeba to zapisać wprost" to meta-uwaga o procesie.
- Rekomendacja: "jedynym wariantem z pewnym, zmierzonym efektem" wymaga zastrzeżenia, że pomiar dotyczy generatora, a nie żywej gry.
- Poza tym zgodne: liczby 112, 83–590, 12 pól (najlepsze pojedyncze drzewo), 14–40, lądy 145 i 265 (nie znaleziono nawet pełnego układu), brak twierdzenia o osiągnięciu 7 pól przez B lub C. Struktura i zakaz nazw własnych są zachowane.

Zwyciezca: SYNTEZA

Oba projekty mają tę samą rekomendację, A, i podobną treść. Wziąłem czytelniejszą Sytuację z Projektu 2 i liczbę 22 pól (ląd 7056 pól) z Projektu 1. Usunąłem wszystkie wymyślone szacunki pracy, hipotezę o zlewaniu się rzek i błędne sformułowania o lądach 145 i 265 pól.

## Pytanie finalne

# Pytanie ABC: rzeki na dużych lądach (od 57 pól wzwyż)

**ID tematu:** R-WEB-MAP-RIVER-Q40C-LARGE-MASS-DECISION-Q47

**Sytuacja.** Po Twojej decyzji krótkie rzeki wpadające samodzielnie do morza działają na lądach od 8 do 56 pól. Główne rzeki mają układ drzewa: jedna duża, co najmniej cztery średnie i co najmniej szesnaście małych. Ujścia mają leżeć najwyżej 7 pól od siebie. Na lądach od 57 pól wzwyż nie udało się w sprawdzonym zakresie spełnić obu zasad naraz. Na zmierzonych mapach największe odstępy między ujściami wynosiły od 22 do 112 pól. Na dużej mapie z kilkoma kontynentami 11 lądów nie spełnia limitu 7 pól. Kilka lądów o wielkości od 83 do 590 pól nie ma żadnej rzeki głównej. Dla lądu o 83 polach przeszukanie w ograniczonym budżecie pracy nie dało ułożenia z ujściami co najwyżej 7 pól od siebie. Najlepszy pojedynczy układ miał odstęp 12 pól. To nie jest dowód, że takiego układu nie ma.

**Cel.** Ustalić, jak mają wyglądać rzeki na lądach od 57 pól wzwyż. Do wyboru: pogodzić się z większymi przerwami między ujściami, dołożyć krótkie rzeki albo szukać dalej pełnego rozwiązania.

**Dlaczego teraz.** Ostatni zaplanowany krok to jeszcze jeden ograniczony eksperyment bez gwarancji wyniku. Bez Twojej decyzji nie wiadomo, czy dalej inwestować pracę w ten problem, czy zamknąć rzeki na dużych lądach.

**A (Rekomendowane): zaakceptować większe przerwy między ujściami na dużych lądach.**
Co zobaczy gracz: wielka rzeka z dopływami zostaje tam, gdzie już się udało ją ułożyć. Na lądach od 57 pól ujścia mogą leżeć daleko od siebie, nawet ponad 100 pól. Kilka dużych lądów zostanie bez rzeki głównej. Limit 7 pól i krótkie rzeki zostają na lądach od 8 do 56 pól.
- Za: najszybsze domknięcie, bez dalszych poszukiwań.
- Za: nie dodaje rzek, których wpływu na grę nie zmierzono.
- Za: nie zmienia tego, co już działa na mniejszych lądach.
- Przeciw: na dużych lądach wybrzeże może mieć długie, puste odcinki bez ujścia.
- Przeciw: część dużych lądów nie dostanie rzeki głównej, więc mapy mogą być mniej zróżnicowane.
- Przeciw: odczucie gracza przy takich przerwach nie było mierzone w żywej grze.

Konsekwencja implementacyjna: zmiana zasady sprawdzania ujść, tak by limit 7 pól dotyczył tylko lądów 8–56 pól, oraz dokończenie wdrożenia dotychczasowych wyników. Bez nowych poszukiwań. Dotychczasowy kod powstał na starszej wersji gry, a zgodność z obecną nie była sprawdzana.
Konsekwencja testowa: test przerw między ujściami obejmuje tylko lądy 8–56 pól i przestaje być czerwony. Testy układu rzek bez zmian. Trzeba zmierzyć wydajność generowania dużych map, której nie mierzono.

**B: dołożyć krótkie rzeki do morza także na dużych lądach.**
Co zobaczy gracz: poza wielką rzeką z dopływami pojawią się dodatkowe krótkie rzeki wpadające do morza na lądach od 57 pól. Główne rzeki zostają takie jak w wariancie A.
- Za: więcej rzek dochodzi do wybrzeża, mniej pustych odcinków.
- Za: główny układ rzek, który zatwierdziłeś, się nie zmienia.
- Przeciw: we wcześniejszej próbie przerwy zmalały tylko do 14–40 pól, czyli nadal daleko od 7. Nie wykazano, że limit da się osiągnąć.
- Przeciw: dodatkowe rzeki w tamtej próbie były krótkie i bez dopływów.

Konsekwencja implementacyjna: napisać nowy sposób układania dodatkowych rzek na dużych lądach. Dziś go nie ma i nie był mierzony na obecnym kodzie. Wyjątek od układu drzewa obejmuje wtedy wszystkie lądy, ale tylko dla dodatkowych krótkich rzek.
Konsekwencja testowa: nowe testy liczby i długości dodatkowych rzek na lądach od 57 pól, zmiana testu układu o ten wyjątek, pomiar czasu tworzenia dużych map, którego dziś brak. Czy test limitu 7 pól przestanie być czerwony, nie wiadomo.

**C: dalej szukać pełnego rozwiązania (układ drzewa i limit 7 pól razem) z ustalonym budżetem pracy.**
Co zobaczy gracz: nic nowego w rzekach na dużych lądach, dopóki się nie uda. Jeśli się nie uda, wracamy do Ciebie z wyborem między A i B.
- Za: jeśli się uda, wszystkie lądy spełnią obie zasady bez wyjątków.
- Za: zasady, które zatwierdziłeś, się nie zmieniają.
- Przeciw: brak gwarancji. Szukanie na lądzie 83 pól w ograniczonym budżecie nic nie dało, a dla lądów 145 i 265 pól nie znaleziono nawet pełnego układu drzew.
- Przeciw: kolejne rundy pracy bez terminu, a gracz nie zobaczy żadnej zmiany.

Konsekwencja implementacyjna: nowy, wspólny sposób przeszukiwania układów rzek dla lądów od 57 pól. To najkosztowniejszy kierunek. Czasu nie oszacowano. Trzeba wcześniej ustalić budżet, po którego wyczerpaniu temat wraca do Ciebie.
Konsekwencja testowa: test przerw między ujściami dla lądów od 57 pól zostaje czerwony do czasu powodzenia. Potrzebne są nowe pomiary czasu generowania map.

**Rekomendacja: A.** Jest to jedyny kierunek, który nie wymaga niczego nowego. Wszystkie zmierzone wyniki dotyczą generatora map, a nie żywej gry. B nie ma wykazanego przejścia do 7 pól. Wcześniejsza próba zeszła do przerw 14–40 pól. C nie daje gwarancji ani terminu. Wada A jest jasna: duże lądy będą miały długie wybrzeża bez ujścia. Można do tego wrócić po obejrzeniu rzek w żywej grze, a B jest wtedy naturalnym następnym krokiem.

Szczegóły: FAKTY.md w katalogu tematu R-WEB-MAP-RIVER-Q40C-LARGE-MASS-DECISION-Q47. Raporty 00, 11, 19, 28 i 29 z runu R-WEB-MAP-RIVER-HYBRID-Q40. Wcześniejsze pomiary: RZEKI-DRZEWO-1-4-16-2026-11-28.md i RZEKI-WARIANTY-B-C-2026-11-28.md. Mapy: kontynenty 168×120 ziarno 42, pangea 168×120 ziarno 7 (jeden ląd 7056 pól, odstęp najwyżej 22). Lądy 57–59 pól są według decyzji Q40=C sprawdzane osobno. Nie zmierzono: wyglądu i odczucia w żywej grze, zgodności z obecną wersją gry, wydajności generowania dużych map po Q40=C, lądów 145 i 265 pól poza ograniczonym przeszukiwaniem.