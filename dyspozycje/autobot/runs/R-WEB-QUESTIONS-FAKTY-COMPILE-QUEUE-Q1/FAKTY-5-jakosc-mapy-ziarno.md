# FAKTY 5 — R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1 · jakość mapy i numer ziarna w kreatorze

**Status gotowości: GOTOWE DO TURNIEJU**

## Co się dzieje dziś
- Jakość mapy w kreatorze (niska, średnia, wysoka) zmienia tylko wygląd mapy. Nie zmienia wyniku generatora.
- Pomiar: dla tego samego ziarna świat wyszedł identyczny przy niskiej, średniej i wysokiej jakości (ta sama mapa, ten sam wynik kontrolny).
- W kreatorze nie ma pola numeru ziarna. Świat dostaje ziarno losowe przy każdym starcie.
- Wcześniejsza analiza wskazała, że nawet ten sam numer ziarna może dać inną mapę w przeglądarce (kolejność zależy od losowości i sposobu działania przeglądarki). Poprawka jest przygotowana, ale nie wdrożona, bo zmieniłaby świat każdego ziarna (wg raportu).

## Czego NIE zmierzono
- Czy jakość wysoka daje inny wynik gry poza wyglądem (np. gęstość detali): NIE ZMIERZONO poza identycznością świata.
- Ile razy z rzędu ten sam numer daje tę samą mapę po wdrożeniu poprawki: NIE ZMIERZONO.
- Czy gracze chcą pola ziarna w kreatorze: pytanie o wartość, nie o fakt.

## Warianty (skutek dla gracza)
- A. Jakość zostaje jako ustawienie wyglądu, a pole ziarna dochodzi do kreatora. Skutek: gracz może wrócić do tej samej mapy; wymaga wdrożenia poprawki powtarzalności.
- B. Jakość usuwamy z kreatora (zostaje domyślna). Skutek: mniej mylącego ustawienia, ale znika wybór wyglądu, który dziś istnieje.
- C. Jakość zaczyna zmieniać świat (gęstość detali generatora). Skutek: inna mapa przy tym samym ustawieniu; czas generowania NIE ZMIERZONO.

## Co obejmuje decyzja
Czy kreator ma pokazywać jakość mapy i numer ziarna oraz czy mają działać jako powtarzalne ustawienia.

## Pomiar, którego brakuje
Ten sam numer ziarna trzy razy w przeglądarce, z porównaniem świata po każdym starcie; oraz porównanie świata dla niskiej i wysokiej jakości przy innym numerze ziarna.

Źródła: runs/R-WEB-SETTINGS-ADMINISTRATORS-WIZARD-Q1 i runs/R-WEB-NEWGAME-WIZARD-REMAINING-SETTINGS-MEASURE-Q1 (raport Final Control, commit 14404b15f); runs/R-WEB-NEWGAME-WIZARD-SETTINGS-WIRING-AUDIT-Q1 (raport r5, commit c50096ee5); rejestr: wpis o determinizmie map (SEED1ND).

AKTUALIZACJA 2026-12-07 (orkiestrator): poprawka powtarzalności map (ten sam numer ziarna = ta sama mapa) JEST już wdrożona w FALI 969 (decyzja właściciela Q59=A). Zdanie „Poprawka jest przygotowana, ale nie wdrożona” jest nieaktualne. Powtarzalność w przeglądarce po wdrożeniu (kilka startów z rzędu): NIE ZMIERZONO.
