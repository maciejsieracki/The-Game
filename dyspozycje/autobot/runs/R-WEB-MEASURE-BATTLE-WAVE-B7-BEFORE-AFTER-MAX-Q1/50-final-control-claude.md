STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na kopiach poza repo; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1
GOAL: liczbowo pokazać zmianę bitwy po fali (rundy, wynik, straty), baza 1a571aee1 vs kandydat ed46bfefe, S1-S7, poziom maksymalny.
ZMIANY/COMMIT: kandydat 9525eea52; potomek ed46bfefe (merge-base --is-ancestor: TAK). git diff --stat ed46bfefe 9525eea52: 15 plików, +6079, wszystkie w dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-WAVE-B7-BEFORE-AFTER-MAX-Q1/; diff w gra/ pusty (zero zmian gry). Allowlista zachowana.
TESTY (własne, nie z raportu):
- tsc / 5 bramek referencyjnych: NIE URUCHOMIONO, bo diff nie dotyka gra/ (kod identyczny z ed46bfefe).
- Powtórna agregacja k4.cjs na base-battles.json i cand-battles.json: wynik identyczny z k4-summary.json (cmp SAME). Tabela K4 z raportu obrony odtworzona co do liczby: S1 18,5->15; S2 14->12,5; S3 6,5->6,5; S4a 5->4,5; S4b 20,5->16; wygrane S1 3/5 vs 3/4 + 1 nierozstrzygnięta; straty zwycięzcy S1 5,75->2,57, S2 2,25->1,00; pageErrors 0; ERRORS {}.
- Poziom maksymalny zweryfikowany w kodzie ed46bfefe: gra/tools/battle-engagement-lock-entry.ts l.55/536 _setSpeedIdx(9), l.434 attacker/defenderDifficultyCombatMult 1.05 (symetrycznie). Surowe JSON z sondy nie mają pola speedMul; 512 dotyczy tylko starego auto-*-bitwa-duza-idx9.json.
OCENA ZARZUTÓW EVALUATORA:
1. Tylko 1 scenariusz: ODDAL częściowo. Zmierzono S1-S4b (5 składów x 8 ziaren x 2 drzewa = 80 bitew). S5, S6, S7 NIE ZMIERZONO - uczciwie oznaczone; ograniczenie sondy, nie zaniedbanie. Zakres tematu niedomknięty (BLOKADY).
2. Brak K1/K4/K5: NAPRAWIONE (K1-harness.md, tabela K4, wniosek K5; tabela odtworzona).
3. Poziom maksymalny: ODDAL. Prędkość 9 i trudność x1,05 są w kodzie sondy; symetria x1,05 to przybliżenie, jawnie opisane. Wariant asymetryczny i skip/ręczny NIE ZMIERZONO.
4. Identyfikacja buildów: ODDAL. Hashe drzew gra zamiast MD5 dist, load-start.txt; wystarczające dla dev servera.
5. Powtarzalność: NAPRAWIONE (drv/gen/k4/qs z argumentem ścieżki; k4 powtórzone przeze mnie). Stary measure-auto.cjs oznaczony jako nieużywany.
6. Wiązanie przyczynowe i istotność: NAPRAWIONE (usunięte; n=8 opisowo).
UWAGI (nie blokujące):
- K1-harness.md w sekcji "Znane ograniczenia" zawiera zdania sprzeczne z resztą pliku (speedMul 512 jako stan obecnego pomiaru; "najwyższego poziomu trudności nie ustawiałem"). Pozostałość rundy 1; kod i reszta K1 mówią 8 i x1,05. Do usunięcia przy kolejnej edycji; liczb nie zmienia.
- Baza ma shimy sondy; liczniki violations bazy niewiarygodne (np. S2 baza viol=333), słusznie nieużyte.
- Wnioski K5 ostrożne: różnicę długości widać wyraźnie tylko w S4b (17-22 vs 15-19); S1/S2 rozrzuty nakładają się; zwycięzca bez zmiany w zmierzonych składach. Stary wynik bitwa-duza (wydłużenie) ma przeciwny kierunek i jest nieodtworzony - kierunek zależy od składu, nie uogólniać.
- Do osobnej analizy: 3 naruszenia niezmiennika "cel nie jest pierwszym wiążącym" w S4b kandydata (ziarna 2, 4, 8); łucznicy w S3 bez zabójstw w obu drzewach.
BLOKADY: S5/S6/S7 NIE ZMIERZONO; wariant gracz x1,00 vs AI x1,05 NIE ZMIERZONO; tryb skip/ręczny NIE ZMIERZONO.
RUNDY: 2/5 (FC po rundzie 2).
NASTĘPNY KROK: orkiestrator przyjmuje S1-S4b do decyzji o fali z zastrzeżeniem braku S5-S7; osobny temat: rozszerzenie sondy (zasadzka, mury/machiny, tryb ręczny), analiza niezmiennika S4b i łuczników.
DEPLOY/PUSH: NIE WYKONANO
