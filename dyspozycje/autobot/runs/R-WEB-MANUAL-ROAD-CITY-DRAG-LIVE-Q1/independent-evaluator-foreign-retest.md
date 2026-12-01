# Niezależny werdykt — uzupełniająca próba obcego miasta

**Temat:** `R-WEB-MANUAL-ROAD-CITY-DRAG-LIVE-Q1`  
**Werdykt:** `PASS-WITH-NOTES` dla widocznego wyniku interakcji; `E1` pozostaje częściowo otwarty z powodu rozbieżności zasobów w dowodach.  
**Dowód operatora:** commit `71d72e2dd3690b28e0f0639f04e095214de9b3c5`, plik `foreign-retest-report.md` oraz trzy zapisane zrzuty PNG.  
**Porównanie:** zarzut `E1` z `2f4b23e6` dotyczył wcześniejszego podejścia do obcego celu przy 0 Pracy, przez co brak budowy mógł wynikać z braku zasobów.

## Ustalenia

1. **Obcy cel i gest — zgodne z opisem.** Zrzut otwarcia pokazuje tryb budowania, Rzym oraz Ostia jako miasto-państwo. Zrzut podczas przeciągania pokazuje komunikat `Niedozwolone — Droga musi łączyć się z miastem lub już istniejącą drogą` i nie pokazuje podglądu trasy. Raport operatora opisuje dwa gesty `page.mouse` między widocznym kaflem Rzymu a widocznym kaflem Ostii; same zrzuty są zgodne z końcowym położeniem kursora przy Ostii. Nie ma surowego śladu zdarzeń DOM ani nagrania, więc sekwencję gestu znamy z raportu, nie z niezależnego audytu wejścia.
2. **Brak wydatku i odcinków — wizualnie zgodny.** Zrzut po zwolnieniu nie pokazuje drogi ani podglądu między miastami. Wskaźnik zasobu ma tę samą widoczną wartość przed gestem i po nim. Zrzuty nie zawierają bezpośredniego zrzutu warstw każdego heksu, więc potwierdzają brak widocznej zmiany, nie bajtowy brak zmian na całym korytarzu.
3. **Koszt drogi — potwierdzony jako etykieta UI.** Panel ulepszeń pokazuje `Droga 30 P`. To wspiera stwierdzenie, że pojedynczy odcinek kosztuje 30 Pracy.
4. **120 Pracy — niepotwierdzone przez zachowane obrazy.** Raport operatora podaje stan początkowy 120 i niezmienione 120 po obu próbach. Jednak na wszystkich trzech dołączonych zrzutach pasek zasobów u góry pokazuje `Praca 0` (z `+6 / +6`), nie 120. W paczce nie ma JSON-a ze stanem gry ani innego zrzutu/telemetrii, które wyjaśniałyby tę różnicę. Zatem wynik jest zgodny z odrzuceniem obcego miasta, ale zapisany dowód nie rozstrzyga niezależnie, czy próba rzeczywiście rozpoczęła się z 120 Pracy.

## Dispozycja względem E1

Próba usuwa słabość poprzedniego testu tylko na poziomie raportowanej konfiguracji: 120 jest większe od kosztu 30. Obrazy w paczce przeczą jednak tej wartości i pokazują 0, więc nie zamykam E1 bez zrzutu stanu przed i po z tej samej sesji, który wykaże 120 → 120. Widoczne odrzucenie celu, brak podglądu i brak widocznej drogi są wiarygodnymi obserwacjami; nie wykazują błędu produktu. To ocena zachowanych artefaktów, nie nowy replay ani zgoda na integrację lub wydanie.
