## Naruszenia

**PROJEKT 1**
- Brak końcowej rekomendacji z uzasadnieniem. Wariant B jest tylko oznaczony „(Rekomendowane)", a zasady wymagają osobnej rekomendacji na końcu.
- Wymyślony fakt: Hastati wypadają z zasady „przez przypadek, a nie przez decyzję projektową", a „luka jest przypadkowa". FAKTY.md tego nie mówi. Mówi tylko, że kod rozpoznaje zwarcie wyłącznie dla jednostek bez zasięgu. To przesadna pewność co do intencji projektu.
- Wymyślony fakt w „Dlaczego teraz": „od tej decyzji zależy, jak mają wyglądać dalsze badania nad bitwami lustrzanymi". FAKTY.md mówi coś przeciwnego: przyczyna wyniku lustrzanych bitew jest osobnym tematem i nie należy do tego pytania.
- Spekulacje bez pokrycia w FAKTY.md:
  - „gracz nie będzie zaskakiwany innym zachowaniem Hastati",
  - „opis reguły w grze jest niespójny z zachowaniem" (nie ma w faktach żadnego opisu reguły w grze),
  - „zgodnie z tym, jak została opisana".
- Pomija zasadę z FAKTY.md, że po ciosie jednostka stoi albo zmienia kąt. Według faktów też nie działa dla tych jednostek. To luka w opisie sytuacji.
- Zaleta: nie podaje szacunków czasu pracy, poprawnie oznacza „nie zmierzono", ma zadane pytanie z odpowiedzią literą, a liczby (9 z 10, 24 jednostki) zgadzają się z FAKTY.md. Nie twierdzi, że problem zgłoszony przez właściciela został odtworzony.

**PROJEKT 2**
- Brak zdania pytającego („Czy wybierasz A czy B? Odpowiedz literą"). To jest opis i rekomendacja, a nie pytanie do właściciela.
- Wymyślone lub niepewne twierdzenia:
  - „Gracz widzi więc, że Hastati zostają w miejscu, a reszta piechoty się przesuwa". FAKTY.md nie mierzy, co widzi gracz ani jak porusza się reszta piechoty.
  - „znika różnica, którą gracz może wziąć za błąd" to spekulacja.
  - „zanim zapadnie decyzja o dalszych zmianach balansu" wprowadza wątek, którego nie ma w faktach.
- Konflikt z faktami: „Jednostki z zasięgiem 2, czyli Hastati". FAKTY.md oznacza jako nie zmierzone, które jeszcze jednostki mają zasięg 2. Projekt sam to później przyznaje, więc jest niespójny.
- Wewnętrzna sprzeczność w B: implementacja mówi „bez zmian w pozostałych jednostkach", a punkt „Przeciw" mówi, że zmiana obejmie każdą jednostkę z zasięgiem 2.
- Mylące zdanie w rekomendacji: „mechanikę działającą tylko po jednej stronie tej samej walki, choć symetrycznie". Jest sprzeczne z faktem, że reguła nie działa po żadnej ze stron.
- Przesada: „zmienia wyniki bitew z Hastati". FAKTY.md mówi o zmianie przebiegu i nie mierzy wpływu na wyniki.
- Meta-uwaga o procesie: „Przegląd równości zasad … wykazał tę lukę". Rekomendacja jest uzasadniona merytorycznie, ale „nazwa i cel zasady opisują zwarcie" opiera się na niezmierzonym założeniu.
- Zaleta: ma końcową rekomendację, poprawnie opisuje zasadę stania lub zmiany kąta, wymienia łuczników i rzucających jako niezmierzone, a liczby (Wilson [0,60; 0,98], 5/5 i 4/5) zgadzają się z FAKTY.md.

Zwyciezca: SYNTEZA

## Pytanie finalne

**R-WEB-BATTLE-SPEARMEN-MELEE-CONTACT-AFTER-STRIKE-RULE-DECISION-Q72**

**Sytuacja:** W walce wręcz zwykła piechota po zderzeniu z wrogiem wykonuje pełny ruch, zadaje jeden cios w turze i po ciosie może się jeszcze przesunąć. W bitwach, w których biorą udział same Hastati (jednostki z zasięgiem 2), ta zasada w ogóle się nie uruchamia. Po ciosie nie przesuwają się wcale, ani po jednej, ani po drugiej stronie. Także zasada, że po ciosie jednostka stoi albo zmienia kąt, nie działa dla nich. Zmierzono to w bitwach lustrzanych 10 na 10 i 12 na 12 jednostek. W obu przypadkach było zero kroków po ciosie po obu stronach. Obie strony są traktowane jednakowo, więc nikt nie ma z tego powodu przewagi. Nie zmierzono, które jeszcze jednostki poza Hastati mają zasięg 2.

**Cel:** Ustalić, czy Hastati w zwarciu mają po ciosie zachowywać się tak jak reszta piechoty, czy zostać przy dzisiejszym zachowaniu.

**Dlaczego teraz:** Zwarcie jest rozpoznawane tylko dla jednostek bez zasięgu, więc jednostki z zasięgiem 2 wypadają z zasady. Dopóki nie zapadnie decyzja, nie wiadomo, czy to zamierzone zachowanie, czy luka do zamknięcia. Wynik tej decyzji trzeba znać, zanim zmieni się cokolwiek w bitwach z Hastati.

**Wariant B (włączyć) (Rekomendowane):** Hastati i inne jednostki z zasięgiem 2, gdy walczą w zwarciu, podlegają tej samej zasadzie po ciosie co reszta piechoty.
- Co zobaczy gracz: Hastati po ciosie będą się przesuwać albo stać i zmieniać kąt, jak pozostała piechota. Bitwy z ich udziałem będą przebiegać inaczej niż dziś.
- Za: jedna zasada zwarcia obowiązuje wszystkie jednostki, które walczą w zwarciu, więc nie ma wyjątku bez widocznego powodu.
- Za: zasada działa tak samo po obu stronach, więc nie faworyzuje ani gracza, ani przeciwnika.
- Przeciw: zmienia przebieg bitew z Hastati. Wielkości tej zmiany nie zmierzono.
- Przeciw: obejmie każdą jednostkę z zasięgiem 2, a nie tylko Hastati. Nie zmierzono, które to jednostki ani jak zmieni się walka łuczników i rzucających.
- Konsekwencja implementacyjna: w regule rozpoznającej zwarcie trzeba usunąć wyłączenie jednostek z zasięgiem 2. Zmiana dotyczy części gry odpowiedzialnej za walkę wręcz i ruch po ciosie. Wpływ na inne jednostki z zasięgiem 2 nie jest zmierzony.
- Konsekwencja testowa: dotychczasowy wynik „zero kroków po ciosie" dla Hastati przestaje być aktualny. Trzeba powtórzyć pomiary lustrzanych bitew 10 na 10 i 12 na 12 oraz sprawdzić bitwy mieszane, których nie mierzono.

**Wariant A (zostawić):** Hastati nie podlegają zasadzie ruchu po ciosie w walce wręcz. Po ciosie zostają w miejscu, tak jak dziś.
- Co zobaczy gracz: nic się nie zmieni. Bitwy z Hastati przebiegają jak dotąd.
- Za: brak ryzyka zmiany przebiegu bitew, których zmiany nie zmierzono.
- Za: nie trzeba przepisywać ani powtarzać żadnych pomiarów.
- Przeciw: zwykła piechota w zwarciu zachowuje się inaczej niż Hastati, choć w grze nic tego nie uzasadnia.
- Przeciw: inne jednostki z zasięgiem 2 mogą być tak samo wyłączone z zasady. Nie zmierzono, które to są i czy to zamierzone.
- Konsekwencja implementacyjna: brak zmian w kodzie gry. Ewentualnie można zapisać w opisie zasad, że jednostki z zasięgiem 2 są z niej wyłączone.
- Konsekwencja testowa: żadne testy ani pomiary się nie zmieniają. Wynik „zero kroków po ciosie" staje się oczekiwanym, zapisanym zachowaniem.

**Rekomendacja: B.** Zasada ruchu po ciosie ma dotyczyć piechoty w zwarciu, a Hastati w zwarciu walczą wręcz. Wyłączenie ich z zasady wynika z tego, jak kod rozpoznaje zwarcie, a nie z żadnego widocznego powodu w grze. B usuwa ten wyjątek i działa jednakowo dla obu stron. Skutku B na wyniki bitew nie zmierzono, więc po zmianie trzeba go zmierzyć, zanim zapadną dalsze decyzje o bitwach. A jest bezpieczniejszą opcją, jeśli wolisz nie ruszać przebiegu bitew bez pomiarów.

**Szczegóły:** Kod rozpoznaje zwarcie tylko dla jednostek bez bazowego zasięgu. Wszystkie 24 Hastati w pomiarze mają zasięg bazowy 2. Pomiar na ziarnach 1–2 powtórzyła kontrola końcowa i potwierdziła wynik. Źródło: audyt symetrii reguł gracza i AI, SIDESYM-r1-fc (de618fa90da2a3a9fc5efa58fa9009b93e6cef35). Wynik lustrzanych bitew (obrońca wygrywa: 10 na 10 to 5 z 5, 12 na 12 to 4 z 5, przedział 95% to 0,60–0,98) ma nieustaloną przyczynę. Jest to osobny temat diagnostyczny i nie należy do tego pytania.

Czy wybierasz wariant B czy A? Odpowiedz literą.