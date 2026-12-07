## Pytanie finalne

**Temat:** R-WEB-NEWGAME-WIZARD-AI-OPPONENTS-MAX-IGNORED-DECISION-Q93

**Pytanie:** Ilu komputerowych rywali ma pojawić się na mapie, gdy w kreatorze nowej gry wybierzesz więcej rywali, niż gra dziś tworzy?

**Sytuacja:** Kreator nowej gry pozwala zaznaczyć do czternastu komputerowych rywali, bo w grze jest piętnaście cywilizacji. Gdy zaznaczono czternastu, świat powstał z siedmioma rywalami, czyli dokładnie tak samo jak przy braku wyboru. Zmierzono tylko ten jeden przypadek. Wyborów trzech, pięciu i dziesięciu rywali nie zmierzono, więc nie wiadomo, czy tam też powstaje siedmiu. Nie zmierzono też, jak wygląda rozgrywka, w której gracz oczekuje więcej rywali, niż dostaje.

**Cel:** Ustalić, czy liczba rywali wybrana w kreatorze ma decydować o liczbie rywali na mapie i jak kreator ma o tym informować gracza.

**Dlaczego teraz:** Kreator pokazuje wybór, którego gra przy zaznaczeniu czternastu rywali nie dotrzymała. Dopóki to nie jest rozstrzygnięte, gracz może planować rozgrywkę na podstawie opcji, która nie zmienia świata.

**Wariant A (Rekomendowane): Wybór działa. Świat tworzy tylu komputerowych rywali, ilu zaznaczono, do czternastu.**
- Co zobaczy gracz: po zaznaczeniu dziesięciu rywali na mapie jest dziesięć komputerowych cywilizacji. Po zaznaczeniu czternastu jest ich czternastu, czyli dwa razy więcej niż dziś.
- Za: kreator mówi prawdę, a gracz dostaje to, co wybrał.
- Za: gracz, który chce zatłoczonej, dużej rozgrywki, może ją dostać.
- Przeciw: przy czternastu rywalach mapa może być znacznie bardziej zatłoczona, co może zmienić trudność początku gry. Nie zmierzono.
- Przeciw: tworzenie świata i rozpoczęcie gry mogą trwać dłużej. Nie zmierzono.
- Konsekwencja implementacyjna: zmiana tworzenia świata tak, aby liczba rywali pochodziła z wyboru gracza zamiast stałej liczby siedem. Dotyka to tworzenia mapy i przekazywania wyboru z kreatora do gry.
- Konsekwencja testowa: potrzebny pomiar liczby rywali na mapie po rozpoczęciu gry dla wyboru trzech, siedmiu i czternastu rywali (dziś jest tylko czternastu) oraz pomiar czasu rozpoczęcia gry. Zmienią się testy kreatora i tworzenia świata, które zakładają siedmiu rywali.

**Wariant B: Kreator pozwala wybrać najwyżej siedmiu rywali, czyli tyle, ile świat tworzy dziś.**
- Co zobaczy gracz: w kreatorze liczba rywali kończy się na siedmiu, a na mapie jest ich tyle, ile zaznaczono.
- Za: kreator przestaje pokazywać wybór, którego gra nie realizuje.
- Za: mapa i rozpoczęcie gry pozostają takie, jakie gracz zna.
- Przeciw: gracz nie zyska możliwości zagrania z ośmioma do czternastu rywali.
- Przeciw: w grze nadal jest mniej rywali, niż pozwala liczba piętnastu cywilizacji.
- Konsekwencja implementacyjna: zmiana górnej granicy wyboru i opisu opcji w kreatorze. Tworzenie świata pozostaje bez zmian.
- Konsekwencja testowa: testy kreatora muszą sprawdzać nową górną granicę siedem. Testy tworzenia świata bez zmian.

**Wariant C: Wybór zostaje do czternastu, a kreator przy wyborze pokazuje wyraźną informację, że powstanie siedmiu rywali.**
- Co zobaczy gracz: przy zaznaczaniu liczby rywali pojawi się napis, że na mapie będzie ich siedmiu, niezależnie od zaznaczenia.
- Za: gracz wie, na co się umawia.
- Za: tworzenie świata i rozpoczęcie gry pozostają bez zmian.
- Przeciw: opcja zostaje w menu, ale nie zmienia świata.
- Przeciw: gracz, który chce dużej rozgrywki, nadal jej nie dostanie.
- Konsekwencja implementacyjna: dodanie napisu przy wyborze liczby rywali w kreatorze oraz ustalenie jego treści. Tworzenie świata pozostaje bez zmian.
- Konsekwencja testowa: zmieni się test treści kreatora. Testy tworzenia świata bez zmian.

**Rekomendacja: Wariant A.** To jedyny wariant, po którym wybór w kreatorze naprawdę decyduje o rozgrywce i zachowuje się możliwość dużej gry. Wariant B usuwa rozbieżność, ale kosztem tej możliwości. Wariant C zostawia opcję, która niczego nie zmienia, i tylko ją opisuje. Koszt wariantu A (tłok na mapie i czas rozpoczęcia gry) nie jest zmierzony, a pomiar obejmie tylko wybór trzech, siedmiu i czternastu rywali, więc po decyzji warto go wykonać przed wdrożeniem.

Szczegóły: runs/R-WEB-SETTINGS-ADMINISTRATORS-WIZARD-Q1 i runs/R-WEB-NEWGAME-WIZARD-REMAINING-SETTINGS-MEASURE-Q1 (raport Final Control, commit 14404b15f); runs/R-WEB-NEWGAME-WIZARD-SETTINGS-WIRING-AUDIT-Q1 (raport r5, commit c50096ee5); rejestr: wpis K-AI-MAX-IGNORED. W tym samym pomiarze dwa sprawdzenia nie przeszły, zgodnie z tym, że wybór był ignorowany.