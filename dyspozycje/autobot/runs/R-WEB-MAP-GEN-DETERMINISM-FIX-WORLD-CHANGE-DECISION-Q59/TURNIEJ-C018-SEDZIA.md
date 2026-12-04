# Turniej C-018 Q59 — projekt 1, projekt 2, Sędzia (Sonnet)

## PROJEKT 1
## Pytanie do właściciela: R-WEB-MAP-GEN-DETERMINISM-FIX-WORLD-CHANGE-DECISION-Q59

**Sytuacja:** Ten sam numer ziarna mapy potrafi dać w przeglądarce różne światy: inny układ rzek i inne miejsca stolic. Gracz nie może więc odtworzyć świata, znając numer ziarna. Gotowa poprawka sprawia, że każdy numer zawsze daje ten sam świat. Ta sama poprawka zmienia jednak mapę dla każdego numeru, także tych, które gracz już zna. Równolegle poprawiono bardzo wolne tworzenie rzek na części numerów.

**Cel:** Ustalić, kiedy i w jakiej postaci gracz dostanie powtarzalne mapy.

**Dlaczego teraz:** Od tej decyzji zależy, czy świat zmieni się raz, czy dwa razy. Zmiana rzek jest już zaplanowana, więc kolejność trzeba ustalić przed wdrożeniem.

**Warianty:**

**A (Rekomendowane): Poczekać na zmianę rzek i wdrożyć powtarzalność razem z nią.**
- Co zobaczy gracz: jednorazową zmianę świata. Po wdrożeniu ten sam numer ziarna zawsze daje tę samą mapę.
- Za: gracz widzi zmianę świata tylko raz. Tworzenie rzek jest szybsze od razu po tej zmianie.
- Za: nie ma pośredniego etapu, w którym mapy są powtarzalne tylko częściowo.
- Przeciw: powtarzalność pojawi się dopiero po zakończeniu zaplanowanej zmiany rzek, czyli później.
- Przeciw: do tego czasu gracz nadal nie może odtworzyć świata po numerze ziarna.
- Konsekwencja implementacyjna: wdrożenie wstrzymane do zakończenia zmiany rzek. Potem jedna integracja w tym samym miejscu generatora.
- Konsekwencja testowa: testy powtarzalności i czasu tworzenia rzek przechodzą razem z tą zmianą. Nie zmierzono, czy czekanie zmienia wynik testów.

**B: Wdrożyć powtarzalność od razu.**
- Co zobaczy gracz: od razu ten sam numer ziarna daje ten sam świat. Każdy numer daje nową mapę względem dzisiejszej.
- Za: gracz szybko może odtwarzać światy po numerze ziarna.
- Za: nie trzeba czekać na zaplanowaną zmianę rzek.
- Przeciw: zmiana świata następuje teraz, a za kilka tygodni rzeki zmienią się drugi raz.
- Przeciw: przy niektórych numerach (zmierzono: numer 123) tworzenie rzek po samej powtarzalności trwało ok. 270 s zamiast ok. 13 s. Dlatego potrzebna jest też poprawka szybkości.
- Konsekwencja implementacyjna: gotowa poprawka powtarzalności i szybkości wchodzi razem. Można wdrożyć od razu.
- Konsekwencja testowa: testy powtarzalności i czasu tworzenia rzek zmieniają wynik. Testy automatyczne nie wychwyciły tego problemu wcześniej, bo działają na innym silniku przeglądarkowym.

**C: Poprawić tylko szybkość tworzenia rzek. Mapy dla tego samego numeru nadal mogą się różnić.**
- Co zobaczy gracz: mapy zmienią się tylko tam, gdzie tworzenie rzek było nadmiernie wolne. Reszta map pozostaje jak dziś.
- Za: najmniejsza zmiana świata.
- Za: najszybsze ulepszenie dla gracza, który czekał na generowanie.
- Przeciw: ten sam numer ziarna nadal może dać inny świat. Problem zostaje.
- Przeciw: przy przyszłym wdrożeniu powtarzalności zmiana świata pojawi się i tak.
- Konsekwencja implementacyjna: wydzielenie samej poprawki szybkości. Poprawka już istnieje.
- Konsekwencja testowa: testy czasu tworzenia rzek się zmieniają. Testy powtarzalności nie są objęte tym wariantem.

**Zapisane gry (dotyczy wszystkich wariantów):** zapisy z obecnej wersji zawierają zapisany świat i nie zmieniają się po wczytaniu. Zapisy starsze niż ta wersja są już odrzucane.

**Rekomendacja:** A. Gracz zobaczy jedną zmianę świata zamiast dwóch. Zyskujemy też jeden spójny moment wdrożenia powtarzalności. Jeśli zależy Ci na szybszym efekcie, wybierz B.

**Szczegóły:** Wariant A w dokumencie źródłowym to C, a B to A. Wariant C to B w dokumencie źródłowym. Czeka na zakończenie zmiany rzek oznaczonej jako Q55/Q56 i na tematy Q61 oraz RIVQ55C/RIVQ56A. Pomiary dotyczą 10 map (rzymska cywilizacja, ziarna 1, 9, 123) i skanu 20 numerów. Nie zmierzono: map typu pangea i wyspy w skanie, małych map, poziomu rzek „wysoki” dla numerów 123 i 9, ponownego pomiaru przy małym obciążeniu, ani gry na urządzeniu gracza i innych cywilizacji niż rzymska.

## PROJEKT 2
# R-WEB-MAP-GEN-DETERMINISM-FIX-WORLD-CHANGE-DECISION-Q59

**Pytanie do właściciela: kiedy ma się zmienić sposób tworzenia świata dla danego numeru ziarna?**

**Sytuacja.** Dziś ten sam numer ziarna potrafi w przeglądarce dać różne mapy w kolejnych uruchomieniach gry. Gracz nie może więc odtworzyć świata, znając numer ziarna, ani podać numeru innemu graczowi i liczyć na tę samą mapę. Dodatkowo generowanie rzek na części numerów ziaren bywa bardzo wolne. Dla zmierzonego numeru 9 na mapie typu ziemia czekanie trwało dziś około 3–4 minut. Poprawka czasu skraca to do 19–26 sekund.

**Co zmienia się niezależnie od wariantu:**
- Zapisane gry nie zmieniają mapy. Zapis zawiera już mapę i wczytanie jej nie zmienia. Tylko zapis z uszkodzonym zapisem mapy zostanie po cichu przeliczony, a wtedy zmierzono, że około 31% pól może być innych.
- Mapy dla nowych gier zmieniają się w każdym wariancie, który wprowadza poprawkę czasu. Zmierzono, że rzeki zwykle różnią się o około 10%. Na jednej mapie typu pangea duża rzeka zmieniała się od −28% do +33% w zależności od numeru.
- Kształt i udział lądu zostały bez zmian w 10 zmierzonych mapach.

**Cel.** Wybrać, czy i kiedy świat dla tego samego numeru ziarna ma być zawsze taki sam.

**Dlaczego teraz.** Obie poprawki są gotowe i przetestowane. Decyzja blokuje ich wdrożenie.

**Czego nie sprawdzono:** mapy typu pangea i wyspy w pełnym zestawie numerów, małe mapy, najwyższy poziom rzek w przypadku wolnych numerów, działanie na urządzeniu gracza, inne cywilizacje niż rzymska.

---

**Wariant A (Rekomendowane): wprowadzić powtarzalność razem z poprawką czasu od razu.**
- *Co zobaczy gracz:* ten sam numer ziarna zawsze da tę samą mapę. Każdy numer da jednak nową mapę, różną od tej, którą gracz zna z dotychczasowych gier. Rzeki i miejsca stolic mogą się zmienić.
- *Za:* numer ziarna zawsze odtwarza świat, więc da się go udostępnić i wrócić do tej samej mapy. Gotowa zmiana jest już przetestowana, a czas generowania jest skrócony w tej samej fali.
- *Za:* jedna wspólna zmiana, bez oczekiwania na inne prace.
- *Przeciw:* znane graczowi mapy dla dotychczasowych numerów zmienią się wszystkie naraz.
- *Przeciw:* planowana zmiana rzek (Q55/Q56) zmieni mapy ponownie, więc gracz zobaczy dwie zmiany świata.
- *Konsekwencja implementacyjna:* gotowa; zmiana w dwóch plikach generatora map razem z poprawką czasu i testami.
- *Konsekwencja testowa:* dołączone testy powtarzalności mapy. Wcześniejsze testy automatyczne nie wykazały problemu, bo błąd pojawia się w przeglądarce. Poprawkę potwierdzono pomiarem w przeglądarce Chromium, a nie na urządzeniu gracza (nie zmierzono). Test czasu pada przy dużym obciążeniu maszyny, a przy niskim obciążeniu nie zmierzono go ponownie.

**Wariant B: wprowadzić tylko poprawkę czasu, powtarzalność zostawić na później.**
- *Co zobaczy gracz:* mapa zmieni się nieznacznie tylko tam, gdzie generowanie było dotąd wyjątkowo wolne. Dla pozostałych numerów świat pozostaje taki jak dotąd.
- *Za:* znane mapy w większości zostają bez zmian, a długie oczekiwanie znika.
- *Za:* najmniejsza zmiana dla gracza i najprostsza do przyjęcia.
- *Przeciw:* ten sam numer ziarna nadal może dać różne mapy, więc problem zgłaszany przez gracza pozostaje.
- *Przeciw:* udostępnianie numerów ziaren nadal nie daje gwarancji tego samego świata.
- *Przeciw:* powtarzalność i tak trzeba będzie wprowadzić później, czyli zmiana świata nastąpi drugi raz.
- *Konsekwencja implementacyjna:* poprawkę czasu trzeba wydzielić z gotowej zmiany. Istnieje już jako osobna poprawka, ale wymaga przygotowania.
- *Konsekwencja testowa:* testy czasu generowania rzek. Test czasu nie został ponownie zmierzony przy niskim obciążeniu maszyny (nie zmierzono).

**Wariant C: wprowadzić powtarzalność dopiero razem z planowaną zmianą rzek (Q55/Q56), żeby świat zmienił się raz.**
- *Co zobaczy gracz:* teraz nic się nie zmienia. Później, w jednej aktualizacji, świat zmieni się raz, a ten sam numer ziarna będzie od tego momentu zawsze dawał tę samą mapę.
- *Za:* jedna zmiana świata zamiast dwóch, a gracz nie przyzwyczaja się do kolejnych przesunięć.
- *Za:* rzeki i tak się zmienią, więc gracz nie traci już znanej mapy, której nie zmieniłaby sama zmiana rzek.
- *Przeciw:* powtarzalność ustawień i numerów ziaren pojawi się dopiero po zakończeniu innych prac. Termin nie został oszacowany.
- *Przeciw:* do czasu zmiany gracz nadal nie może odtworzyć świata po numerze ziarna, a wolne generowanie pozostaje do czasu wdrożenia poprawki czasu tylko jeśli ją wcześniej wydzielimy.
- *Przeciw:* decyzja zależy od dwóch innych zmian rzek, których zakres i zatwierdzenie nie są jeszcze ustalone.
- *Konsekwencja implementacyjna:* czekanie na zakończenie prac nad rzekami i Q61, potem sekwencyjne wdrożenie w tym samym pliku generatora w jednej fali zmian.
- *Konsekwencja testowa:* testy powtarzalności mapy jak w wariancie A, plus testy zmian rzek z kolejnej aktualizacji. Zakres tych testów nie jest jeszcze znany (nie zmierzono).

**Rekomendacja: wariant A.** Gotowa zmiana rozwiązuje problem powtarzalności już teraz i usuwa długie oczekiwanie na części numerów. Wariant C byłby mniej zmian dla gracza, ale odsuwa powtarzalność na czas nieokreślony i zależy od prac, których nie oszacowano. Jeśli zmiana świata dla znanych numerów ma być jak najmniejsza w czasie, wybierz C. Jeśli ma być najszybsza, wybierz A. Wariant B zostawia problem, który gracz zgłasza.

**Szczegóły (dla orkiestratora, nie do czytania przez gracza):** RUN R-WEB-MAP-GEN-DETERMINISM-FIX-WORLD-CHANGE-DECISION-Q59, źródło FAKTY.md w `dyspozycje/autobot/runs/R-WEB-MAP-GEN-DETERMINISM-FIX-WORLD-CHANGE-DECISION-Q59/`, kandydat 227ffc9e1. Mapowanie wariantów: tu A = wariant C z FAKTY (czekanie na RIVQ55C/RIVQ56A i Q61), tu B = wariant A z FAKTY (determinizm teraz), tu C = wariant B z FAKTY (tylko poprawka czasu). Zmierzone czasy: ziemia ziarno 123: 13 s baza, 270 s po samej powtarzalności, 26–33 s po obu; ziarno 9: 166–238 s baza, 19–26 s po obu. Test czasu pada pod dużym obciążeniem. Przedistniejące: pangea 4 z 5 ziaren ma niepoprawny wskaźnik wypełnienia na bazie i kandydacie.

## SĘDZIA
## Naruszenia

**PROJEKT 1**
- Wymyślony termin: "za kilka tygodni rzeki zmienią się drugi raz". FAKTY nie podaje terminu ani czasu pracy.
- Dwa zdania przypisują wariantowi więcej, niż pokazują FAKTY. "Reszta map pozostaje jak dziś" przy samej poprawce czasu jest mocniejsze niż "mapa zmieni się nieznacznie tylko tam, gdzie była patologia czasu". "Pomiary dotyczą 10 map (rzymska cywilizacja, ziarna 1, 9, 123)" łączy 10 map z konkretnymi ziarnami, a FAKTY tego nie mówi.
- Brakuje zmierzonych skutków dla gracza. Nie ma informacji, że kształt i udział lądu są bez zmian, że rzeki zmieniają się zwykle o około 10% (największa zmierzona rozbieżność: dużej rzeki −28% do +33%) i że zmieniają się miejsca stolic. Nie ma też przypadku uszkodzonego zapisu mapy (31% pól innych).
- Brakuje wzmianki, że test czasu pada pod dużym obciążeniem. Wypełniacz w teście wariantu A ("Nie zmierzono, czy czekanie zmienia wynik testów") nic nie mówi.
- Drobna nieścisłość: "inny silnik przeglądarkowy" dla środowiska serwerowego (w FAKTY to silnik serwerowy).
- Wariant A mówi "szybsze od razu po tej zmianie" i jednocześnie każe czekać. Nie wyjaśnia, że poprawka czasu wchodzi razem z powtarzalnością.
- Rekomendacja i kolejność zgodne z FAKTY. Mapowanie liter na oznaczenia z FAKTY jest podane poprawnie w "Szczegóły".
- Brak żargonu w treści wariantów. Nie twierdzi, że problem zgłoszony przez właściciela został odtworzony.

**PROJEKT 2**
- Rekomenduje A, czyli powtarzalność od razu. Rekomendacja w FAKTY to wariant C: czekać i wdrożyć razem z Q55/Q56, żeby świat zmienił się raz. Jeśli właściciel chce szybciej, wtedy A. To jest naruszenie głównej zasady.
- Mapowanie w "Szczegóły" jest sprzeczne z treścią. Treść ma A = powtarzalność od razu, B = tylko czas, C = czekanie. Szczegóły mówią "A = wariant C z FAKTY, B = A z FAKTY, C = B z FAKTY".
- Zakazany żargon w treści: "fali" ("w tej samej fali", "w jednej fali zmian"), a także "Q55/Q56" w treści wariantu, "Chromium", "dwóch plikach generatora", "pangea". Wstawka "dla orkiestratora, nie do czytania przez gracza" to meta-uwaga o procesie.
- Przesada: "Mapy dla nowych gier zmieniają się w każdym wariancie, który wprowadza poprawkę czasu... rzeki różnią się o ~10%". Te 10% dotyczą poprawki powtarzalności. Sama poprawka czasu zmienia mapę tylko tam, gdzie była patologia czasu.
- Wymyślone lub niewynikające z FAKTY twierdzenia:
  - "zakres i zatwierdzenie nie są jeszcze ustalone";
  - "gracz nie traci już znanej mapy, której nie zmieniłaby sama zmiana rzek" (bezsensowne);
  - "problem zgłaszany przez gracza" (FAKTY mówi o pomiarze, nie o zgłoszeniu);
  - "wolne generowanie pozostaje... tylko jeśli ją wcześniej wydzielimy" (zagmatwane).
- Zamykające zdanie rekomendacji jest sprzeczne wewnętrznie ("jeśli ma być najszybsza, wybierz A", a rekomendacja ma wskazywać jedną opcję zgodnie z FAKTY).
- Zalety: podaje 19–26 s i 3–4 min dla ziarna 9 oraz próg uszkodzonego zapisu (31%). Wzmianki o niezmierzonych obszarach są poprawne.

Zwyciezca: SYNTEZA (baza: PROJEKT 1, uzupełniony o poprawne zmierzone skutki z PROJEKTU 2, bez wymyślonych terminów i bez żargonu)

## Pytanie finalne

### R-WEB-MAP-GEN-DETERMINISM-FIX-WORLD-CHANGE-DECISION-Q59
**Czy i kiedy gracz ma dostać mapy, które dla tego samego numeru ziarna zawsze wyglądają tak samo?**

**Sytuacja.** Dziś ten sam numer ziarna mapy potrafi w przeglądarce dać różne światy: inny układ rzek i inne miejsca stolic. Gracz nie może więc odtworzyć świata, znając numer, ani podać go innemu graczowi. Gotowa poprawka sprawia, że ten sam numer zawsze daje ten sam świat. Płacimy za to tym, że każdy numer da inną mapę niż dotąd. Kształt lądu i jego udział zostały bez zmian na wszystkich dziesięciu zmierzonych mapach. Zmienia się głównie sieć rzek: zwykle o około jedną dziesiątą, a największa zmierzona zmiana to jedna duża rzeka na mapie z jednym wielkim lądem, od 28 na 100 mniej do 33 na 100 więcej w zależności od numeru. Zmieniają się też miejsca stolic.

Równolegle poprawiono bardzo wolne tworzenie rzek na części numerów. Dla numeru 9 na mapie typu ziemia czekanie trwa dziś od około 2,8 do 4 minut, po poprawce 19–26 sekund. Dla numeru 123 samo wprowadzenie powtarzalności wydłużyłoby czekanie z około 13 sekund do około 270 sekund, dlatego obie poprawki wchodzą razem (po obu: 26–33 sekund). W sprawdzeniu 20 numerów na dwóch typach map typowy czas to 0,76–0,79 dzisiejszego, a najgorszy numer ok. 2,4–2,5 razy dłużej niż dzisiejszy typowy. Żaden nie przekroczył pięciokrotności.

**Zapisane gry (we wszystkich wariantach):** zapis z obecnej wersji zawiera zapisaną mapę i po wczytaniu świat się nie zmienia. Tylko uszkodzony zapis mapy zostałby po cichu przeliczony od nowa, a wtedy zmierzono, że około 31 na 100 pól wyglądałoby inaczej. Zapisy starsze niż obecna wersja są już odrzucane.

**Cel.** Wybrać, w jakim momencie gracz zobaczy powtarzalne mapy, tak aby świat zmienił się jak najmniej razy.

**Dlaczego teraz.** Gotowa poprawka czeka na decyzję. Zaplanowana zmiana rzek i tak zmieni mapy, więc kolejność trzeba ustalić przed wdrożeniem.

**Wariant A (Rekomendowane): poczekać na zaplanowaną zmianę rzek i wprowadzić powtarzalność razem z nią.**
- Co zobaczy gracz: na razie nic się nie zmienia. Później, jednorazowo, świat się zmienia i od tej chwili ten sam numer ziarna zawsze daje tę samą mapę. Szybsze tworzenie rzek wchodzi razem z tą zmianą.
- Za: gracz widzi zmianę świata raz zamiast dwóch.
- Za: nie ma etapu pośredniego, w którym część map zmieniła się, a część nie.
- Przeciw: do tego czasu gracz nadal nie może odtworzyć świata po numerze, a bardzo wolne tworzenie rzek na części numerów zostaje.
- Przeciw: termin zależy od zakończenia zmiany rzek i dwóch innych tematów rzecznych, a w danych nie ma terminu (nie oszacowano).
- Konsekwencja implementacyjna: wdrożenie w tym samym miejscu generatora map po zakończeniu zmiany rzek, jedna wspólna integracja gotowej poprawki.
- Konsekwencja testowa: testy powtarzalności mapy i czasu tworzenia rzek wchodzą razem ze zmianą rzek. Test czasu pada pod dużym obciążeniem maszyny, a przy niskim nie zmierzono go ponownie.

**Wariant B: wprowadzić powtarzalność od razu, razem z poprawką szybkości.**
- Co zobaczy gracz: od razu ten sam numer ziarna daje ten sam świat. Każdy numer daje jednak inną mapę niż dotąd. Zmieniają się rzeki i miejsca stolic.
- Za: gracz może odtwarzać i udostępniać światy po numerze.
- Za: czas oczekiwania na wolnych numerach skraca się od razu, a gotowa zmiana jest przetestowana.
- Przeciw: świat zmieni się teraz, a po zakończeniu zmiany rzek zmieni się po raz drugi.
- Przeciw: sprawdzono tylko mapy rzymskiej cywilizacji, jedno ziarno 1 i skan 20 numerów (typy map z jednym wielkim lądem i wyspami nie zostały w skanie zmierzone); nie zmierzono małych map ani gry na urządzeniu gracza.
- Konsekwencja implementacyjna: gotowa zmiana (dwa pliki generatora map i testy) może wejść od razu.
- Konsekwencja testowa: testy powtarzalności i czasu tworzenia rzek zmieniają wynik na zielony. Wcześniej automatyczne testy tego problemu nie wychwyciły, bo działały na silniku serwerowym, a nie w przeglądarce. Test czasu pada pod dużym obciążeniem maszyny.

**Wariant C: poprawić tylko szybkość tworzenia rzek, powtarzalność odłożyć.**
- Co zobaczy gracz: mapa zmienia się nieznacznie tylko tam, gdzie tworzenie rzek było patologicznie wolne. Pozostałe numery jak dotąd (zmierzono tylko ograniczony zakres).
- Za: najmniejsza zmiana świata.
- Za: znika bardzo długie czekanie.
- Przeciw: ten sam numer ziarna nadal może dać inny świat, więc problem zostaje.
- Przeciw: powtarzalność i tak trzeba będzie wprowadzić później, więc zmiana świata nastąpi mimo to, a razem ze zmianą rzek możliwe są dwie zmiany.
- Konsekwencja implementacyjna: trzeba wydzielić samą poprawkę szybkości z gotowej zmiany. Istnieje już jako osobna poprawka.
- Konsekwencja testowa: zmieniają się testy czasu tworzenia rzek, testów powtarzalności ten wariant nie obejmuje.

**Rekomendacja: wariant A.** Gracz zobaczy jedną zmianę świata zamiast dwóch, a powtarzalność wejdzie razem z szybszym tworzeniem rzek w jednym spójnym momencie. Jeśli zależy Ci na szybszym efekcie i godzisz się na drugą zmianę świata później, wybierz B. Wariant C zostawia problem powtarzalności.

Szczegóły: Oznaczenia liter tutaj a w dokumencie źródłowym (FAKTY): A tutaj = C tam (czeka na RIVQ55C/RIVQ56A i temat Q61, jedna wspólna zmiana), B tutaj = A tam (powtarzalność od razu), C tutaj = B tam (tylko poprawka czasu). Pomiary dotyczą 10 map, przeglądarki Chromium i skanu 20 ziaren x 2 typy map. Nie zmierzono: map typu pangea i wyspy w skanie, małych map, poziomu rzek "wysoki" dla ziaren 123 i 9, ponownego pomiaru przy niskim obciążeniu, powtórzenia na urządzeniu gracza, innych cywilizacji niż rzymska. Przedistniejące: pangea 4 z 5 ziaren ma niepoprawny wskaźnik wypełnienia na bazie i kandydacie identycznie (kandydat 227ffc9e1).
