## Naruszenia

**PROJEKT 1**
- Błąd wobec faktów: wariant A opisany jako wybór "wąski, jak dziś (średni) albo szeroki". Wąski (1 pas) NIE jest dzisiejszy (2 pasy), a FAKTY mają trzy poziomy (1/2/3). Opis myli poziomy.
- Błąd wobec faktów: w wariancie B "wąskie zachowa dzisiejszy wygląd". To nieprawda, bo wąski (1 pas) zmienia brzegi względem dziś (dziś = 2 pasy).
- Wymyślone twierdzenie: "linie brzegowe są takie same na każdej mapie". Nie ma tego w FAKTY, a problem zgłoszony przez właściciela nie został w nich odtworzony.
- Wymyślony mechanizm: "rzeki kończą się w jeziorach zamiast przy brzegu". FAKTY mówią tylko, że zmieniają się ujścia rzek.
- Spekulacja podana jako skutek: "może zmienić, gdzie gracz zakłada miasta". To nie wynika z pomiarów.
- Przesadna pewność: "wpływ jest zmierzony na całym zakresie wyborów", "zmiana jednego ustawienia". Pomiar to 3 mapy testowe, orientacyjnie, a sam projekt przyznaje dalej, że trzeba przepisać zasadę brzegu. Wyraźnie sprzeczne ze sobą.
- Wewnętrzna sprzeczność w B: "nie zmierzono czasu", a zaraz podaje 0,4 procent. Brak rozróżnienia, że zmierzono tylko samo wyłączenie usuwania jezior, a nie projekt jezior.
- Zastrzeżenia pomiaru (3 mapy, orientacyjnie, niezmierzone: czyste obciążenie, 6 lub więcej map) są tylko w "Szczegółach", a w treści tylko przy czasie.
- Plus: język czytelny, bez szacunków czasu pracy, rekomendacja pierwsza, 2 za i 2 przeciw w obu wariantach.

**PROJEKT 2**
- Błąd wobec faktów: "Świat generuje się z jednym z dwóch poziomów płytkiej wody". Dziś jest jeden stały układ (2 pasy), a nowe są trzy poziomy.
- Błąd wobec faktów: w konsekwencji testowej "przy większym obciążeniu". FAKTY: niezmierzony jest czas przy CZYSTYM (mniejszym) obciążeniu i przy 6 lub więcej ziarnach.
- Żargon w treści wariantu: "ziarnach" (konsekwencja testowa B). Zakazane poza "Szczegółami".
- Wymyślone twierdzenie: "przy wysokim poziomie wygląd świata jest mniej przewidywalny". Brak w FAKTY.
- Przesadna pewność: "zmierzone skutki w obu kierunkach, więc wiadomo, czego się spodziewać", a "nie wymaga nowych pomiarów". W treści brak zastrzeżenia, że to 3 mapy, orientacyjnie. Czasy 49/68/46 podane bez kontekstu.
- Sprzeczność: "nie wymaga nowych pomiarów przed decyzją", a w teście "czas trzeba powtórzyć".
- Struktura: podsumowanie skutków przed Sytuacją, a Cel przed Sytuacją (odwrócona kolejność).
- Meta-uwaga w nagłówku "Szczegóły (dla orkiestratora, nie do czytania graczowi)" i zdanie "Poziom szerokości… to osobna decyzja" (nieprzewidziane w kontekście, zawęża wybór).
- Zaleta: poprawnie opisuje trzy poziomy (niska / średnia jak dziś / wysoka), czasy 49/68/46 zgodne z FAKTY, niskie i wysokie wartości zgodne.

## Zwycięzca: SYNTEZA
Trzon z projektu 2 (poprawne trzy poziomy, pełne liczby), a z projektu 1 jasny język i wyraźne zastrzeżenia pomiaru. Usunięte wszystkie błędy i wymyślone twierdzenia z obu.

## Pytanie finalne

# R-WEB-MAP-QUALITY-SCOPE-DECISION-Q102: Co ma zmieniać szczegółowość świata

**Sytuacja w grze:** Przy tworzeniu świata przy każdym brzegu powstaje dziś pas płytkiej wody o szerokości dwóch pasów, a małe jeziora w głębi lądu są zawsze usuwane. Mapa ma więc morze, płytką wodę przy brzegach i ląd bez wody śródlądowej. Płytka woda przy brzegu to teren, na którym gracz porusza się, osiedla, handluje i walczy. Drobne łąki, lasy i wzgórza reguluje już istniejące ustawienie gęstości świata, więc ta decyzja ich nie dotyczy. Wszystkie liczby niżej to pomiar orientacyjny: trzy mapy testowe, średni rozmiar, typ kontynenty, ustawienia maksymalne, przy zajętym komputerze. Dziś wygenerowanie świata trwa średnio około 49 sekund.

**Cel:** Zdecydować, czy poziom szczegółowości świata ma zmieniać tylko szerokość płytkiej wody przy brzegach, czy także dodawać małe jeziora w głębi lądu.

**Dlaczego teraz:** Od tej decyzji zależy, jaki projekt trafi do realizacji. Wariant z jeziorami wymaga najpierw osobnego projektu, którego jeszcze nie ma.

**Warianty:**

**A (Rekomendowane): Szczegółowość świata = szerokość płytkiej wody przy brzegach** (wąska: jeden pas, średnia: dwa pasy jak dziś, szeroka: trzy pasy). Jeziora w głębi lądu zostają usuwane jak dziś.
- Co zobaczy gracz: wyraźnie inne linie brzegowe. Na szerokim ustawieniu więcej płytkiej wody przy lądzie (o 11 na 100 więcej) i mniej głębokiego morza (o 21 na 100 mniej), a rzeki płyną w innych miejscach. Świat generuje się dłużej: około 68 zamiast 49 sekund (o około 39 na 100 dłużej, koszt głównie przy rzekach). Na wąskim ustawieniu więcej głębokiego morza (o 32 na 100 więcej), mniej płytkiej wody (o 16 na 100 mniej), a generowanie trwa około 46 sekund. Ląd praktycznie się nie zmienia, liczba lądów bez zmian.
- Za: skutki dla gracza są zmierzone w obie strony, więc widać, czego się spodziewać.
- Za: nie zmienia się wygląd lądu w głębi, a płytka woda przy brzegu to teren, po którym gracz już się porusza.
- Przeciw: na szerokim ustawieniu świat generuje się wyraźnie dłużej.
- Przeciw: na wąskim ustawieniu przestaje działać zapisana dziś zasada "minimum dwa pasy brzegu", więc trzeba ją świadomie zmienić.
- Konsekwencja implementacyjna: dodać wybór szerokości płytkiej wody (trzy poziomy) w ustawieniach generowania świata i przepisać zasadę minimalnej szerokości brzegu. Zmiany dotyczą części generatora mapy odpowiedzialnej za brzegi i w ustawieniach.
- Konsekwencja testowa: trzeba przepisać testy zasady minimum dwóch pasów brzegu. Czas generowania nie jest dobrze zmierzony: nie sprawdzono go przy nieobciążonym komputerze, na sześciu lub więcej mapach i z powtórzeniami, więc pomiar trzeba powtórzyć.

**B: Jak A, plus na szerokim ustawieniu małe jeziora w głębi lądu** (dziś usuwane).
- Co zobaczy gracz: te same zmiany brzegów co w A, plus wodę w głębi kontynentu, której dziś nie ma. Zmieniają się też ujścia rzek.
- Za: bogatszy, bardziej zróżnicowany krajobraz.
- Za: nowa woda w głębi lądu może dać graczowi dodatkowe ciekawe miejsca.
- Przeciw: nie zmierzono, ile jezior powstanie, jak wpłyną na dostęp gracza do wody ani na czas generowania całego świata. Zmierzono tylko, że samo zostawienie jezior zmieniło mapę na 2 z 3 map testowych i nie zmieniło czasu (około 0,4 na 100).
- Przeciw: wymaga najpierw osobnego projektu: które jeziora zostawiać (próg wielkości). Takiego projektu jeszcze nie ma, więc skutki dla gry nie są sprawdzone.
- Przeciw: zmienia ujścia rzek, a ich skutki dla gry też nie zostały sprawdzone.
- Konsekwencja implementacyjna: wszystko z wariantu A, plus nowy projekt wyboru jezior (próg wielkości) i zmiana sposobu, w jaki kończą się rzeki. Zmiany obejmują generowanie jezior i rzek.
- Konsekwencja testowa: wszystko z A, plus nowe testy jezior i ujść rzek oraz pomiar dostępu do wody i czasu generowania, których dziś nie ma.

**Rekomendacja: A.** Jej skutki dla gracza są zmierzone w całym zakresie wyborów (jednak orientacyjnie, na trzech mapach) i dotyczą wyłącznie wybrzeży, czyli terenu, który gracz już używa. Wariant B opiera się na skutkach, których nie zmierzono (liczba jezior, dostęp do wody, czas), i wymaga projektu, który jeszcze nie powstał. Można do niego wrócić później, po osobnym pomiarze.

Szczegóły: temat R-WEB-MAP-QUALITY-SCOPE-DECISION-Q102; źródło faktów: dyspozycje/autobot/runs/R-WEB-MAP-QUALITY-CHANGES-WORLD-DETAIL-DENSITY-PLAN-Q1/FAKTY-Q102-zakres-szczegolow-swiata.md (refs/keep/MAPQ-r1-fc 5228e98e3, sekcje 2, 3, 5 i katalog pomiarów); czasy: 48,8 s (dziś), 67,9 s (3 pasy), 45,7 s (1 pas); niezmierzone: czas przy czystym obciążeniu, 6 lub więcej map i powtórki; wpływ małych jezior na dostęp do wody i próg wielkości nie zostały zbadane.