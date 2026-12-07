## Pytanie finalne

### R-WEB-NEWGAME-WIZARD-LAND-80-GENERATION-TIME-DECISION-Q94

**Pytanie:** Jak długi start gry gracz ma akceptować po wybraniu ustawienia „80 procent lądu” i czy samo to ustawienie ma prawo wydłużać start?

**Sytuacja:** Gracz, który w nowej grze wybierze 80 procent lądu, dostaje w pomiarze mapę z ok. 77 na 100 pól lądu. Tworzenie takiej mapy trwało w pomiarze ok. 11 minut poza przeglądarką i ok. 36 minut w przeglądarce. Zgłoszenie podawało ponad 15 minut, więc dokładne liczby różnią się między źródłami, ale rzędy wielkości się zgadzają. Nie ustalono, czy pomiar był jednorazowy, czy powtarzany. Po ostatniej poprawce tworzenie map przyspieszyło ok. dwa razy na jednym typie mapy (świat z jednym wielkim lądem, rozmiar Standardowy, ta sama mapa). Dla ustawienia 80 procent lądu czasu po tej poprawce nie zmierzono.

**Czego nie zmierzono:** czas dla innych rozmiarów mapy i innych numerów mapy, start na zwykłym komputerze gracza, wpływ ustawienia na rozgrywkę po stworzeniu mapy oraz czas dla 80 procent lądu po ostatniej poprawce.

**Cel:** Ustalić, jak długie czekanie na start gracz akceptuje za ustawienie 80 procent lądu i czy to ustawienie może wydłużać start.

**Dlaczego teraz:** Start w przeglądarce przy tym ustawieniu mógł trwać ok. 36 minut (pomiar sprzed ostatniej poprawki). Nie wiadomo, o ile jest krótszy po niej, więc od tej decyzji zależy, czy zlecać dalsze przyspieszanie, zostawić stan obecny, czy zmieniać obietnicę ustawienia.

**Warianty:**

**C. Ta sama mapa dla tego samego numeru mapy, tworzenie mapy przyspieszone (Rekomendowane).**
- Co zobaczy gracz: tę samą mapę, jaką dostałby dziś przy tym samym ustawieniu i numerze mapy (tzn. nadal ok. 77 na 100 pól lądu w zmierzonym przypadku), ale z krótszym czekaniem. O ile krótszym: nie zmierzono.
- Za: gracz nie traci lądu i nie zmienia się opis ustawienia.
- Za: na jednym typie mapy czas już spadł ok. dwa razy, więc kierunek jest sprawdzony w części przypadków.
- Przeciw: skala skrócenia dla 80 procent lądu jest nieznana i start może nadal być długi.
- Przeciw: identyczność mapy dla tego samego numeru trzeba dopiero potwierdzić przy każdej kolejnej zmianie.
- Konsekwencja implementacyjna: kolejne przyspieszenie samego tworzenia mapy bez zmiany jej wyniku, jako osobne zadanie techniczne. Dotyczy tylko etapu tworzenia mapy po wyborze ustawienia, nie zasad gry ani menu.
- Konsekwencja testowa: nowe sprawdzenie, że mapa dla tych samych ustawień i numeru jest identyczna przed i po zmianie. Do wykonania nowy pomiar czasu dla 80 procent lądu w przeglądarce, na dwóch rozmiarach mapy i trzech numerach mapy.

**A. Bez zmian.**
- Co zobaczy gracz: mapę z ustawienia 80 procent lądu (w pomiarze ok. 77 na 100 pól lądu) i start, który w przeglądarce mógł trwać ok. 36 minut (pomiar sprzed ostatniej poprawki).
- Za: nic nie trzeba zmieniać w grze ani w opisie ustawienia.
- Za: gracz nadal dostaje mapę z dużą ilością lądu, tak jak dziś.
- Przeciw: start w przeglądarce może trwać dziesiątki minut.
- Przeciw: w pomiarze mapa miała mniej lądu (ok. 77 na 100), niż wskazuje nazwa ustawienia (80 procent). Zmierzono to na jednym przypadku.
- Konsekwencja implementacyjna: brak zmian w grze.
- Konsekwencja testowa: bez zmian w sprawdzeniach. Brakujący pomiar czasu dla 80 procent lądu po ostatniej poprawce nadal do wykonania.

**B. Ustawienie obniża docelowy udział lądu, żeby start był krótszy.**
- Co zobaczy gracz: po wybraniu 80 procent lądu mapę z mniejszą ilością lądu, niż zapowiada ustawienie, i krótszy start. O ile krótszy: nie zmierzono.
- Za: krótszy start bez ingerowania w sposób tworzenia mapy.
- Za: opis ustawienia można uczciwie dopasować do tego, co gracz dostaje.
- Przeciw: mapa nie zgadza się z tym, co gracz wybrał.
- Przeciw: zmienia się obietnica ustawienia dla graczy, którzy lubią dużo lądu.
- Konsekwencja implementacyjna: zmiana sposobu liczenia udziału lądu oraz opisu ustawienia w menu nowej gry. Nową wartość udziału lądu trzeba dopiero ustalić.
- Konsekwencja testowa: sprawdzenia udziału lądu i opisu ustawienia trzeba dopasować (pełnej listy nie ustalono). Do wykonania pomiar czasu dla nowego udziału lądu.

**Rekomendacja:** Wariant C. Zachowuje mapę, którą gracz dostaje dziś, nie odbiera mu lądu i ma szansę skrócić czekanie, a dla jednego typu mapy kierunek został już potwierdzony. Pewności co do skali skrócenia dla 80 procent lądu nie ma, bo tego nie zmierzono. Dlatego warto najpierw wykonać brakujący pomiar (w przeglądarce, dwa rozmiary mapy, trzy numery mapy). Wariant A zostawia czas, który w pomiarze był bardzo długi. Wariant B zmienia obietnicę ustawienia, więc nie powinien być wybierany tylko dla szybkości.

Szczegóły: fakty dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/FAKTY-3-udzial-ladu-80-czas.md; pomiary runs/R-WEB-SETTINGS-ADMINISTRATORS-WIZARD-Q1 i runs/R-WEB-NEWGAME-WIZARD-REMAINING-SETTINGS-MEASURE-Q1 (commit 14404b15f); rejestr K-LAND80-CZAS; przyspieszenie: FALA 969.