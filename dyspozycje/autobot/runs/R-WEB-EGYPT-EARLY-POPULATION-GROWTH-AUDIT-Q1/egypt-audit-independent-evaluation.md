# Niezależna ewaluacja — R-WEB-EGYPT-EARLY-POPULATION-GROWTH-AUDIT-Q1

**Zakres:** zdalny commit `7982c886` oraz rodzic `83e1c47d` na `codex/egypt-early-population-audit`. Przeczytano procedurę AutoBot, workflow Git i kolejkę WEB. Brak zmian kodu gry; brak operacji checkout/add/commit/push.

**Werdykt: PASS-WITH-NOTES dla wąskiej obserwacji informacyjnej.** Nie jest to rozstrzygnięcie zgłoszonej anomalii ani werdykt o balansie. Rodzic `83e1c47d` jest przodkiem `7982c886`.

## Ustalenia / zarzuty

1. **25 tur na FALA947 jest rzeczywistą, lecz ograniczoną obserwacją.** JSON podaje start na turze 1, 25 ukończonych przejść i ostatnią próbkę na turze 26. Hashy artefaktu FALA947 podano. Obserwacja daje jedynie migawki agregatów Egiptu i Grecji (tury 1, 6, 8, 10, 15, 20, 23, 26); nie odtwarza wskazanego pierwotnego zapisu. Następna tura przekroczyła timeout 30 s, więc cel 30 tur nie został osiągnięty.

2. **Brak dopasowanej kohorty uniemożliwia porównanie przyczynowe.** Skrypt agreguje wszystkie miasta każdej cywilizacji, bez stałych ID miast; liczba miast Grecji zmienia się z 7 do 9, a Egiptu pozostaje 7. Miasta mają niekontrolowane położenie/wiek i nie zapisano wejść wzrostu per miasto. Średnie na turze 26 (Egipt 8,429; Grecja 6,333) nie izolują bonusu Egiptu i nie pokazują, że to ustawienie kultury/religii spowodowało obserwowaną różnicę. Raport operatora sam prawidłowo zaznacza te granice.

3. **Dowód surowy jest niepełny, a ścieżka dopuszcza mutację bramek.** `live-fala947-long-window.json` mówi `rawStdoutRetained: false`; końcowy zapis pełnego przebiegu nie powstał po timeoutie. Runner wywołuje `setPlayerTreasury`/`setPlayerGranary`, jeśli bramka końca tury blokuje. Raport twierdzi, że wszystkie zapisane próbki miały `gateBypass: false`, co oznacza, że ta gałąź nie powinna była zadziałać, ale brak surowego logu utrudnia niezależne potwierdzenie. Zachować jako ograniczenie audytowalności, nie dowód, że modyfikacja zaszła.

4. **FALA948 nie dostarcza wyniku gameplay.** Rodzic dokumentuje brak grywalnej mapy, 0 miast i 0 tur przy zatrzymaniu na generowaniu mapy. To blokada środowiska/harnessu, a nie potwierdzenie ani obalenie wzrostu Egiptu. JSON podaje całkowity czas 130858 ms przy capie mapy 90 s; ponieważ nie rozdziela czasu generowania od zamykania przeglądarki, nie da się ustalić, czy sam limit został przekroczony. Nie traktować tego jako nowego pomiaru wzrostu.

5. **Do szerszego audytu AI można przenieść dowód formuły, bez ponawiania tej samej próby.** Istniejący fixture na przypiętym źródle FALA947 ma 45/45 wpisów civ-era i 9 porównań z równymi wejściami; operator podaje też 71/71 testu bonusów oraz 122/122 testu okablowania macierzy. Można cytować te wyniki jako kontrolę formuły cywilizacja/epoka i wykorzystać test/skrypt jako punkt wyjścia. Nie należy ponownie uruchamiać tej samej 25-turowej agregacji Egipt–Grecja ani liczyć jej jako pomiaru dopasowanych miast. Szersze badanie powinno dodać niezależne pytanie (np. decyzje AI/racje i rozliczenia wzrostu) i zapisywać stałe ID/kohortę; pierwotny save/seed nadal jest wymagany do ustalenia przyczyny zgłoszonego przypadku.

## Odpowiedzi ewaluatora

- **SCOPE:** adekwatny do częściowej obserwacji audytowej; bez zmian produktu.
- **NO-SIDE-EFFECT:** raportowane użycie FALA947/FALA948 nie zmienia źródeł gry. Runner ma warunkową ścieżkę zmiany zasobów, której użycia nie wykazano.
- **NO-REGRESSION:** nie dotyczy zmian kodu; brak dowodu regresji.
- **METRYKI:** hash FALA947, ustawienia, liczba tur, próbki i powód stopu są zapisane. Brakuje surowego stdout i danych per-miasto.
- **JAKOŚĆ:** wystarczająca dla opisu agregatów, niewystarczająca do przyczynowego wniosku albo do zamknięcia zgłoszenia.

**Rekomendacja:** zachować wynik jako częściową obserwację; status anomalii pozostawić nierozstrzygnięty do czasu save/seed lub odtwarzalnego testu z kohortą dopasowaną po wieku i stałych ID. Bez push.
