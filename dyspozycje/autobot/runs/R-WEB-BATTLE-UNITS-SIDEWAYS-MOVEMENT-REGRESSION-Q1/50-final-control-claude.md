# R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1 — Final Control (runda 3/5)

STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-UNITS-SIDEWAYS-MOVEMENT-REGRESSION-Q1
GOAL: niezależny werdykt dla kandydata 5c3b68bde (baza 9664cb17f) po pomiarze i obronie.
WERDYKT FC: PASS-WITH-NOTES dla pracy pomiarowej; temat jako całość czeka na decyzję właściciela A/B/C (brak zmiany kodu gry).

## Weryfikacja
- merge-base --is-ancestor 9664cb17f 5c3b68bde: TAK.
- diff --stat: 6 plików: 2 raporty (10-, 30-) + gra/tools/battle-sideways-{agg,bis-summary,entry,probe}. gra/src i gra/data BEZ zmian.
- tsc --noEmit (gra, na 5c3b68bde, node_modules z sąsiedniego worktree): rc=0.
- logic/tech-tree/research/unit-replace/combat/unit-power: NIE URUCHOMIONO ponownie; kod gry identyczny z bazą (Evaluator potwierdził zielone: 213/213, 20/0, 33/0, 21/21, 6/6, 6/0). ai-test, vite build, battle-*: NIE URUCHOMIONO (zero zmian gra/src).
- Testu kodu brak (brak zmiany kodu gry).

## Ocena zarzutów (ODDAL = uwaga, nie naprawa)
1. Ziarna/powtórzenia: rozszerzone do 3x3x3; odchyłka od litery dispatchu (>=5 powtórzeń, są identyczne) uzasadniona. ODDAL.
2. Etykieta „pierwszy zły commit” wycofana; commity pośrednie NIE ZMIERZONO. ODDAL.
3. Ruch czysto boczny nie spada; opis skorygowany („cofnij i wróć”). ODDAL.
4. Hastati zasięg 2 = ranged; wniosek o piechocie wycofany; piechota melee w ataku NIE ZMIERZONO. ODDAL.
5. Bramki: tsc potwierdzony zielony przeze mnie; reszta jak wyżej. ODDAL.
6. Tryb ręczny: 2 przebiegi; scenariusz z rozkazem w kontakcie NIE ZMIERZONO. ODDAL.
Żaden zarzut nie wymaga NAPRAW (brak kodu do poprawy).

Zasada maksymalnego poziomu testów: brak suwaków/trudności w pomiarze; NIE ZWERYFIKOWANO osobno.

## BLOKADY
Decyzja właściciela A/B/C (zachowanie po ciosie): A stoi i walczy dalej; B idzie dalej tylko gdy trafiony wróg padł/załamał się; C bez zmian (zasada z 2026-11-15). Bez rekomendacji FC.

## RUNDY
3/5. NASTĘPNY KROK: pytanie ABC przez orkiestratora; po odpowiedzi runda 4 z poprawką i testem na prawdziwej scenie.
DEPLOY/PUSH: NIE WYKONANO
