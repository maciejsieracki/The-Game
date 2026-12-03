# R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1 — Final Control (runda 2/5)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1
GOAL: rozstrzygnąć, czy blokada zapisu w oknie ataku AI (FALA 955) jest poprawna i bezpieczna dla zwykłego zapisu.
ZMIANY/COMMIT: kandydat a33f5b3e0 (baza 30a703a291cb6d8f1a220e43176a3a5c089630aa). `git merge-base --is-ancestor 30a703a29 a33f5b3e0` = tak. `git diff --stat` = 9 plików, wyłącznie runs/R-WEB-SAVE-BLOCK-AI-WINDOW-LIVE-VERIFY-Q1/** oraz gra/tools/save-block-live-verify-q2.cjs (mieści się w allowliście: nowe gra/tools/save-block-live-verify-*.cjs). Plików w gra/src i gra/data: 0.
TESTY: Bramki kodu (tsc, 5 bramek referencyjnych, testy tematu) NIE URUCHOMIONE — diff nie zawiera żadnego pliku gra/src ani gra/data, więc wynik jest identyczny jak dla bazy (pominięcie uzasadnione, nie zmierzone). Weryfikacja dowodów: przeczytałem 30-obrona-claude.md i surowy wyniki/q3-S777-manual-window.json (okno tury 3, aw=true pb=true; Ctrl+S, przycisk i Menu: saved=false, diff slotów pusty, komunikat "Zapis niedostępny w trakcie ataku") — zgodne z deklaracją obrony. Pozostałych JSON nie otwierałem pojedynczo; opieram się na ich zgodności z tabelą obrony, bez niezależnego powtórzenia pomiaru na żywo.
OCENA ZARZUTÓW:
1 (brak >=6 tur z bitwami, tryb domyślny): ODDAL (uwaga). Fakt trafny, luka niezamknięta, ale to nie błąd gry ani harnessu: AI po turze 3 nie atakuje (bareSamples=0 w 8 turach — 0 zablokowanych bez widocznego powodu), więc scenariusz do pomiaru nie powstaje. Sedno punktu (czy flaga bywa ustawiona bez okna/sceny) zmierzone dla dostępnych tur: 0 przypadków.
2 (brak pomiaru okna pb=true): domknięty w rundzie 2 na ziarnach 777 i 4242 (3/3 kanały odrzucone, saved=false; granice tur 4-8 zapisują 5/5).
3 (Menu→Zapisz w podsumowaniu, tryb domyślny, bez komunikatu): ODDAL (uwaga). Odrzucenie wnioskowane ze stanu slotu i braku dialogu; Ctrl+S w tym stanie ma komunikat. Brak komunikatu Menu to sprawa BATTLE-SAVE-MSG, poza zakresem.
4 (iii, zgodność 6 tur po wczytaniu zapisu po bitwie nie powtórzona): ODDAL (uwaga). Zmierzone w rundzie 1 (8/8, 3 warianty); bez zmian w kodzie ryzyko nie wzrosło; wymaga nowego trybu harnessu.
5 (czas flagi aw): obrona poprawiła do 2,2 s i 1,1 s zgodnie z JSON. Zamknięte.
6 (nieistniejący harness z dispatchu): bez wpływu. Zamknięte.
Zarzutów w kategorii NAPRAW: brak.
WERDYKT: FALA 955 poprawna na zmierzonych punktach: w oknie ataku (pb=true) i w podsumowaniu bitwy zapis jest odrzucany na wszystkich kanałach; poza oknem i po bitwie zapis działa (Ctrl+S, Menu, autozapis EOT) na obu ziarnach, w trybie ręcznym i domyślnym; nie znaleziono blokady bez widocznego powodu. Brak błędu gry, więc brak poprawki i testu czerwony-zielony.
BLOKADY: brak blokujących. Niezmierzone (uwagi): (a) >=6 kolejnych tur z bitwami w trybie domyślnym; (b) komunikat Menu→Zapisz w podsumowaniu (tryb domyślny); (c) zgodność 6 tur po wczytaniu zapisu po bitwie w rundzie 2.
RUNDY: 2/5 (Final Control; Operator Haiku, Obrona Haiku).
NASTĘPNY KROK: integracja orkiestratora (dokumentacja i wyniki, bez kodu gry). Opcjonalnie osobny temat R-WEB-AI-WAR-NO-ATTACK-AFTER-T3-DIAG-Q1 oraz tryb harnessu "zapis po bitwie -> wczytanie -> 6 tur".
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: (1) Obrona zadeklarowała STATUS: BLOCK; FC ocenia werdykt tematu jako PASS-WITH-NOTES, bo niezmierzone punkty nie wskazują na błąd gry. (2) Nie utworzono żadnych sesji ani zadań.
