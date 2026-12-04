# Turniej C-018 Q62

## PROJEKT 1
# Pytanie ABC: koniec tury klawiszem N przy otwartym oknie

**Temat:** R-WEB-ENDTURN-MODAL-KEYBOARD-END-TURN-DECISION-Q62

**Sytuacja:** Gracz może zakończyć turę klawiszem N także wtedy, gdy na ekranie jest otwarte okno audiencji dyplomatycznej, karta odkrycia technologii albo panel łączenia armii. Tura się wtedy kończy, a okno zostaje na ekranie w nowej turze. Klik myszką w przycisk „Zakończ turę” w tej sytuacji nie kończy tury, bo okno zasłania przycisk, a karta technologii i panel armii znikają po kliknięciu obok. W pomiarach na 12 przebiegach każde z trzech okien po naciśnięciu N kończyło turę. Przy zwykłym zakończeniu tury bez otwartego okna wszystkie trzy sposoby działały. Gra już blokuje koniec tury z kilku innych powodów (oferty handlowe AI do rozpatrzenia, ujemna prognoza skarbca lub spichlrza, oczekujący pokój wymuszony, otwarta bitwa, brak pierwszego miasta) i te blokady działają dla każdego sposobu zakończenia tury. Okno audiencji, technologii i łączenia armii do tej listy nie należy.

**Cel:** Ustalić, czy klawisz N ma kończyć turę pod otwartym oknem, i jeśli nie, co ma się wtedy stać.

**Dlaczego teraz:** Gracz może przypadkiem nacisnąć N i stracić możliwość zajęcia się oknem w bieżącej turze. Nie wiadomo jeszcze, czy to realnie kosztuje gracza treść okna. Decyzja wpływa na to, czy w dalszych testach i poprawkach trzeba pilnować tego przypadku.

**Warianty:**

**A. Koniec tury zablokowany, dopóki okno jest otwarte (Rekomendowane).** Klawisz N nie kończy tury, dopóki gracz nie zamknie audiencji, karty technologii albo panelu łączenia armii. Gracz zobaczy komunikat z prośbą o zamknięcie okna.
- Za: zachowuje się tak samo jak dziś klik myszką, więc gra będzie spójna niezależnie od sposobu zakończenia tury.
- Za: gracz nie traci przez przypadek treści okna, którego nie zdążył przeczytać ani rozstrzygnąć.
- Przeciw: gracz, który chce zakończyć turę pod otwartym oknem, musi najpierw je zamknąć, czyli zrobić jeden dodatkowy krok.
- Przeciw: skutki dla ofert i negocjacji przy takim zablokowaniu nie zostały zmierzone.
- Konsekwencja implementacyjna: w części gry sprawdzającej, czy tura może się zakończyć, trzeba dodać sprawdzenie tych trzech okien i komunikat dla gracza. Zmiana dotyczy jednego miejsca w kodzie, więc jest niewielka.
- Konsekwencja testowa: pojawią się nowe sprawdzenia w teście końca tury dla każdej pary sposób zakończenia × okno oraz test blokad.

**B. Klawisz N najpierw zamyka okno, a potem kończy turę.** Jedno naciśnięcie N zamyka otwarte okno i od razu kończy turę.
- Za: gracz kończy turę jednym klawiszem, bez dodatkowego kroku.
- Za: nie trzeba czekać na zamknięcie okna ręcznie.
- Przeciw: zamknięcie okna może oznaczać utratę decyzji, którą gracz nie zdążył podjąć, np. w panelu łączenia armii.
- Przeciw: każde z trzech okien zamyka się inaczej, więc trzeba ustalić, co dokładnie znaczy zamknięcie bez utraty decyzji.
- Konsekwencja implementacyjna: dla każdego z trzech okien trzeba napisać osobną ścieżkę zamknięcia, a dla panelu łączenia armii z przyciskami rozdziel i scal ustalić, co się dzieje z niezatwierdzonym wyborem.
- Konsekwencja testowa: nowe sprawdzenia zamknięcia każdego okna przed końcem tury oraz sprawdzenie, że decyzja gracza nie przepada.

**C. Zostawić bez zmian.** Klawisz N kończy turę także przy otwartym oknie, a okno zostaje w nowej turze.
- Za: nie trzeba nic zmieniać, a gracz może zakończyć turę od razu.
- Za: zachowanie jest już sprawdzone w pomiarach i nie wprowadza nowych błędów.
- Przeciw: gracz może stracić treść okna przez przypadkowe naciśnięcie N.
- Przeciw: klik myszką i klawisz N dają różne wyniki, co może zaskakiwać.
- Konsekwencja implementacyjna: brak zmian.
- Konsekwencja testowa: brak zmian.

**Szczegóły:** pomiar na Chromium, 12 przebiegów (kontrola bez okna, 3 okna × klawisz N, klik myszką i skrót programistyczny). Karta technologii i panel armii były otwierane sztucznie w pomiarze. Droga naturalnego otwarcia nie została zmierzona. W 25 turach zwykłej gry sonda nie pokazała okna, ale w osobnej serii karta technologii w 2 z 8 tur blokowała koniec tury. Nie zmierzono wpływu na oferty i negocjacje, utraty odkrycia technologii, stanu jednostek po turze ani zachowania AI. Funkcja decydująca o końcu tury nie sprawdza żadnego z trzech okien, choć w kodzie jest podpowiedź wspominająca kartę technologii. Mówi to o zamiarze, nie o działaniu. Źródło: runs/R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1 (wynik FC: PASS-WITH-NOTES, gałąź refs/keep/MODALKEY-r1-fc, kandydat b7ab95e26), kod gry na main f3379986c.

**Rekomendacja:** A. Gracz nie traci przez przypadek okna, które ma otwarte. Zachowanie jest spójne z kliknięciem myszką, a zmiana jest mała i dobrze sprawdzalna. Wariant B wymaga ustalenia, co znaczy zamknięcie bez utraty decyzji, czego nie zmierzono. Wariant C zostawia ryzyko, które już zidentyfikowano.

## PROJEKT 2
# R-WEB-ENDTURN-MODAL-KEYBOARD-END-TURN-DECISION-Q62

**Sytuacja:** Gracz może zakończyć turę klawiszem N, także gdy na ekranie jest otwarte okno audiencji dyplomatycznej, karta odkrycia technologii albo panel łączenia armii. Tura się wtedy kończy, a okno zostaje otwarte już w nowej turze. Kliknięcie przycisku „Zakończ turę” przy takim oknie nic nie daje: okno zasłania przycisk, a karta technologii i panel armii zamykają się po kliknięciu poza nimi, więc tura się nie kończy. Gdy żadne okno nie jest otwarte, oba sposoby kończą turę. Dziś gra już blokuje koniec tury przy kilku innych sytuacjach: oferty handlowe AI czekające na rozpatrzenie, ujemna prognoza skarbca lub spichlerza, wymuszony pokój, otwarta bitwa i brak pierwszego miasta.

**Cel:** Ustalić, czy klawisz N ma przy otwartym oknie kończyć turę jak dziś, czy zachowywać się inaczej.

**Dlaczego teraz:** Gracz może przypadkiem nacisnąć N i zakończyć turę, zanim przeczyta ofertę albo wybierze technologię. Wiadomo, że okno zostaje w nowej turze. Nie wiadomo, czy przez to gracz traci jego treść.

**Warianty:**

**A — Klawisz N nie kończy tury, dopóki okno jest otwarte (Rekomendowane).** Przy otwartej audiencji, karcie technologii albo panelu armii gracz zobaczy komunikat z prośbą o zamknięcie okna. Tura zakończy się dopiero po zamknięciu. Klik myszą zachowuje się tak samo już dziś.
- Za: gracz nie zakończy tury przypadkiem pod oknem, którego nie przeczytał.
- Za: klawisz i mysz zachowują się tak samo, a okno nie trafia do nowej tury bez decyzji gracza.
- Przeciw: gracz, który chce skończyć turę, musi najpierw zamknąć okno, to dodatkowy krok.
- Przeciw: gracz, który chce zostawić okno otwarte, nie skończy tury klawiszem, dopóki go nie zamknie.
- Konsekwencja implementacyjna: dopisać sprawdzenie trzech okien do miejsca, które decyduje, czy tura może się zakończyć, oraz komunikat. To kilka linii w jednym miejscu gry.
- Konsekwencja testowa: nowe sprawdzenia końca tury dla każdego wejścia (klawisz i przycisk) i każdego z trzech okien, oraz test komunikatu.

**B — Klawisz N zamyka okno i od razu kończy turę (jedno naciśnięcie).**
- Za: gracz, który chce szybko skończyć turę, robi to jednym klawiszem jak dziś, bez dodatkowego kroku.
- Za: nie pojawia się komunikat, który przerywa grę.
- Przeciw: okno zamknięte klawiszem może zniknąć, zanim gracz przeczyta ofertę albo wybierze technologię. Czy to kosztuje gracza treść okna, nie zmierzono.
- Przeciw: panel łączenia armii ma przyciski rozdziel i scal. Trzeba ustalić, co znaczy „zamknij” bez zmiany decyzji gracza, a tego nie ustalono.
- Konsekwencja implementacyjna: każde z trzech okien zamyka się inną drogą, więc trzeba osobno zdefiniować zamknięcie każdego z nich i to, co dzieje się z decyzją gracza. Najwięcej pracy wymaga panel armii.
- Konsekwencja testowa: nowe sprawdzenia zamknięcia każdego okna przed końcem tury oraz sprawdzenie, że decyzja gracza nie przepada.

**C — Zostawić jak jest.** Klawisz N kończy turę także przy otwartym oknie, a okno zostaje otwarte w nowej turze. Kliknięcie przycisku dalej nie kończy tury pod zasłoniętym przyciskiem.
- Za: gracz zna dziś to zachowanie, nic się nie zmienia.
- Za: brak zmian w kodzie, więc brak ryzyka nowych błędów w tym miejscu.
- Przeciw: gracz może przypadkiem zakończyć turę pod oknem, którego nie przeczytał.
- Przeciw: klawisz i mysz zachowują się różnie. Klawisz kończy turę, mysz nie.
- Przeciw: okno przechodzi do nowej tury. Czy zmienia to oferty albo dostępność technologii, nie zmierzono.
- Konsekwencja implementacyjna: brak.
- Konsekwencja testowa: brak zmian w testach.

**Rekomendacja:** A. Klawisz i mysz zachowają się tak samo, a gracz nie straci okna przez przypadkowe naciśnięcie N. Koszt to dodatkowy krok przed końcem tury, którego częstości nie zmierzono. Wariant A dodaje trzy okna do listy blokad, która już istnieje, więc nie wprowadza nowego rodzaju zachowania.

**Szczegóły:** Zmierzone w przeglądarce Chromium: 12 przebiegów (kontrola bez okna i 3 okna razy klawisz N, klik myszą i wymuszony koniec tury), tura odczytana dwa razy po co najmniej 3 s. Klawisz N i wymuszony koniec tury kończą turę przy każdym z trzech okien (tura 1 do 2); klik myszą nie kończy (1 do 1). Karta technologii i panel armii były otwarte sztucznie w pomiarze. Naturalnej drogi otwarcia nie zmierzono. W 25 turach naturalnej gry okno się nie pojawiło w sondzie, ale w pomiarach LIVEHARN karta technologii blokowała koniec tury dwa razy w ciągu 8 tur. Funkcja decydująca o końcu tury to canPlayerInitiateEndTurn w main.ts (ok. :43962); nie sprawdza żadnego z trzech okien. Podpowiedź przy zablokowanym końcu tury (:44057) wspomina kartę technologii, ale funkcja jej nie wywołuje. Źródło: R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1, FC PASS-WITH-NOTES, refs/keep/MODALKEY-r1-fc (8bd146fd8), kandydat b7ab95e26; FAKTY.md w dyspozycje/autobot/runs/R-WEB-ENDTURN-MODAL-KEYBOARD-END-TURN-DECISION-Q62/. Stan kodu: FALA 960 (main f3379986c).

**Nie zmierzono:** wpływ na oferty i negocjacje po przeniesieniu okna do nowej tury, utrata odkrycia technologii, stan jednostek po turze, zachowanie AI, oraz skutki dla gracza, który przypadkiem naciśnie N.

## SĘDZIA
## Naruszenia

**PROJEKT 1**
- Twierdzenie spoza FAKTY: w wariancie C "zachowanie jest już sprawdzone w pomiarach i nie wprowadza nowych błędów". FAKTY nic takiego nie mówi. Pomiar dotyczył 12 przebiegów, a skutki (oferty, technologia, jednostki, AI) nie zostały zmierzone.
- Przesadna pewność w Szczegółach: "Mówi to o zamiarze, nie o działaniu". FAKTY mówią ostrożniej, że podpowiedź "sugeruje zamiar, nie dowodzi go".
- Literówka "spichlrza".
- W wariancie A pierwszy punkt Za brzmi "gracz nie traci przez przypadek treści okna", co zakłada utratę treści. FAKTY mówią wprost, że czy gracz traci treść okna, nie zmierzono. Zdanie jest przez to zbyt pewne.
- W Sytuacji liczba przebiegów i wynik pomiaru są podane jako część narracji gry. To mieści się w zasadach, ale zaciera granicę między pomiarem a opisem gry.
- Poza tym bez nazw plików, testów i funkcji w treści pytania. SHA i nazwy gałęzi są tylko w Szczegółach (dopuszczalne). Struktura pełna: ID, Sytuacja, Cel, Dlaczego teraz, A/B/C, po 2 za i 2 przeciw, konsekwencje implementacyjne i testowe, rekomendacja. Wariant A jest pierwszy.
- Pytanie nie twierdzi, że problem zgłoszony przez właściciela został odtworzony.

**PROJEKT 2**
- Twierdzenie spoza FAKTY: "zanim przeczyta ofertę albo wybierze technologię" (Dlaczego teraz, A). FAKTY nie mówią, że okno audiencji zawiera ofertę do przeczytania.
- Wariant B, konsekwencja implementacyjna: "Najwięcej pracy wymaga panel armii". To nieuzasadniona ocena nakładu pracy. FAKTY mówią tylko, że trzeba ustalić, co znaczy "zamknij" dla panelu łączenia armii.
- Wariant A, drugi punkt Przeciw ("gracz, który chce zostawić okno otwarte, nie skończy tury klawiszem") w praktyce dubluje pierwszy punkt Przeciw. Jest to słaby argument, ale nie jest faktem spoza FAKTY.
- Nazwa funkcji i plik (canPlayerInitiateEndTurn, main.ts) oraz numery linii są wyłącznie w Szczegółach (dopuszczalne).
- Poza tym zgodny z FAKTY. Wyraźnie oddziela "Nie zmierzono". Liczby się zgadzają: 12 przebiegów, 1 do 2 i 1 do 1, 2 z 8 tur. Nie twierdzi odtworzenia problemu. Ma Sytuację, Cel, Dlaczego teraz i po 2 za i 2 przeciw w każdym wariancie. Wariant A jest pierwszy. Struktura jest kompletna, a rekomendacja uzasadniona.
- W B pierwszy punkt Przeciw ("Czy to kosztuje gracza treść okna, nie zmierzono") jest poprawnie wyważony.

Zwyciezca: SYNTEZA

Podstawą jest Projekt 2, bo jest ostrożniejszy wobec FAKTY i ma osobną sekcję "Nie zmierzono". Usunięto z niego fałszywe elementy: "ofertę" i "najwięcej pracy". Z Projektu 1 wzięto wzmiankę o pomiarze w 2 z 8 tur i czytelniejsze sformułowanie A. Usunięto z niego twierdzenie "nie wprowadza nowych błędów" i przesadę o zamiarze.

## Pytanie finalne

**Temat:** R-WEB-ENDTURN-MODAL-KEYBOARD-END-TURN-DECISION-Q62

**Sytuacja:** Gracz może zakończyć turę klawiszem N także wtedy, gdy na ekranie jest otwarte okno audiencji dyplomatycznej, karta odkrycia technologii albo panel łączenia armii. Tura się wtedy kończy, a okno zostaje otwarte w nowej turze. Kliknięcie myszką w przycisk „Zakończ turę” w takiej sytuacji tury nie kończy. Audiencja zasłania przycisk, a karta technologii i panel armii zamykają się po kliknięciu poza nimi. Gdy żadne okno nie jest otwarte, oba sposoby kończą turę. Gra już dziś nie pozwala zakończyć tury przy kilku innych sytuacjach, i dotyczy to zarówno klawisza, jak i przycisku. Są to: oferty handlowe od przeciwników czekające na rozpatrzenie, ujemna prognoza skarbca lub spichlerza, wymuszony pokój czekający na rozstrzygnięcie, otwarta bitwa oraz brak pierwszego miasta. Trzech opisanych okien na tej liście nie ma.

**Cel:** Ustalić, czy klawisz N ma przy otwartym oknie kończyć turę tak jak dziś, czy zachowywać się inaczej.

**Dlaczego teraz:** Gracz może przypadkiem nacisnąć N i zakończyć turę, zanim zdąży przeczytać okno albo podjąć w nim decyzję. Wiadomo, że okno zostaje otwarte w nowej turze. Nie zmierzono, czy gracz przez to traci coś z treści okna.

**Warianty:**

**A. Koniec tury klawiszem zablokowany, dopóki okno jest otwarte (Rekomendowane).** Przy otwartej audiencji, karcie technologii albo panelu łączenia armii klawisz N nie kończy tury. Gracz zobaczy komunikat z prośbą o zamknięcie okna, a turę zakończy dopiero po jego zamknięciu. Kliknięcie myszką zachowuje się tak samo już dziś.
- Za: klawisz i mysz zachowują się tak samo, więc gra jest spójna niezależnie od sposobu zakończenia tury.
- Za: gracz nie zakończy tury przypadkiem pod oknem, którego nie zdążył przeczytać, i okno nie przejdzie do nowej tury bez jego decyzji.
- Przeciw: gracz, który chce zakończyć turę, musi najpierw zamknąć okno, czyli wykonać jeden dodatkowy krok.
- Przeciw: nie zmierzono, jak często gracz będzie musiał wykonać ten dodatkowy krok ani jak to wpłynie na oferty i negocjacje.
- Konsekwencja implementacyjna: w miejscu gry, które decyduje, czy tura może się zakończyć (tam, gdzie są już inne blokady), dopisać sprawdzenie trzech okien oraz komunikat dla gracza. Zmiana dotyczy jednego miejsca w grze.
- Konsekwencja testowa: nowe sprawdzenia końca tury dla każdego sposobu zakończenia (klawisz, przycisk) przy każdym z trzech okien oraz sprawdzenie komunikatu. Zmieni się też zestaw sprawdzeń istniejących blokad.

**B. Klawisz N zamyka okno i od razu kończy turę (jedno naciśnięcie).** Jedno naciśnięcie N zamyka otwarte okno i kończy turę.
- Za: gracz, który chce szybko zakończyć turę, robi to jednym klawiszem jak dziś, bez dodatkowego kroku.
- Za: nie pojawia się komunikat, który przerywa grę.
- Przeciw: okno zamknięte klawiszem może zniknąć, zanim gracz je przeczyta albo podejmie decyzję. Czy to kosztuje gracza treść okna, nie zmierzono.
- Przeciw: panel łączenia armii ma przyciski rozdziel i scal. Trzeba ustalić, co znaczy „zamknij” bez zmiany decyzji gracza, a tego nie ustalono.
- Konsekwencja implementacyjna: każde z trzech okien zamyka się inną drogą, więc trzeba osobno określić zamknięcie każdego z nich i to, co dzieje się z niezatwierdzonym wyborem gracza.
- Konsekwencja testowa: nowe sprawdzenia zamknięcia każdego okna przed końcem tury oraz sprawdzenie, że decyzja gracza nie przepada.

**C. Zostawić jak jest.** Klawisz N kończy turę także przy otwartym oknie, a okno zostaje otwarte w nowej turze. Kliknięcie przycisku dalej nie kończy tury.
- Za: gracz zna dziś to zachowanie i nic się nie zmienia.
- Za: brak zmian w grze, więc nie ma ryzyka nowych błędów w tym miejscu.
- Przeciw: gracz może przypadkiem zakończyć turę pod oknem, którego nie przeczytał.
- Przeciw: klawisz i mysz zachowują się różnie, bo klawisz kończy turę, a mysz nie.
- Przeciw: okno przechodzi do nowej tury, a wpływu na oferty ani dostępność technologii nie zmierzono.
- Konsekwencja implementacyjna: brak.
- Konsekwencja testowa: brak zmian.

**Rekomendacja:** A. Klawisz i mysz zachowają się tak samo, a gracz nie zakończy tury przypadkiem pod otwartym oknem. Koszt to jeden dodatkowy krok przed końcem tury, którego częstości nie zmierzono. Wariant A dopisuje trzy okna do listy blokad, która już istnieje, więc nie wprowadza nowego rodzaju zachowania. Wariant B wymaga ustalenia, co znaczy zamknięcie okna bez utraty decyzji, a tego nie ustalono. Wariant C zostawia sytuację, w której klawisz i mysz dają różne wyniki.

**Nie zmierzono:** wpływu na oferty i negocjacje po przeniesieniu okna do nowej tury, utraty odkrycia technologii, stanu jednostek po turze, zachowania przeciwników sterowanych przez grę oraz tego, czy gracz, który przypadkiem naciśnie N, traci treść okna.

**Szczegóły:** Pomiar w przeglądarce Chromium, 12 przebiegów: kontrola bez okna oraz 3 okna razy {klawisz N, klik myszką, skrót programistyczny końca tury}. Tura była odczytana dwukrotnie po co najmniej 3 s. Klawisz N i skrót programistyczny kończą turę przy każdym z trzech okien (tura 1 do 2). Klik myszką nie kończy (1 do 1). Karta technologii i panel armii były otwarte w pomiarze sztucznie, a naturalnej drogi otwarcia nie zmierzono. W 25 turach zwykłej gry sonda nie pokazała okna. W osobnej serii pomiarów (LIVEHARN) karta technologii blokowała koniec tury w 2 z 8 tur. Funkcja decydująca o końcu tury (canPlayerInitiateEndTurn, main.ts, ok. :43962) nie sprawdza żadnego z trzech okien. Podpowiedź przy zablokowanym końcu tury (:44057) wspomina kartę technologii, ale funkcja jej nie wywołuje, co sugeruje zamiar, a go nie dowodzi. Źródło: runs/R-WEB-ENDTURN-MODAL-KEYBOARD-SHORTCUT-LIVE-Q1 (wynik FC: PASS-WITH-NOTES, refs/keep/MODALKEY-r1-fc = 8bd146fd8, kandydat b7ab95e26); stan kodu: FALA 960 (main f3379986c).
