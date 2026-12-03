STATUS: READY — etap 3/11, oczekuje na Operatora
DOMAIN: GAME

# Przewaga rozwoju AI: ludność, Praca, badania i irygacja

Powiązane z audytem wzrostu Egiptu oraz balansem populacji FALI 946. Wcześniejszy test identycznych wejść nie mierzył gospodarki ani badań AI w zgłoszonej rozgrywce.

## Obserwacje z czterech zrzutów i zgłoszenia

Właściciel zgłasza maksymalne ustawienia wzrostu i żywności, dużo ulepszeń AI i irygacje przed odblokowaniem ich przez gracza. Na zrzutach Ateny mają 3 mieszkańców, a Rodos, Syrakuzy, Delfy, Olimpia, Efez i Pergamon po 1. Nankin, Xi’an, Luoyang, Pekin i Kaifeng mają po 10. Panel pokazuje Wyżywienie 6, produkcję miast 130, koszt racji 108, bilans miast +22 oraz przyrost zapasu +18. Ateny mają lokalnie −6. Prognozy wzrostu wynoszą 11–14%. To dane z interfejsu. Faktyczne racje i zmiana populacji po rozliczeniu tury pozostają niepotwierdzone. Wersja użyta w zgłoszeniu, tura, seed i wiek miast są nieznane.

## Próba wymagana w żywej grze

1. Użyć oryginalnego zapisu, jeśli dostępny. W przeciwnym razie użyć przypiętej ROBOCZEJ i powtarzalnego seedu. Porównać miasta gracza i AI w podobnym wieku, populacji i epoce. Oznaczyć miasta startowe i przejęte.
2. Tura po turze porównać ustawione i rzeczywiste racje, przydział i dopłaty żywności, nakarmienie, limit Spichlerza, Szczęście, Porządek, prognozę UI, rzeczywisty wzrost, bufor ułamkowy i zmianę populacji.
3. Odtworzyć bilans Pracy obu stron: stan początkowy, wpływy, premie, podział, zwroty, utrzymanie, koszt każdego ulepszenia i stan końcowy. Oddzielić ulepszenia startowe, przejęte i rzeczywiście zbudowane. Sprawdzić bramki i obciążenia przy planowaniu i wykonaniu.
4. Dla pierwszej irygacji zapisać właściciela, turę, pochodzenie, koszt, epokę oraz wymagane i posiadane wtedy badania. Porównać przyrost Nauki i moment odblokowania. Ustalić, czy przewaga wynika z legalnego wcześniejszego odkrycia, czy z błędu bramki.
5. Zapisać wersję, ustawienia, surowe dane tura po turze i pierwszy odtwarzalny rozjazd w łańcuchu populacja → produkcja, Praca i Nauka → ulepszenia i badania → wyżywienie i wzrost. Brak odtworzenia opisać wraz z brakującymi danymi. Nie zmieniać balansu na podstawie samych zrzutów.

Właściciel polecił zabezpieczyć zgłoszenie na GitHubie dla kolejnego agenta. Wstrzymanie uruchamiania ról pozostaje w mocy.


### Rozszerzenie zgłoszenia o kolejne cywilizacje AI

Zgłaszający obserwuje problem u wszystkich cywilizacji AI i wskazuje, że wcześniej go nie widział. Nowe zrzuty pokazują m.in. Memfis, Sais i Abydos na poziomie 10, Rzym, Ostię i Tarent na 10, Uruk, Ur i Lagasz na 9 oraz Cusco i Pisac na 9. Widoczne miasta-państwa mają m.in. poziomy 8–10. W zgłoszeniu porównano je z Atenami na poziomie 3 i pozostałymi pokazanymi miastami gracza na poziomie 1, przy maksymalnych ustawieniach żywności i wzrostu.

W próbie porównać obecną i wcześniejszą wersję na tym samym ziarnie i ustawieniach, objąć wszystkie cywilizacje AI oraz osobno miasta-państwa. Ustalić pierwszą turę rozbieżności względem miast gracza o porównywalnym wieku i warunkach. Porównać liczbę ulepszeń, naliczone koszty, źródła i saldo Pracy oraz ewentualne ścieżki bez pobrania kosztu. W miarę możliwości powtórzyć próbę z identycznym stanem ulepszeń i bez nowych budów. Sprawdzić rzeczywisty przyrost ludności przed pierwszym ulepszeniem i po nim, racje, premie startowe i modyfikatory AI oraz ewentualne wielokrotne naliczanie wzrostu. Dla irygacji odnotować źródło ulepszenia, pierwszą turę budowy oraz technologię i turę jej odblokowania. Obie hipotezy wymagają weryfikacji w grze.
