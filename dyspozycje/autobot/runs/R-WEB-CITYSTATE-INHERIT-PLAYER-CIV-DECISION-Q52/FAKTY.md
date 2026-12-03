# FAKTY — R-WEB-CITYSTATE-INHERIT-PLAYER-CIV-DECISION-Q52 (miasta-państwa tego samego typu co gracz dziedziczą jego cywilizację)

Źródła (jedyne): raporty R-WEB-CITYSTATE-GROWTH-ASYMMETRY-Q1 (10-operator, 20-evaluator, 30-obrona, 50-final-control) i R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1 na gałęzi dispatchów; analiza zapisanych przebiegów i kodu gry, wersja po FALI 953. Nowego przebiegu w żywej grze w tym temacie nie wykonano.

## Co ustalono
- Miasta-państwa „tego samego typu” co cywilizacja gracza (w grze: dodatkowi rywale tego typu) dostają cywilizację GRACZA, a z nią jej premie: premię wzrostu ludności za cywilizację i epokę oraz limit populacji tej cywilizacji. Przykład z danych: Egipt ma premie wzrostu [2,3,4] wobec Greków [1,2,3] (o 1 punkt procentowy na turę więcej) i limit populacji 2 wobec 1; wzrost w pierwszej turze 21 wobec 19,5.
- Skutek w pomiarze: przy tym samym ziarnie i tej samej mapie, gdy gracz gra Egiptem, suma ludności tych miast-państw w turze 30 wynosi 22 (ziarno 4242) i 22 (ziarno 1337); gdy gracz gra Grekami: 16 i 15. Różnica pojawia się od tury 10. Przy ustawieniach maksymalnych (20 tur, ziarno 4242): 18 wobec 16.
- Miasto samego gracza ma przy Egipcie tylko około +1,5 punktu procentowego wzrostu względem Greków (populacja +1 od tury 15).
- Właściciel zgłaszał miasta komputera na poziomie 9–10 przy miastach gracza 1–3.

## Czego nie zmierzono
- Jaki udział mają premia epokowa, limit populacji i budynki (np. Spichlerz); część skoków w pojedynczych miastach (10 wobec 6) jest niewyjaśniona.
- Czy to zachowanie jest zamierzone (intencja nie jest udokumentowana); jak często gracz gra z takimi dodatkowymi rywalami; wygląd w grze.
- Rywal przypisany drugiemu graczowi przy grze dwuosobowej.

## Trzy możliwe kierunki (różnią się SKUTKIEM dla gracza)
**A — zostawić i opisać:** rywale tego samego typu co gracz zawsze mają jego cywilizację i jej premie; zasada opisana w pomocy lub wiki.
**B — rywale dostają własną, inną cywilizację:** miasta-państwa tego samego typu dostają cywilizację niezależną od gracza, więc gracz nie ma w pobliżu „lustrzanych” rywali z tymi samymi premiami.
**C — rywale tego samego typu nie dziedziczą premii wzrostu gracza:** zachowują cywilizację (nazwy, wygląd), ale premie wzrostu i limit populacji liczone są jak dla cywilizacji neutralnej.
