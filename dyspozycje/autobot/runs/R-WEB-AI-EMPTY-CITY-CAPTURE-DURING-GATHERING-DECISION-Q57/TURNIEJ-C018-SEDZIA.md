## Naruszenia

**PROJEKT 1**
- Błąd faktu w Sytuacji: "w drugiej testowej grze, bez generała, ta sama luka kończyła się utratą jedynej stolicy i przegraną w 6. turze". FAKTY mówią co innego. Bez generała (ziarno 777) luki nie ma: jednostka dostaje rozkaz ruchu z celem "miasto", przejmuje pustą stolicę w turze 5, a gra kończy się w turze 6. Projekt opisuje kontrast jako tę samą lukę.
- Wariant B, "Przeciw": "w jednym z testów ta sama luka kończyła grę w 6. turze, więc zostawienie jej oznacza, że gracz może trafić na podobny przypadek". To ten sam błąd użyty jako argument. Koniec gry w turze 6 wynika z przejęcia stolicy, a nie z pozostawienia luki. Przy zostawieniu luki (ziarno 4242) w turach 6–10 nie było ataków.
- Wariant B, "Za": "komputer ... nie traci ich od razu". Podmiot jest pomylony, bo to gracz nie traci miast, a nie komputer.
- Wariant A: pomiar "w zwykłych grach (bez wymuszonej wojny ...)" i "kilka map". FAKTY mówią o wojnach naturalnych, co najmniej 20 tur, kilku ziarnach. Sformułowanie jest niejasne, bo bez wojny nie ma czego mierzyć. Projekt dodaje też domysł "obraz może być zawyżony", którego FAKTY nie podają.
- Meta o procesie: "Problem wyszedł przy końcowej kontroli poprawek wojny komputera" oraz "Bez tej decyzji nie wiadomo, czy dalej poprawiać...". FAKTY tego nie podają, a zasady zakazują meta-uwag.
- Poza tym zgodny z zasadami: nie szacuje czasu pracy, nie twierdzi, że problem zgłoszony przez właściciela został odtworzony, a nazwy plików są tylko w "Szczegóły".

**PROJEKT 2**
- Wymyślony fakt w Wariancie C: "Test z jedyną stolicą zmieni wynik, więc nowy wynik trzeba zaakceptować osobno". FAKTY: "Test w repozytorium dla tej sytuacji nie istnieje". Zdanie przeczy też temu, co sam projekt pisze w Wariancie B ("obecnie nie ma testu").
- Wariant A, konsekwencja testowa: nowy test potrzebny "po wyborze wariantu B lub C". Wariant B ma jednak "brak zmian w testach", więc projekt jest wewnętrznie sprzeczny.
- Wariant B, "Przeciw": "przy jedynej stolicy wyprawa może zabrać czas, który w tym układzie kończy się przegraną w turze 6, a tu ryzyko zostaje". Zdanie jest bełkotliwe i mylące. Przegrana w turze 6 dotyczy przebiegu bez wodza, a nie zostawienia luki.
- "Zmierzono to w jednym, sztucznie wymuszonym układzie": FAKTY dają dwa przebiegi (ziarna 777 i 4242), oba w scenariuszu z wymuszoną wojną. "Jeden" zaniża podstawę pomiaru. Zaniżenie jest bezpieczniejsze niż przesada, ale jest nieścisłe.
- Żargon techniczny w treści pytania: "w pętli zakończenia tury komputera" w Wariancie C. Ma stać tylko w "Szczegóły".
- Meta w nagłówku "Szczegóły (dla orkiestratora, nie do czytania graczowi)".
- Zalety: Sytuacja jest wierna FAKTOM, w tym poprawnie opisany kontrast 777 (bez wodza) i 4242 (wódz). Nie szacuje czasu pracy i uczciwie oznacza "nie zmierzono".

Zwyciezca: SYNTEZA

Podstawa to Sytuacja z Projektu 2, która jest dokładna co do faktów. Z Projektu 1 bierzemy zakres pomiaru (wojny naturalne, co najmniej 20 tur, kilka układów początkowych). Usuwamy błędy i wymyślone twierdzenia obu projektów.

## Pytanie finalne

**R-WEB-AI-EMPTY-CITY-CAPTURE-DURING-GATHERING-DECISION-Q57**

**Sytuacja w grze.** Gdy komputer prowadzi kampanię z generałem, najpierw rekrutuje i zbiera armię wokół niego, a dopiero potem rusza w marsz i atakuje. W czasie rekrutacji i zbiórki jego jednostki dostają tylko rozkaz iść do generała, więc nie wykonują zwykłych ruchów. Jednostka komputera, która stanie obok twojego miasta bez obrońców, nie przejmuje go w tej turze. Według kodu przejmie je dopiero później, w marszu.

Sprawdziliśmy to na poziomie Trudny, w scenariuszu testowym. Wojna była wymuszona w trzeciej turze, a obok twojej stolicy dostawiono dwie jednostki komputera. Był to układ sztuczny, więc nie wiadomo, jak często taka sytuacja zdarza się w zwykłej grze.
- Z generałem: w turze 4 komputer zabił obrońcę stolicy. W turze 5 jego jednostka stała tuż obok pustej stolicy w stanie wojny, ale poszła do generała, więc miasto zostało twoje. W turach 6–10 komputer nie atakował.
- Bez generała: w turze 4 komputer zabił obrońców, w turze 5 jednostka weszła do pustej stolicy i ją przejęła. Gra skończyła się w turze 6, bo była to twoja jedyna stolica.

**Cel.** Ustalić, czy komputer ma przejmować puste miasto gracza, obok którego stoi, także wtedy, gdy zbiera armię wokół generała.

**Dlaczego teraz.** Od tej decyzji zależy, czy komputer w wojnie z generałem ma być dla gracza groźniejszy wobec bezbronnych miast. Pomiary pochodzą z kilku sztucznie wymuszonych przebiegów. Przed zmianą trudności warto wiedzieć, czy ta sytuacja w ogóle zdarza się w zwykłych grach.

**A. Najpierw zmierzyć, jak często to się zdarza w zwykłych grach (Rekomendowane)**
- Co zobaczy gracz: nic się nie zmienia, komputer zachowuje się tak jak dziś. Osobno zmierzymy, jak często w zwykłych partiach z naturalnie wybuchającą wojną (co najmniej 20 tur, kilka różnych układów początkowych) komputer stoi z armią obok pustego miasta gracza i go nie zajmuje.
- Za: decyzja zapadnie na liczbach, a nie na jednym sztucznym scenariuszu.
- Za: nie zmieniamy trudności gry, zanim wiemy, czy problem w ogóle występuje.
- Przeciw: do czasu pomiaru gracz może trafić na komputer, który nie zajmie pustego miasta obok siebie.
- Przeciw: decyzja zostaje odłożona. Pomiar pokaże częstość, ale nie pokaże, jak gracz to odbiera.
- Konsekwencja implementacyjna: w zachowaniu komputera nic się nie zmienia. Trzeba przeprowadzić pomiar w zwykłych partiach, którego jeszcze nie ma.
- Konsekwencja testowa: żadne testy się nie zmieniają. Powstaje raport z pomiaru. Nowe testy będą potrzebne dopiero po wyborze wariantu C.

**B. Zostawić jak jest**
- Co zobaczy gracz: w czasie zbierania armii komputer omija twoje puste miasto obok siebie i zajmuje je dopiero w marszu. Tak jest dziś.
- Za: gra się nie zmienia, więc nie ma nowego ryzyka dla trudności.
- Za: w początkowych turach wojny komputer jest łagodniejszy wobec bezbronnych miast i dajesz sobie więcej czasu na obronę.
- Przeciw: puste miasto, którego komputer nie zajmuje, może wyglądać jak błąd komputera, zwłaszcza gdy zbiórka trwa kilka tur.
- Przeciw: zostaje niespójność. Bez generała komputer zajmuje takie miasto od razu, a z generałem nie.
- Konsekwencja implementacyjna: brak zmian w grze.
- Konsekwencja testowa: brak zmian w testach. Dla tej sytuacji nie ma dziś żadnego testu, więc nic nie zasygnalizuje zmiany zachowania.

**C. Przejmować puste miasto od razu, także w czasie zbiórki**
- Co zobaczy gracz: jednostka komputera stojąca obok twojego pustego miasta zajmie je już podczas zbierania armii, bez czekania na marsz.
- Za: komputer nie marnuje okazji w czasie wojny, a pozostawione puste miasto nie wygląda na błąd.
- Za: zachowanie jest spójne z tym, co pokazał przebieg bez generała, gdzie stolica została zajęta w turze 5.
- Przeciw: komputer staje się groźniejszy. Przy jedynej stolicy gracz może przegrać szybciej, tak jak w teście bez generała, gdzie gra skończyła się w turze 6.
- Przeciw: wpływ na trudność w zwykłych grach nie jest zmierzony, więc skutków nie da się wiarygodnie przewidzieć.
- Konsekwencja implementacyjna: trzeba zmienić ruchy komputera w fazach rekrutacji i zbiórki w kampanii generała, tak aby jednostka obok pustego miasta gracza mogła je zająć. Dotyczy to tylko części gry odpowiadającej za ruchy komputera. Wcześniejsza próbna zmiana dla jednostki stojącej dokładnie na polu miasta nie zmieniła wyniku i została wycofana.
- Konsekwencja testowa: trzeba napisać nowe testy dla tej sytuacji, bo dziś żaden jej nie sprawdza. Potrzebna będzie też kontrola, czy zmiana nie zaburza trudności w zwykłych partiach. Nie zmierzono, czy istniejące testy zachowania komputera w kampanii wymagają poprawek.

**Rekomendacja: A.** Mamy jeden poziom trudności, kilka wymuszonych scenariuszy i brak danych o zwykłych partiach. Nie wiemy, jak często komputer w ogóle stoi obok pustego miasta gracza w czasie zbiórki. Wariant B zostawia zachowanie, które może wyglądać jak błąd. Wariant C zmienia trudność gry bez danych. Po pomiarze można wybrać B lub C na podstawie liczb.

**Szczegóły:** raporty rund 3 i 4 tematu R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1; ziarno 777 (bez generała), ziarno 4242 (rekrutacja w turach 3–4, zbiórka w turach 5–8); wcześniejsze zakończenie tury komputera w ai.ts, ok. linii 4258–4261; test dla tej sytuacji w repozytorium nie istnieje. Nie zmierzono: częstości w zwykłych partiach (kontrola naturalna bez wojny z graczem, ziarna 777 tury 1–21 i 4242 tury 1–12: 0 ataków), zachowania gracza wchodzącego w puste miasto komputera, przebiegu tur 10–12 przy ziarnie 4242, odbioru przez gracza.