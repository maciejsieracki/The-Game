## Naruszenia

**PROJEKT 1**
- Sekcja "Dlaczego teraz" twierdzi, że "Zgłoszenie dotyczy właśnie tej sytuacji". FAKTY mówią, że zgłoszenia nie odtworzono, a pełny stos to tylko jedyne zmierzone obejście. To przesadna pewność.
- Wariant B: zdanie "Wstrzymanie narodzin po zakupie przestaje być potrzebne" jest niepoparte. Zakup sprawdzany w chwili kupna nie wyklucza zapełnienia pola między zakupem a narodzinami (zmierzono przy około 499–500 po zakupie). Nie zmierzono, czy B usuwa ciche czekanie w tym przypadku.
- Wariant B: kontr-argument "gracz nie kupi generała także wtedy, gdy stolica zapełniłaby się dopiero po narodzinach" jest niejasny i nie wynika z FAKTY.
- Wariant C: twierdzenie, że istnieje sprawdzenie "generał rodzi się w stolicy przy pełnym stosie", które przestanie obowiązywać, nie ma oparcia w FAKTY. To wymyślony fakt o testach.
- Rekomendacja zaczyna się od "Kod wskazuje…". To meta-odwołanie do kodu w treści pytania, a odnośnik do komentarza w kodzie ma być tylko w linii "Szczegóły". W rekomendacji padają też sformułowania spoza FAKTY ("zanim gracz w ogóle sprawdzi sytuację").
- "Widok stolicy" w wariancie A to element interfejsu, o którym FAKTY nie wspominają. Drobne.
- Sekcja "Czego nie zmierzono" zawiera żargon i meta-informacje: "blokada końca tury po narodzinach jednostki w stolicy", "obejrzano 2 z 15 zrzutów", "ustawienia na poziomie maksymalnym". Drobne.
- Brak szacunków czasu pracy. Kolejność jest poprawna: A rekomendowany jest pierwszy, a rekomendacja stoi na końcu.

**PROJEKT 2**
- Kolejność jest błędna. Rekomendowany wariant B stoi na drugim miejscu, a rekomendowany ma być pierwszy.
- Wariant A ma w nagłówku "(zmierzony kierunek: pokazać przyczynę)". Sformułowanie myli: nic nie zmierzono jako "kierunek".
- Wariant A: "bez zwolnienia miejsca generał nie pojawi się wcale". FAKTY podają tylko czekanie co najmniej 4 tury, więc to przesada.
- Rekomendacja: "generał, który może czekać bez końca". To ta sama przesadna pewność.
- Wariant B: "przy 499–500 jednostek zakup zostanie zablokowany, choć generał mógłby pojawić się po kilku turach". Zmierzono tylko brak narodzin przez co najmniej 4 tury. Niepoparte jest też to, że generał "mógłby się pojawić". Zdanie jest sprzeczne z opisem sprawdzania miejsca w chwili zakupu.
- Rekomendacja i wariant B: "Gracz nie płaci za generała, którego nie dostanie". To zbyt mocne, bo przypadek zapełnienia pola między zakupem a narodzinami nie został zmierzony dla B.
- "Dlaczego teraz": "Opisany przypadek jest w grze realny tylko przy pełnej stolicy". To przesada, bo zgłoszenia nie odtworzono.
- "Okno generałów" w wariancie A to element interfejsu spoza FAKTY. Wariant C: wzmianka o istniejącym sprawdzeniu czekania przy pełnym polu jest wymyślonym faktem o testach.
- Linia "Szczegóły" zawiera fakty o grze (limit pola, czasy narodzin) zamiast odnośników do tematów źródłowych i pomiarów. Brak odnośnika do R-WEB-ARMY-STACK-LIMIT-Q1.
- "Nie zmierzono" zawiera meta ("obejrzano 2 z 15 zrzutów"). Drobne. Brak szacunków czasu pracy.

Zwycięzca: SYNTEZA (baza Projekt 1, z usuniętymi przesadami i wymyślonymi twierdzeniami obu projektów; framing "Co zobaczy gracz" z Projektu 2)

## Pytanie finalne

**Temat:** R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-Q48

**Pytanie:** Co ma się dziać, gdy w stolicy stoi już pełne 500 jednostek, a gracz chce zwerbować generała?

**Sytuacja:** W epoce Żelaza zgłoszono, że nie da się zwerbować drugiego generała. W żywej grze tego nie udało się odtworzyć: przy zwykłym stanie armii zakup drugiego i trzeciego generała przechodzi (także po zapisie i wczytaniu), a czwarty jest odrzucany, bo limit w tej epoce to trzech generałów żywych lub zamówionych. Jedyna sprawdzona sytuacja, w której generał nie pojawia się po zakupie, to pełne pole stolicy (limit jednego pola to 500 jednostek). Wtedy:
- Gdy pole jest pełne przed zakupem, zakup zostaje odrzucony z komunikatem, że armia nie może mieć więcej niż 500 jednostek.
- Gdy w chwili zakupu jest jeszcze miejsce, ale pole zapełni się przed narodzinami (zmierzono przy około 499–500 jednostek), zakup zostaje przyjęty i gracz płaci, a generał nie pojawia się przez co najmniej 4 tury. Gra nie pokazuje przy tym żadnego komunikatu. Według komentarza w kodzie to wstrzymanie narodzin jest zamierzone.
- Przycisk „Rekrutuj” pozostaje aktywny także wtedy, gdy zakup został odrzucony.

**Cel:** Ustalić, jak gra ma się zachowywać przy pełnym polu stolicy, żeby gracz wiedział, czy zapłacił i kiedy może spodziewać się generała.

**Dlaczego teraz:** Zgłoszenia właściciela nie udało się odtworzyć w zwykłej grze, więc pełne pole stolicy jest jedyną zmierzoną sytuacją, w której gracz płaci za generała bez żadnej informacji. Jak często pełna stolica zdarza się w typowej partii, nie zmierzono.

**Warianty:**

**A (Rekomendowane): Gra pokazuje powód i czeka na miejsce.**
- Co zobaczy gracz: przycisk „Rekrutuj” wyjaśnia, dlaczego zakup nie jest możliwy lub dlaczego generał może się opóźnić. Po zakupie przy zapełnionej stolicy gracz widzi komunikat, że generał czeka na wolne miejsce w stolicy. Zasady narodzin zostają jak dziś.
- Za: gracz wie, co się dzieje, i nie zostaje z cichym czekaniem.
- Za: zasady gry nie zmieniają się, zostaje zamierzone wstrzymanie narodzin.
- Przeciw: gracz nadal płaci z góry za generała, który może czekać.
- Przeciw: przy pełnej stolicy generał nie pojawia się od razu, a miejsce musi zwolnić sam gracz. Jak długo generał może czekać, zmierzono tylko do granicy co najmniej 4 tur.
- Konsekwencja implementacyjna: dodać komunikaty przy przycisku „Rekrutuj” i po zakupie oraz informację o czekaniu. Zasada wstrzymania narodzin pozostaje bez zmian.
- Konsekwencja testowa: sprawdzenia odrzuconego zakupu i wstrzymanej rekrutacji rozszerzone o komunikaty; sprawdzenia narodzin pozostają bez zmian.

**B: Zakup niemożliwy, gdy w stolicy nie ma miejsca.**
- Co zobaczy gracz: gdy w chwili zakupu na polu stolicy nie ma miejsca, zakup jest odrzucany od razu, z jasnym komunikatem, a opłata nie jest pobierana. Generała można kupić dopiero po zwolnieniu miejsca.
- Za: gracz nie płaci za generała, którego w tej chwili nie ma gdzie umieścić.
- Za: od pierwszego kliknięcia wiadomo, czy zakup się uda.
- Przeciw: gracz musi najpierw zwolnić miejsce w stolicy, zanim cokolwiek kupi.
- Przeciw: nie zmierzono, czy ten wariant usuwa ciche czekanie, gdy pole zapełni się dopiero po zakupie, a przed narodzinami.
- Konsekwencja implementacyjna: sprawdzać miejsce na polu stolicy przed pobraniem opłaty, ustawić stan przycisku według tego samego sprawdzenia i dodać komunikat odrzucenia. Czy wstrzymanie narodzin po zakupie nadal byłoby potrzebne, nie zmierzono.
- Konsekwencja testowa: sprawdzenia zakupu przy pełnym polu zmienią się, bo przyjęcie zakupu z czekaniem przestanie być oczekiwane. Sprawdzenia narodzin pozostają bez zmian.

**C: Generał pojawia się na sąsiednim wolnym polu.**
- Co zobaczy gracz: gdy pole stolicy jest pełne, zakup zostaje przyjęty, a generał rodzi się na wolnym polu obok stolicy. Nie czeka i nie wymaga zwalniania miejsca.
- Za: gracz dostaje generała bez czekania.
- Za: nie trzeba zwalniać miejsca w stolicy.
- Przeciw: generał pojawia się poza stolicą, co zmienia dotychczasową zasadę, że rodzi się w stolicy, i może zaskoczyć gracza.
- Przeciw: trzeba ustalić, które pole jest sąsiednie i co się dzieje, gdy wszystkie są zajęte. Skutki przy oblężeniu stolicy nie zmierzono.
- Konsekwencja implementacyjna: zmienić zasadę narodzin (wybór wolnego sąsiedniego pola, komunikat o miejscu narodzin, obsługa sytuacji bez wolnych pól).
- Konsekwencja testowa: pojawią się nowe sprawdzenia miejsca narodzin i zajętych sąsiednich pól; sprawdzenia oczekujące narodzin wyłącznie w stolicy przy pełnym polu przestaną obowiązywać.

**Rekomendacja: A.** Wstrzymanie narodzin przy pełnym polu stolicy jest w grze zamierzone, więc A zachowuje obecne zasady i dodaje tylko to, czego gracz dziś nie widzi: powód i informację o czekaniu. B zmienia zasady zakupu, a nie zmierzono, czy rozwiązuje przypadek zapełnienia pola po zakupie. C zmienia samą zasadę, że generał rodzi się w stolicy.

**Czego nie zmierzono:** częstość pełnej stolicy w typowej partii; to, jak komunikaty wypadają w oczach gracza (obejrzano tylko część zrzutów, 2 z 15); zachowanie przy oblężeniu stolicy przez wroga; ustawienia na najwyższym poziomie.

**Szczegóły:** R-WEB-IRON-COMMANDER-FULL-STACK-FEEDBACK-Q48; źródła: R-WEB-IRON-COMMANDER-SECOND-RECRUIT-AUDIT-Q1 i R-WEB-IRON-COMMANDER-BIRTH-SIDE-Q2; pomiary w żywej grze (Chromium, epoka Żelaza, Praca 100) na wersji po FALI 952; komentarz w kodzie o wstrzymaniu narodzin: R-WEB-ARMY-STACK-LIMIT-Q1; generał rodzi się 1–2 tury po zakupie (zdarzało się 2–3).