STATUS: FAIL
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-MATRIX-Q1 (Evaluator, runda 4/5)
GOAL: macierz zapis/wczytanie na MAKSIMUM po poprawce, A==A' >=10 tur x2, klik UI >=6 tur, render po wczytaniu.
ZMIANY-COMMIT: oceniony kandydat ad1c6473471f8b4280df1a3b71203ce10151134e (baza 1dbd21efc). Allowlista OK: zmienione tylko gra/tools/save-load-continuity-*.cjs (3 pliki), dokument analizy, runs/R-WEB-SAVE-LOAD-MATRIX-Q1/**; gra/src, gra/data, WERSJE.md bez zmian (git diff --name-only). Osłabionych testów brak.
TESTY (własne, surowe wyjście): tsc --noEmit 0 bledow; logic-test 213/213; early-grace-15 33 passed 0 failed. ai-test 297/0 i pozostale bramki referencyjne nie byly uruchamiane powtornie (gra/src bez zmian wzgledem bazy, wiec wynik bazy dziedziczony; NIE ZMIERZONO osobno). Pomiarow na zywo (Chromium, kilkanascie minut/komorka) nie powtarzalem; sprawdzilem dane w repo: wszystkie r4-B-*.json maja verdict PASS, pageErrors 0, cfgUsed rivals=9 civTypes=14 barbarzyncy trudny. Mutacja: komparator aa-compare na danych syntetycznych: rowne 12/12 PASS, 1 zmieniona tura 11/12 FAIL (komparator dziala). Surowe stany A dla r4-AA nie sa w repo, wiec A==A' nie do odtworzenia z commita.
ZARZUTY: patrz zarzuty[] w wyniku.
BLOKADY: brak
RUNDY: 4/5
NASTEPNY KROK: Final Control / korekta Operatora
DEPLOY-PUSH: NIE WYKONANO

ZARZUTY
1. Komorki max/7/t3 i max/7/t10 w dokumencie (sekcja 00.1) sa liczone jako "na maksimum" z danych r2, a r2-B-max-7-t3/t10.json i B-max-7-*.json maja cfgUsed rivals=2 civTypes=15 (lub brak cfgUsed) - NIE maksimum (rivals 9, civTypes 14); dispatch r3 wprost mowi, ze dane r2 na rivals=2 nie sa dowodem. Teza "12/12 na maksimum" jest zawyzona; faktycznie na maksimum po poprawce: 10 z 12 (+ max/4242 t3/t10 z r3d).
2. max/4242/t3 i max/4242/t10 oparte o dane r3d/r2 sprzed poprawki FALI 937 (dokument sam: "kod przed FALA 937"); dispatch wymagal pomiaru po poprawce dla komorek niezrealizowanych po niej.
3. Klik UI max/7/t3: czysty klik tylko 3/3 tur; "6/6" to 3 + 3 z checkpointu w swiezej sesji - nie spelnia kryterium >=6 tur po jednym kliku. max/4242 dirty=1 6/6 ale dirty3 tylko 4/4.
4. A==A' porownuje znormalizowane zrzuty jednostek+miast (+effPP), nie digest calego stanu, a max/7 ma dokladnie 10 tur (margines zero); surowe pliki A/A' (r4) nie zostaly zacommitowane, wiec wynik nie jest odtwarzalny z repo (w dane/ tylko .txt z sha).
5. Render: brak pomiaru liczby miast/jednostek W SCENIE 3D (tylko liczniki stanu/siatek wiosek i ulepszen) - kryterium "w scenie = odczyt stanu" niespelnione; verdict stary render-max-4242-t10-B.json = FAIL pozostaje w danych bez oznaczenia jako niewazny w nazwie.
6. Referencje A dla aionly/7/t10 i bunt/7/t10 nie sa ciagle do t16 (wznowione z nakladka 5/5, 4/4) - slabszy dowod niz wymagany ciagly bieg; Operator tego nie ukrywa, ale kryterium binarne nie jest domkniete.
7. Znalezisko kamery (dist 22 -> 316 po wczytaniu) potwierdzone danymi jako kandydat bledu gry, bez ustalonej przyczyny; nie zarzut wobec kandydata, lecz wymaga tematu naprawczego (ZAPIS: wczytanie psuje widok).
