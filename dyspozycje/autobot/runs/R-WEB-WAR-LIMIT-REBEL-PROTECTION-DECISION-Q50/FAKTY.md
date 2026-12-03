# FAKTY — R-WEB-WAR-LIMIT-REBEL-PROTECTION-DECISION-Q50 (wojna wymuszona po przejęciu zbuntowanego miasta a limit wojen)

Źródła (jedyne): raporty R-WEB-WAR-LIMIT-AI-VIOLATION-DIAG-Q1 i R-WEB-WAR-LIMIT-REBEL-PROTECTION-FORCE-Q1 w katalogu dyspozycje/autobot/runs na gałęzi dispatchów; pomiar w żywej grze (Chromium, tryb testowy mapy, tura 1, zdobywca to syntetyczna cywilizacja AI), wersja po FALI 953.

## Zasada, której dotyczy pytanie
- W grze obowiązuje limit równoczesnych wojen dla cywilizacji AI: jedna wojna epoki i jedna wojna naturalna naraz. Zwykła próba wypowiedzenia drugiej wojny naturalnej jest odrzucana przez limit (to też zmierzono w kontroli).
- Gracz jako strona wypowiadająca wojnę nie podlega limitowi w zwykłej ścieżce.
- Istnieje „okno ochrony” zbuntowanego miasta (w pomiarze 20 tur). Jeśli inna cywilizacja przejmie takie miasto w tym oknie, gra wymusza wojnę (przyczyna „wymuszona_inna”) między zdobywcą a stroną objętą ochroną. Wymuszona wojna omija bramkę limitu (w kodzie parametr „force”). Z kodu wynika, że jest to jedyne miejsce, które wymusza wojnę w ten sposób.
- Intencja (zamierzony wyjątek czy przeoczenie) NIE jest nigdzie udokumentowana.

## Co zmierzono
- Zdobywca miał przed zdarzeniem 1 wojnę naturalną (limit osiągnięty). Zwykła deklaracja drugiej wojny została odrzucona. Po przejęciu zbuntowanego miasta w oknie ochrony zdobywca miał 2 wojny naturalne naraz: limit został przekroczony. Mutacja (zdjęcie wyjątku) przywraca 1 wojnę i limit.
- Potwierdzono w dwóch niezależnych przebiegach (Operator i Evaluator) oraz Final Control.

## Czego nie zmierzono
- Jak często takie przejęcie zdarza się w normalnej partii.
- Wojna epoki, inne ścieżki przejęcia (np. po oblężeniu), kolejne tury po zdarzeniu, poziomy maksymalne ustawień (bramka limitu ich nie czyta).
- Wygląd i odczucie w grze.

## Trzy możliwe kierunki (różnią się SKUTKIEM dla gracza)
**A — zostawić wyjątek i go udokumentować:** wojna po przejęciu zbuntowanego miasta wybucha zawsze, nawet gdy cywilizacja ma już wojnę naturalną; limit dotyczy tylko wojen wypowiadanych z własnej woli; opisujemy to w wiki/podpowiedzi.
**B — wymuszona wojna też respektuje limit:** gdy zdobywca ma już wojnę naturalną, przejęcie miasta nie wywołuje nowej wojny (miasto zostaje przejęte bez wojny z chronioną stroną).
**C — wojna wybucha, a limit zostaje zachowany przez zakończenie jednej z dotychczasowych wojen zdobywcy:** najstarsza wojna naturalna zdobywcy kończy się automatycznie.
