Tabela wygenerowana przez `pomiary/bm-analyze.cjs` (runda 2, poprawione etykiety). Źródła: `dowody/cand-shim0.json`, `dowody/base-shim1.json`, `dowody/base-shim0.json`.

Uwagi do kolumn (poprawka rundy 2):
- "wygrana ATAKUJĄCEGO / wygrana OBRONCY / limit": kolejność zgodna z nagłówkiem (wcześniejsza wersja miała nagłówek odwrócony).
- "tury": `roundsLast` to numer rundy na końcu zapisu; limit 30 tur daje wartość 31.
- "wywołania ataku _doAttack": liczba wywołań ciosu w harnessie, NIE liczba trafień ani obrażeń (harness nie zapisuje HP). Nie służą do wniosków o sile komputera.
- "żywi na początku OSTATNIEJ rundy": stan z pierwszego snapshotu ostatniej rundy, NIE stan końcowy bitwy (stanu końcowego harness nie zapisuje).

| scenariusz | tryb rozkazow | wersja | n | koniec: wygrana ATAKUJACEGO / wygrana OBRONCY / limit tur | tury (srednia) | tury (min-max) | rozkazy gracza (sr.) | wywolania ataku gracza _doAttack (sr., NIE trafienia ani obrazenia) | wywolania ataku komputera _doAttack (sr., NIE trafienia ani obrazenia) | atakujacy zywi na poczatku OSTATNIEJ rundy (sr.) | obronca zywy na poczatku OSTATNIEJ rundy (sr.) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| piechota lustro: Hastati 6 vs Hastati 6 | move | cand shim=0 | 6 | 0 / 5 / 1 | 26.83 | 21-31 | 6.00 | 50.83 | 137.33 | 1.17 | 6.00 |
| piechota lustro: Hastati 6 vs Hastati 6 | attack | cand shim=0 | 6 | 0 / 5 / 1 | 26.83 | 21-31 | 6.00 | 50.83 | 137.33 | 1.17 | 6.00 |
| mieszana: Hastati 6 + Lucznik 4 vs Hastati 6 + Lucznik 4 | move | cand shim=0 | 6 | 0 / 6 / 0 | 24.33 | 18-27 | 10.00 | 42.33 | 171.67 | 1.17 | 10.00 |
| mieszana: Hastati 6 + Lucznik 4 vs Hastati 6 + Lucznik 4 | attack | cand shim=0 | 6 | 0 / 6 / 0 | 22.17 | 16-27 | 10.00 | 64.33 | 163.00 | 1.00 | 10.00 |
| piechota lustro: Hastati 6 vs Hastati 6 | move | base shim=1 | 6 | 0 / 0 / 6 | 31.00 | 31-31 | 6.00 | 48.17 | 56.83 | 5.00 | 5.17 |
| piechota lustro: Hastati 6 vs Hastati 6 | attack | base shim=1 | 6 | 3 / 0 / 3 | 28.33 | 22-31 | 12.17 | 104.33 | 51.00 | 5.33 | 3.00 |
| mieszana: Hastati 6 + Lucznik 4 vs Hastati 6 + Lucznik 4 | move | base shim=1 | 6 | 0 / 0 / 6 | 31.00 | 31-31 | 10.00 | 47.67 | 103.50 | 6.83 | 8.83 |
| mieszana: Hastati 6 + Lucznik 4 vs Hastati 6 + Lucznik 4 | attack | base shim=1 | 6 | 1 / 0 / 5 | 30.50 | 28-31 | 14.83 | 104.00 | 99.00 | 7.33 | 7.00 |
| piechota lustro: Hastati 6 vs Hastati 6 | move | base shim=0 | 2 | 0 / 0 / 2 | 31.00 | 31-31 | 6.00 | 45.50 | 53.00 | 5.00 | 5.50 |
| piechota lustro: Hastati 6 vs Hastati 6 | attack | base shim=0 | 2 | 1 / 0 / 1 | 28.50 | 26-31 | 13.50 | 141.00 | 56.50 | 5.50 | 2.00 |
| mieszana: Hastati 6 + Lucznik 4 vs Hastati 6 + Lucznik 4 | move | base shim=0 | 2 | 0 / 0 / 2 | 31.00 | 31-31 | 10.00 | 47.00 | 102.50 | 6.50 | 9.00 |
| mieszana: Hastati 6 + Lucznik 4 vs Hastati 6 + Lucznik 4 | attack | base shim=0 | 2 | 0 / 0 / 2 | 31.00 | 31-31 | 10.00 | 91.00 | 97.00 | 7.50 | 7.00 |

Rozkład obrońcy żywego na początku ostatniej rundy (min-max, n = 6 lub 2):
- cand shim=0, lustro, move i attack: 6-6 (12 przebiegów; obrońca w ostatniej rundzie ma pełny stan).
- cand shim=0, mieszana, move i attack: 10-10.
- base shim=1, lustro: move 5-6, attack 1-6; mieszana: move 7-10, attack 5-8.
- base shim=0 (ziarna 1-2): lustro move 5-6, attack 1-3; mieszana move 8-10, attack 6-8.

Ziarna (seed) na wersję: cand/shim0: 1,2,3,4,5,6; base/shim1: 1,2,3,4,5,6; base/shim0: 1,2
Błędy strony (pageerror) w przebiegach: 0; przebiegi z timedOut: 0

Obserwacja wymagająca weryfikacji (NIE ZMIERZONO przyczyny): na kandydacie ed46bfefe w lustrze obrońca nie traci żadnej jednostki w 12 z 12 przebiegów (6 ziaren × move/attack), mimo 36-78 wywołań ataku gracza; na bazie obrońca ponosi straty we wszystkich przebiegach. Może to być błąd gry (ciosy gracza bez skutku na kandydacie) albo artefakt harnessu. Nie rozstrzygnięte w tej rundzie.
Obserwacja: w lustrze (scenariusz 1) rozkazy `move` i `attack` dają na kandydacie identyczne przebiegi (te same wiersze pozycji i kroków, ta sama liczba wywołań ataku) dla 6 ziaren; w mieszanej różnią się. Przyczyna NIE ZMIERZONO.
