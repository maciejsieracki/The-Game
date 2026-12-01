# Raport AutoBot — stan przed przerwą, 1 grudnia 2026

Wstrzymano rozpoczynanie etapów na polecenie właściciela. ROBOCZA FALA 948, main `b6e86da1`. Zapis obejmuje wyniki, ograniczenia i następne bramki. Żadnej zmiany produkcyjnej nie opublikowano w trakcie tej kontroli.

| Temat | Ostatni potwierdzony etap i dowód | Następny etap po wznowieniu |
|---|---|---|
| Obóz łowiecki | 3/11, zgłoszenie `a197a706`. Operator obejrzał koszt i wymagania w danych. Zatrzymał się przed edycją i testami. Brak kandydata. | Operator wdraża 5/10/20 Pracy. Weryfikuje ręczną dostępność na lasach niezależnie od podłoża, reguły automatu oraz zachowanie wymogów Tartaku i Łowiectwa. |
| Wojna epoki Kamienia | 3/11, zgłoszenie `c2cf1877`. Parametr na main nadal wynosi 40. | Pierwszy Operator zmienia próg na 60 w istniejącej konwencji. Test 59/60, komunikaty i starszy zapis. |
| Drugi generał w Żelazie | 5/11 dla diagnozy. Test limitu PASS, dobór jednostki 137 sprawdzeń i 7 prób funkcji zakupu. Przy 1/3 i bez kolejki próba zakupu dopuszcza drugiego generała. Brak zmiany kodu. | Ocena diagnozy. Do rozstrzygnięcia konkretnego przypadku potrzebny zapis gry lub równoważny stan stolicy, technologii, zasobów, rekrutów, oblężenia i kolejek. |
| Komunikat podglądu drogi | Final Control FAIL, raport i dispatch rundy 2 na `7bbd77e5`. Test przepuszczał usunięcie instrukcji ukrywania komunikatu. Runda 2 zostawiła lokalny diff w `/dev/shm/manual-road-tooltip-r2`, kopia `/workspace/work/tooltip-runda-2-przerwana.patch`. Brak potwierdzonego commita i wyniku tej rundy. | Odzyskać diff i sprawdzić, czy test odrzuca tę mutację. Zweryfikować podgląd w grze, następnie niezależne bramki. |
| Ręczne drogi na żywo | `996d1cfc` dowody i `2f4b23e6` ocena. Pełna i częściowa budowa i zwykły klik potwierdzone. Próba z obcym miastem przy 0 Pracy jest niejednoznaczna. Brak potwierdzonego wyniku kolejnej próby. Sama funkcja jest wydana w FALI 947. | Dokończyć próbę z obcym miastem przy dodatniej puli i zapisać przebieg wejścia myszy. |
| Wzrost Egiptu | `7370e333` to zdalnie zapisane porównania źródłowe. Ponowna ograniczona próba FALI 948 na ziarnie 4242 skończyła się limitem generowania mapy bez przejścia żadnej tury. Surowe dane dołączono obok raportu. | Kontrolowany pomiar w grywalnym scenariuszu lub odczyt konkretnego zapisu. Brak wniosku o przyczynie różnicy z rozgrywki. |
| Zapis z menu #241 | 8/11 dla testu T3/T10, Final Control PASS z uwagami `4148bf45`. Pięć pól odtworzone w obu próbach. T1 opisany w `3592610e`. | Ewentualna integracja dokumentacji testu. Osobno pozostają przypadki #241 dotyczące głodu, późniejszych tur i dowodów interfejsu. |
| Pozostałe pomiary | Weryfikacja SAVESTATEFIX, znikanie zabitych jednostek i pozostałe pozycje są w kolejce. | Wznawiać od ostatniego zapisanego etapu, po zwolnieniu blokady i z zachowaniem kolejności. |
| Q40, SAVEMAT, Werona | Q40 czeka na decyzję o małych wyspach. SAVEMAT FAIL 5/5 `f3cc9830`. Werona wstrzymana decyzją właściciela. | Zachować blokady. |

## Diagnoza drugiego generała

Na `b6e86da1` limit Żelaza to 3 żywych i zakolejkowanych dowódców razem. Oferta działa w stolicy. Selector wymaga dostępnej jednostki konnej innej niż rydwan. Obecne modele wymagają Sztuki wojennej, a jednostki od Brązu wymagają Koszar lub ich ulepszenia. Zakup sprawdza jeszcze koszt, rekrutów, wymagany surowiec i oblężenie. Uruchomiono `generals-limit-invariant-test.cjs` i `general-eligible-unit-roster-test.cjs` oraz tymczasowy fixture funkcji `attemptGeneralPurchase`. Przypadki fixture obejmowały brak stolicy, brak oferty, zły model, nieaktualną cenę, ilość >1, blokadę 2 żywych + 1 w kolejce i udany zakup przy 1 żywym + 0 w kolejce. Chromium nie uruchamiano. To diagnoza reguł i testów, bez odtworzenia zgłoszonego zapisu.
