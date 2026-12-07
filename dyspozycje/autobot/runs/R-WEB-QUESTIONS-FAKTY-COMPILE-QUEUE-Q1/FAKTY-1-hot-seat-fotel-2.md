# FAKTY 1 — R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1 · hot-seat: fotel drugiego gracza

**Status gotowości: BRAK DANYCH** — nie wiadomo, czy w zwykłej partii na jednym komputerze (bez testu automatycznego) drugi gracz dostaje własne pole startowe i wybór nacji. Raporty są w tej sprawie sprzeczne (patrz niżej).

## Co się dzieje dziś
- Tryb dla dwóch osób na jednym komputerze, na zmianę, jest przygotowany tylko częściowo. Według audytu kreatora drugi gracz nie dostaje własnego pola startowego na mapie.
- Wpis rejestru mówi, że w menu startowym nie ma wyboru nacji dla drugiego gracza. Ten sam wpis oznacza jednak tryb dla dwóch osób jako podpięty. Te dwa ustalenia nie są jeszcze pogodzone: NIE USTALONO.
- Test automatyczny przełączył się na drugiego gracza i przeszedł 17 sprawdzeń bez błędu. Raport uznał blokadę drugiego gracza za zamierzoną bramkę w kodzie. Ten sam raport zapisuje, że drugi gracz nie dostaje pola startowego. To ustalenia sprzeczne.

## Czego NIE zmierzono
- Zwykła partia dla dwóch osób, z menu, bez testu automatycznego, z przełączeniem na drugiego gracza w turze 1: NIE ZMIERZONO.
- Położenie startu drugiego gracza i jego odległość od gracza pierwszego: NIE ZMIERZONO.
- Brak wyboru nacji dla drugiego gracza: ustalenie z wpisu rejestru, nie z przebiegu gry (NIE ZWERYFIKOWANO).

## Warianty (skutek dla gracza)
- A. Drugi gracz dostaje własne pole startowe i wybiera nację w menu. Skutek: dwie osoby zaczynają własnymi nacjami na osobnych polach.
- B. Drugi gracz dostaje własne pole startowe, a jego nacja jest przydzielona automatycznie. Skutek: drugi gracz gra nacją, której sam nie wybrał, ale start jest równy z pierwszym.
- C. Wspólne pole startowe z podziałem. Skutek: obaj zaczynają blisko siebie; szczegóły zależą od opisu układu.

## Co obejmuje decyzja
Czy tryb dla dwóch osób ma dawać drugiemu graczowi własne pole startowe, a jeśli tak, to czy także wybór nacji w menu.

## Pomiar, którego brakuje
Jedna zwykła partia dla dwóch osób z menu, bez testu automatycznego: przełączenie na drugiego gracza w turze 1 i zapis, czy pojawia się jego pole startowe oraz wybór nacji.

Źródła: runs/R-WEB-NEWGAME-WIZARD-LIVE-RUN-AUDIT-Q1 (raport Final Control r4, commit 83bed1f0a); runs/R-WEB-NEWGAME-WIZARD-SETTINGS-WIRING-AUDIT-Q1 (raport r5, commit c50096ee5); rejestr: R-HOTSEAT-ETAP6F-PART2-RECON-Q1 oraz zadanie #361 (tryb podpięty).
