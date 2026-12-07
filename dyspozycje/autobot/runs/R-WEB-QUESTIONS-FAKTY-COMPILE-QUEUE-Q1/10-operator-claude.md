STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS/GAME (temat informacyjny: zero zmian kodu i danych gry)
TEMAT: R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1
GOAL: dziewięć plików FAKTY w języku gry, po jednym na kandydata pytania do właściciela, w układzie wzorcowego pliku FAKTY (co dzieje się dziś, czego nie zmierzono, warianty ze skutkiem dla gracza, co obejmuje decyzja, brakujący pomiar, źródła w osobnej linii).
ZMIANY/COMMIT: pliki wyłącznie w dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/ (FAKTY-1 do FAKTY-9 oraz 10-operator-claude.md). Zero zmian w gra/. Commit po każdym pliku, bez git add -A.
TESTY: jedyny pomiar wykonany w tym temacie: zliczenie w danych jednostek gra/data (pole kary obrony z flanki): 75 jednostek, 69 z wartością, 6 bez wartości (Zwiadowca, Galera, Taran, Taran okuty, Katapulta, Wieża oblężnicza). Pozostałe liczby w FAKTY przepisano z cytowanych raportów (commity 14404b15f, 83bed1f0a, c50096ee5 i wpisy rejestru); nie powtarzano pomiarów w grze. NIE ZMIERZONO w grze: wszystkie pozycje oznaczone jako NIE ZMIERZONO w plikach.
BLOKADY: (1) Brak pliku 00-dispatch-DODATEK-claude.md na gałęzi dispatchu (zadanie z dodatku nie zostało potwierdzone; wykonano zakres z 00-dispatch.md i opisu w prompcie). (2) Pliki źródłowe (raporty WIZ, rejestr) nie leżą w drzewie origin/main 032cc1cc5; odczytano je z commitów refs/keep i z gałęzi dispatchu. (3) Zakres źródeł w dispatchu podawał nazwy „R-WEB-SETTINGS-WIRING-*”, a w repo są tematy R-WEB-NEWGAME-WIZARD-SETTINGS-WIRING-AUDIT-Q1, R-WEB-NEWGAME-WIZARD-LIVE-RUN-AUDIT-Q1 i R-WEB-NEWGAME-WIZARD-REMAINING-SETTINGS-MEASURE-Q1; użyto ich. (4) Wzorcowy plik FAKTY (R-WEB-MAP-RIVER-MAX-PER-LEVEL-EVERY-LAND-DECISION-Q74) odczytano z gałęzi dispatchu, nie z origin/main.
RUNDY: 1/5
ROZBIEŻNOŚCI DO ROZSTRZYGNIĘCIA PRZEZ ORKIESTRATORA:
- Hot-seat fotel 2: raport Final Control r4 uznaje blokadę za artefakt harnessu (zamierzona bramka), a ten sam raport zapisuje brak heksu startu dla fotela 2 (DR-3). Stąd status BRAK DANYCH w FAKTY-1.
- K1 (dispatch: „z audytu kreatora”): w audycie to villageRewardsEnabled=true w gałęzi wczytania zapisu bez zapisanych ustawień kreatora. W rejestrze K1 oznacza też inny temat (rozjazd kursora w bitwie); nie został użyty w FAKTY.
- Czas K-LAND80: dispatch podaje ok. 645 s (Node) i ponad 900 s (przeglądarka); raport Final Control podaje ok. 11 min (Node) i ok. 36 min (przeglądarka). Zgodne co do rzędu wielkości, FAKTY-3 cytuje raport.
- Jakość mapy: raport audytu uznaje ją za render-only; pomiar wykazał ten sam hash świata dla niskiej, średniej i wysokiej jakości. Obie informacje są w FAKTY-5.
- Liczba AI: dispatch podaje 7 AI przy 14 wybranych; raport Final Control potwierdza zachowanie i wynik kontroli (hash 76ff225d).
NASTĘPNY KROK: orkiestrator decyduje o przejściu kandydatów przez turniej C-018 (kandydaci ze statusem GOTOWE DO TURNIEJU: 2, 3, 4, 5, 8) i o uzupełnieniu BRAK DANYCH (1, 6, 7, 9) osobnymi pomiarami wskazanymi w plikach.
DEPLOY/PUSH: NIE WYKONANO

## Spis plików i status gotowości

| Nr | Plik | Kandydat pytania | Status gotowości |
|---|---|---|---|
| 1 | FAKTY-1-hot-seat-fotel-2.md | Hot-seat: fotel drugiego gracza bez pola startowego i wyboru cywilizacji | BRAK DANYCH (czy w zwykłej partii fotel 2 startuje bez pola; raporty sprzeczne) |
| 2 | FAKTY-2-ai-max-ignored.md | Kreator: 14 przeciwników AI wybieranych, świat tworzy 7 | GOTOWE DO TURNIEJU |
| 3 | FAKTY-3-udzial-ladu-80-czas.md | 80% lądu: czas generowania | GOTOWE DO TURNIEJU |
| 4 | FAKTY-4-premia-wzrostu.md | Premia wzrostu przy Łatwym i Normalnym, nieopisana w kreatorze | GOTOWE DO TURNIEJU |
| 5 | FAKTY-5-jakosc-mapy-ziarno.md | Jakość mapy i numer ziarna w kreatorze | GOTOWE DO TURNIEJU |
| 6 | FAKTY-6-etykiety-zakresow.md | Etykiety zakresów w kreatorze | BRAK DANYCH (suwaki poza liczbą miast-państw i cywilizacji nie były przeglądane; brak pomiaru trzech rozmiarów map) |
| 7 | FAKTY-7-flanka-szesc-jednostek.md | Sześć jednostek bez kary obrony z flanki | BRAK DANYCH (skutek w bitwie i przyczyna braku wartości nieustalone) |
| 8 | FAKTY-8-zasadzka-szyk.md | Szyk zasadzki w bitwie | GOTOWE DO TURNIEJU |
| 9 | FAKTY-9-k1-wczytanie-wioski.md | K1: wioski po wczytaniu zapisu bez ustawień kreatora | BRAK DANYCH (liczba takich zapisów u graczy; wpływ na mapę nie zmierzony) |

Gotowe do turnieju: 5 z 9. Brak danych: 4 z 9 (każdy z podanym pomiarem, którego nie wykonano).
