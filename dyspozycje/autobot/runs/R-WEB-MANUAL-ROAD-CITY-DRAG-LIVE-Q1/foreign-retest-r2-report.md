# Uzupełniająca próba obcego miasta — runda 2 (2026-12-01)

## Przyczyna rozbieżności z poprzednim raportem

Poprzedni runner wywoływał `window.__civTest.setPraca(120)`. Ten setter ustawia `playerPracaPool`, ale nie aktualizuje migawki HUD `_lastPraca`. Odczyt runtime `__civTest.state().praca` wskazywał zatem 120, podczas gdy HUD i `hudPracaSnapshotForTest(0)` nadal pokazywały 0. Potwierdza to kontrakt hooka w `gra/src/game/civ-test-hooks.ts` oraz setter `setPracaPool` podpięty w `main.ts`.

Do retestu użyłem istniejącego testowego `__hotSeatTestDebug.setOwnerPracaPoolForTest(0,120)`. Produkcyjny `setOwnerPracaPool` zapisuje nim jednocześnie pulę właściciela i odpowiadający cache HUD. Przed gestami trzy odczyty były zgodne: runtime 120, migawka HUD 120, widoczny chip HUD 120. Label kosztu Drogi na panelu budowy wynosił 30 P.

## Zakres i izolacja

- Niezależny headless Chromium i osobny kontekst na lokalnym HTTP, uruchomiony na bundlu `gra-robocza/Gra-ROBOCZA.html` (FALA 948); użyto URL `?skipMenuRedirect=1&civTest=1&civSeed=4242`.
- Świat utworzony przez zwykłą ścieżkę nowej gry i testowy hook ustawienia scenariusza; brak zapisu gry. Gracz: Rzym, owner 0, `(29,49)`. Cel: Ostia, miasto-państwo, owner 15, `(31,52)`.
- Aktywowałem tryb budowy i wybrałem „Droga” w panelu. Obie próby wykonały `page.mouse` LPM-down, ruch w 10 krokach i LPM-up z widocznego kafla Rzymu na widoczny kafel Ostii.
- Nie zmieniano kodu gry ani nie używano wspólnego okna/przeglądarki. Niczego nie pushowano.

## Wynik i runtime przed/po

W obu próbach podgląd trasy się nie pojawił. UI pokazał `Niedozwolone — Droga musi łączyć się z miastem lub już istniejącą drogą`. Nie widać zbudowanej drogi. Runtime przed i po każdym zwolnieniu pozostał na turze 1, Praca `120 → 120`, HUD snapshot `120 → 120`; rekord Ostii nadal ma `ownerId: 15`. Cena 30 P była pokryta, więc brak zmiany nie wynika z zerowego/niewystarczającego salda Pracy.

Wynik wspiera odrzucenie obcego miasta jako końca ręcznej trasy przy dodatnim saldzie. Nie rozstrzyga osobno, czy brak podglądu wynika z reguły „własne miasto jako koniec” czy z filtra korytarza przy obcym terytorium. Obrazy świadczą o braku widocznej zmiany; nie wykonywano bajtowego audytu warstw każdego heksu.

## Artefakty

- `foreign-retest-r2-open.png` — tryb budowy i aktywny chip Pracy przed gestami.
- `foreign-retest-r2-attempt-{1,2}-preview.png` — stan podczas ruchu; chip 120 i widoczny toast odmowy.
- `foreign-retest-r2-attempt-{1,2}-post.png` — stan po zwolnieniu; brak widocznej nowej drogi, Praca 120.
- `foreign-retest-r2-state.json` — zwięzły odczyt danych przed/po.
- `foreign-retest-r2-runner.cjs` — runner Playwright.

## Ograniczenia

Runner odczytuje runtime pulę, snapshot HUD i rekordy miast; nie enumeruje bezpośrednio warstw każdego heksu korytarza. Zrzuty są dowodem UI, nie pełnym audytem danych mapy. Zrzut poprzedniego testu pozostaje zgodny z raportem Operatora tylko na poziomie runtime: przyczyną widocznego 0 był brak synchronizacji cache w użytym hooku ustawiającym pulę.
