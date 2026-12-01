# Final Control — uzupełniająca próba obcego miasta, R2

**WERDYKT: PASS-WITH-NOTES — można zamknąć sam test wydanej funkcji w zakresie wskazanego scenariusza.** Próba potwierdza odmowę ręcznej drogi do obcej Ostii przy wystarczającej Pracy oraz brak wydatku. Nie stwierdzam blokady zamknięcia tego testu. Nie jest to dowód dokładnej przyczyny odmowy ani uniwersalnej reguły dla wszystkich tras.

## Źródła

- Dowody Operatora: `9db15680e600bae7c217e3d50c51e41119099e17`.
- Raport i stan: `foreign-retest-r2-report.md`, `foreign-retest-r2-state.json`; runner `foreign-retest-r2-runner.cjs`; pięć zrzutów `foreign-retest-r2-*.png`.
- Niezależny replay/raport: `foreign-retest-r2-evaluator-report.md` oraz `independent-evaluator-foreign-retest.md` w roboczym katalogu zadania.
- Wskazany commit kolejki/oceny `2510ff7b` nie jest dostępny w tym shallow checkout; `git cat-file -t 2510ff7b` nie rozwiązuje SHA, a `git fetch --no-tags origin 2510ff7b` zwraca `couldn't find remote ref`. Ocenę opieram na zachowanym commicie dowodów `9db15680` i dostępnych artefaktach.

## Kontrola

- Scenariusz: Rzym (owner 0) → Ostia (owner 15), FALA 948, tura 1, dwa gesty LPM.
- Przed gestami: Praca runtime 120, snapshot HUD 120 i widoczny HUD 120. Etykieta ceny Drogi: 30 P.
- Oba gesty: brak podglądu; widoczny komunikat „Niedozwolone — Droga musi łączyć się z miastem lub już istniejącą drogą”. Po zwolnieniu nie widać nowego odcinka. Stan zapisany przez runner i niezależny replay pozostaje Praca 120 → 120, tura 1, owner Ostii 15.
- Obrazy otwarcia i próby potwierdzają saldo i cenę; stan JSON oraz niezależny replay wiążą odczyty przed/po z tą samą sesją. To usuwa wcześniejszą rozbieżność, gdzie hook zmieniał runtime, lecz nie cache HUD.

## Zakres wniosku i testy

**Zamykam test zachowania:** w tym scenariuszu obcy cel został odrzucony mimo salda czterokrotnie wyższego niż etykietowany koszt, bez widocznego wydatku ani budowy. Niezależny replay raportuje uruchomienie `node /dev/shm/road-foreign-retest-valid.cjs` na serwowanym lokalnie bundlu `gra-robocza/Gra-ROBOCZA.html`, w osobnym kontekście headless Chromium. W Final Control przejrzałem kod runnera, JSON, raporty i zrzuty; nie uruchamiałem dodatkowych testów jednostkowych/integracyjnych.

**Ograniczenie:** toast opisuje ogólną kwalifikację połączenia. Próba nie izoluje warunku „własne miasto jako koniec” od filtra korytarza/terytorium ani innych warunków trasy; runner nie audytuje bezpośrednio warstw wszystkich heksów. Zatem wynik nie zamyka takiego szczegółowego testu przyczynowości.

## Zmiany

Raport wyłącznie Final Control; brak zmian w kodzie gry, brak testów dodanych, brak push/deploy.
