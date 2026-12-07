STATUS: PASS-WITH-NOTES
DOMAIN: PROCESS/GAME (temat informacyjny: zero zmian kodu i danych gry; zmiany tylko w plikach FAKTY)
TEMAT: R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1
GOAL: poprawić dziewięć plików FAKTY wg zarzutów Evaluatora (e5175254c), tak aby były czytelne dla osoby spoza projektu i zgodne z kodem.
ZMIANY/COMMIT: FAKTY-1, FAKTY-2, FAKTY-3, FAKTY-4, FAKTY-5, FAKTY-7, FAKTY-8, FAKTY-9 w dyspozycje/autobot/runs/R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1/ (commit: SHA czubka w polu sha). FAKTY-6 bez zmian (zarzut nie dotyczył tego pliku). Zero zmian w gra/.
TESTY: odczyt kodu (nie uruchamiano gry ani testów):
- gra/src/game/combat.ts: combatNormField zwraca zapas 50 dla „—” (linia 149-153); combatUnitFromDef normalizuje „Kara obrony z flanki (%)” zapasem 50 (linia 228); flankRearDefensePenalty czyta to pole (linia 614-628).
- gra/data/units.json: 75 wierszy, 6 z „—” (Zwiadowca, Galera, Taran, Taran okuty, Katapulta, Wieża oblężnicza) — zliczenie ponowione tym samym skryptem: 75 / 6.
- gra/data/population-growth-civ-bonuses.json: difficultyBonus easy=2, normal=1, hard=0; stosowane tylko dla właściciela-człowieka (population-growth-v85.ts:119-124).
- Pomiar w bitwie (skutek braku kary dla 6 jednostek): NIE ZMIERZONO.
- Pomiar wartości z raportów (czasy 645 s / ok. 36 min, 77,06%, 17 i 18 sprawdzeń, 14 AI): przepisany z raportów cytowanych w plikach; NIE PONOWIONO.
BLOKADY: brak. Nierozstrzygnięte w treści oznaczone jako NIE USTALONO (hot-seat: sprzeczność rejestru z wpisem #361; liczba przebiegów pomiaru czasu 80% lądu; wpływ przepisów o progach wzrostu).
RUNDY: 2/5 (runda 1 PASS-WITH-NOTES; ta runda = obrona)

ODPOWIEDZI NA ZARZUTY:
1. FAKTY-7 — PRZYJMUJĘ. Kod potwierdza: 6 jednostek z „—” dostaje dziś 50% kary z flanki (zapas combatNormField). Plik przepisany: status GOTOWE DO TURNIEJU (skutek ustalony w kodzie, nie w bitwie), warianty A/B/C opisują różne skutki (A: 50% jawnie w danych; B: 0%; C: zależnie od rodzaju). Dowód: combat.ts:149-153, :228, :614-628.
2. FAKTY-2 — PRZYJMUJĘ. Usunięto uogólnienie „niezależnie od tego, ile wybrano”. Zdanie teraz: „Przy wyborze 14 przeciwników świat tworzy 7”; 3, 5, 10 oznaczone NIE ZMIERZONO.
3. Żargon — PRZYJMUJĘ. Usunięto „hash”, „harness”, „pkt”, „tolerancja ±5 pkt”, „raport Final Control” z treści (zostają tylko w liniach „Źródła”, które dyspozycja dopuszcza). Sprawdzone grep-em po plikach FAKTY: brak trafień poza jednym odnośnikiem w linii Źródła (poprawiony w FAKTY-3).
4. FAKTY-9 — PRZYJMUJĘ. Usunięto „zgodnie z tym, co gracz wybrał przy starcie” i „bardzo stare zapisy”. Wariant A: „Zapisy bez ustawień kreatora wczytują się z wioskami wyłączonymi. Skutek: po wczytaniu takiego zapisu nie ma nagród z wiosek.” Liczba takich zapisów: BRAK DANYCH.
5. FAKTY-4 — PRZYJMUJĘ z uzupełnieniem. Liczby +2/+1/0 nie pochodzą z trzech raportów FC, ale są w pliku danych gra/data/population-growth-civ-bonuses.json (difficultyBonus) — cytat i ścieżka dodane. Zdanie „progi wzrostu martwe” przeniesiono do NIE USTALONO (bez przebiegu). Pomiar tempa wzrostu (wolny/normalny/wysoki) usunięto z treści i oddzielono jako osobne ustawienie.
6. FAKTY-1 — PRZYJMUJĘ. Wariant B zmieniony z „etykiety” na inny skutek (nacja przydzielona automatycznie). „Brak wyboru nacji dla gracza 2” oznaczono jako NIE ZWERYFIKOWANO (wpis rejestru), a sprzeczność z zadaniem #361 (hot-seat podpięty) wpisano jako NIE USTALONO.
7. FAKTY-3 — PRZYJMUJĘ. Zdanie „oba pomiary były pojedyncze” usunięto; liczbę przebiegów oznaczono NIE USTALONO. Usunięto też „tolerancja ±5 pkt”; wynik podano jako 77,06% lądu.

NASTĘPNY KROK: orkiestrator — ocena Evaluatora (kolejna runda) i Final Control; po PASS kandydaci GOTOWE DO TURNIEJU wg tabeli (2, 3, 4, 5, 7, 8 po korekcie) wchodzą do C-018.
DEPLOY/PUSH: NIE WYKONANO
