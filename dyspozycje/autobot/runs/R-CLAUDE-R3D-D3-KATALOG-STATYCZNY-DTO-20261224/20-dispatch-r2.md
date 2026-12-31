# DISPATCH RUNDA 2/5 — R-CLAUDE-R3D-D3-KATALOG-STATYCZNY-DTO-20261224
WYZWALACZ: BLOCK Operatora r1 (raport 10-operator-r1.md). Obie blokady rozstrzygnięte przez dział D3; dispatch 00 obowiązuje w pozostałej części.

## Rozstrzygnięcia
1. **Dane silnika różne od weba nie blokują tematu.** Katalog podaje dane, na których silnik naprawdę gra (te same stałe / pliki, z których liczą reguły), żeby karta nie pokazywała innych liczb niż gra. Aktualizacja plików danych do pinu to osobna praca działu D6 (poz. 39 units, poz. 62 tech; counters, terrain-improvements i ui-params zgłoszone orkiestratorowi). Po niej katalog poda nowe wartości bez zmian w kodzie. Plików danych nie zmieniaj.
2. **Zakres:** wszystkie pola StaticCatalogDto, które front czyta (tabele 1a-1c raportu r1), nie tylko 12 kluczy. Pola nieczytane: podaj, jeśli źródło jest gotowe w silniku i tanie, inaczej nazwij jako lukę. `wiki`: jeśli danych nie ma w silniku, luka z dowodem.
3. **Osobna komenda odczytu** (np. GetStaticCatalog), nie rozszerzenie GetNewGameCatalog: ok. 480 kB danych, których kreator nie czyta. Bez sesji i bez zmiany stanu.
4. Stałe i teksty, których silnik nie ma, a są czystym odczytem weba: przenieś 1:1 z pinu. Teksty wyświetlane: najpierw sprawdź, jak front trzyma teksty (locales i18n, krok i18n-kod-en); w Ruście nie dodawaj nowych polskich zdań, jeśli front ma na nie miejsce. Zapisz w raporcie, gdzie trafiło każde pole.

## GOAL (doprecyzowany)
Front dostaje z silnika katalog statyczny: dane równe danym, na których gra silnik, a stałe i wartości wyliczane równe regułom weba na pinie 07d2fbd72. Żadne pole czytane przez panele nie jest w produkcji undefined ani zaślepką; czego silnik nie zna, jest nazwane.

## Kryteria zmienione względem 00
- Kryterium 1: tabela r1 uzupełniona. Każda „równość nie zweryfikowana” i każde „wg komentarza” zastąpione porównaniem z linią pinu; każde „LUKA-?” rozstrzygnięte.
- Kryterium 5: wektory z weba dla stałych i wartości wyliczanych oraz dla danych równych (buildings, wonders, powerHudLabelPl, handelSurowceKeys, mapGenPhase*, techTerrainUnlockLabels, terrainImprovementWorkCost). Dla danych różnych (units, counters, tech, terrainImprovements) test sprawdza, że katalog podaje wszystkie rekordy i pola pliku danych silnika bez strat. Test nie może przypinać dzisiejszych różnic, bo aktualizacja danych w D6 nie powinna go czerwienić.
- Kryterium 3: zmierz rozmiar i czas zbudowania nowej odpowiedzi oraz ustal, kiedy front ją pobiera. Moduły czytające katalog w chwili ewaluacji (lista w r1) muszą go mieć wcześniej; dowód testem.
- Wszystkie bramki z 00 uruchomione. Bramki dłuższe niż limit pierwszego planu puszczaj w tle i czekaj na wynik; „przerwana limitem” nie jest wynikiem.

## Reguła przeciw samooszukiwaniu
Zakaz BLOCK z powodu różnic danych opisanych wyżej. Zakaz uznania pola za równe na podstawie komentarza w types.ts. Pole, którego nie sprawdzono, jest w raporcie oznaczone jako niesprawdzone.
