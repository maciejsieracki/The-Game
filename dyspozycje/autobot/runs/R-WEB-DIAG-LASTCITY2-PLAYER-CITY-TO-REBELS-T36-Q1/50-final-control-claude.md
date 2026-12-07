STATUS: PASS-WITH-NOTES
DOMAIN: GAME (diagnoza; zero zmian w gra/)
TEMAT: R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1
GOAL: ustalić, czy przejście jedynego miasta gracza do rebeliantów (-99) to A (reguła), B (artefakt harnessu) czy C (błąd gry).
ZMIANY/COMMIT: kandydat d1c243e4210543be3ff462c4dcdac989c8dc87d2; `git merge-base --is-ancestor 653eea4c... d1c243e4...` = OK. `git diff --stat` baza..kandydat: 25 plików, WYŁĄCZNIE w dyspozycje/autobot/runs/R-WEB-DIAG-LASTCITY2-PLAYER-CITY-TO-REBELS-T36-Q1/ (raporty, pomiary-r3, narzędzia, surowe .gz). Zero zmian w gra/ ani poza allowlistą.
TESTY: Kod gry kandydata jest bajt w bajt równy origin/main (diff poza runs/ pusty), więc tsc i 5 bramek referencyjnych nie mogą się różnić od main; NIE uruchamiano ich ponownie (NIE ZMIERZONO w tej rundzie, uzasadnienie: brak zmian kodu). Własna weryfikacja surowych danych: run-K0bT-egipt-4242-hard i -7-hard: perTurn = 40 tur, liczba jednostek gracza = 2 w każdej turze, unitLog = 0 wpisów (zgodne z deklaracją obrony pkt 8). tabele-skrot.md: 12/12 serii hard bez buntu, maxGrace=0, maxPop 2-4.
OCENA ZARZUTÓW I OBRONY:
- 1,2,3,4,5,9 (przyjęte): słuszne; werdykt A wycofany, wynik NIEROZSTRZYGNIĘTE, rozstrzygający pomiar niewykonany. Zarzuty dotyczą zakresu pomiaru, nie błędu kodu.
- 6 (odrzucone częściowo): dowód z r2 (revoltWarning T35-T38, grace 3..0, transfer T39) przekonujący co do danych; widoczność w UI nie zmierzona. DECISION_REQUIRED wycofane: zasadne.
- 7 (odrzucone częściowo): różne współrzędne miast startowych potwierdzają, że mapy się różnią; przyczyna identycznego pop/Porządku nadal niewyjaśniona (nota).
- 8 (odrzucone częściowo): potwierdzone moim sprawdzeniem perTurn.units/unitLog; hak noteCityOwnerChangeForTest nie użyty (nota).
Obrona nie przemilcza luk; raport poprawiony zgodnie z zarzutami. Nic nie wymaga NAPRAW.
BLOKADY: brak blokad procesowych. Merytorycznie: A/B/C NIEROZSTRZYGNIĘTE, C nie stwierdzono; brak pomiaru hard z pop>=5 i martwym garnizonem oraz normal z instrumentacją (K0bN).
RUNDY: 3/5
NASTĘPNY KROK: orkiestrator: zamknąć diagnozę jako informacyjną (zmieniona tylko dokumentacja runu) i zdecydować o osobnym temacie pomiarowym (hard z wymuszonym pop 5 bez garnizonu; normal K0bN z zapisem revoltWarning/garnizonu/Porządku co turę). Brak pytania ABC do właściciela na tej podstawie. Integracja dotyczy wyłącznie plików w runs/.
UWAGI-DLA-ORKIESTRATORA: seria K0sH (ścisła) kończy się na T18-T21 (blokada końca tury) - osobna sprawa harnessu; przyczyna identyczności city0 dla ziaren 123/42 niewyjaśniona.
DEPLOY/PUSH: NIE WYKONANO
