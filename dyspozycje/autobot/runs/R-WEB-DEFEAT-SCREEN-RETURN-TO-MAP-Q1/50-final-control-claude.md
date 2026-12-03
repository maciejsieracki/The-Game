# R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1 — Final Control (Claude, SONNET)

STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-DEFEAT-SCREEN-RETURN-TO-MAP-Q1
GOAL: Ekran porażki ma przycisk „Wróć na mapę” zamykający overlay bez cofania porażki i bez wznawiania tur.
ZMIANY-COMMIT: kandydat c7e2e1701 (baza 108246343613a9e4519b89226d21f4dd3304b286). `git merge-base --is-ancestor` baza->kandydat = OK. Diff: main.ts +3 (callback w pokazEkranPorazki), victoryScreen.ts +16/-? (opcjonalny onReturnToMap, przycisk #vsc-return-map tylko dla porażki), defeat-screen-return-live-test.cjs (nowy), defeat-screen-summary-live-test.cjs (5 linii, spoza allowlisty), 10-operator-claude.md. checkDefeat/checkVictory/gra/data/zapis nietknięte.
TESTY (własne, surowe wyjście, worktree na c7e2e1701, npm ci --ignore-scripts):
- tsc --noEmit: exit 0.
- logic 213/213; tech-tree 20/0; research ALL GREEN; unit-replace 21/21; combat OK; unit-power 6/0 (wszystkie exit 0).
- defeat-screen-return-live-test (3 rozmiary 1280x720/1366x768/1920x1080): pass=28 fail=0, exit 0.
- Ten sam test na źródłach bazy (main.ts + victoryScreen.ts z 108246343): exit 2, R2 FAIL, przyciski ["Wczytaj grę","Rozpocznij od nowa"] — czerwony BEZPOŚREDNIO na bazie (zamyka zarzut 2).
- defeat-screen-summary-live-test: 51 passed, 0 failed. defeat-screen-summary 25/0; victory-screen 11/0; defeat-last-city 14/0.
OCENA ZARZUTÓW:
1. Zmiana poza allowlistą (summary-live „dwa”->„trzy” przyciski): ODDAL (uwaga). Konieczna, nie osłabia testu (sprawdza dokładną kolejność tekstów); orkiestrator akceptuje przy integracji.
2. Czerwony na bazie: ODDAL — zmierzone bezpośrednio, patrz wyżej.
3. Poziom maksymalny (Trudny/x4/rivers=9/civTypes=14): NIE ZMIERZONO. Zmiana to czysty UI overlay (przycisk + callback), nie czyta tych ustawień; uznaję poziom za nieistotny dla tej zmiany. Założenie, nie pomiar.
4. Zakończ turę po cichu zablokowane po porażce: ODDAL — poza zakresem; kandydat na osobny temat UX (komunikat/wyszarzenie).
5. Escape nie otwiera menu: ODDAL — NIE ZMIERZONO, czy to regresja; handler Escape tylko zamyka okna, menu otwiera przycisk HUD; kandydat do pomiaru w osobnym temacie.
6. Brak asercji menu pauzy/Zapisz po powrocie w teście repo: ODDAL jako uwaga. Kandydat c7e2e1701 tego nie zawiera; asercje M1/M2 z obrony (+19 linii) NIE były zacommitowane i nie wchodzą do oceny. Zachowanie potwierdzone jednorazowo przez Evaluatora (Menu -> Zapisz grę otwiera dialog). Zalecenie: dopisać M1/M2 przy integracji lub w osobnym temacie testowym.
BLOKADY: brak twardych.
RUNDY: 2/5 (Operator + Evaluator/Obrona); FC werdykt PASS-WITH-NOTES.
NASTĘPNY KROK: integracja orkiestratora c7e2e1701 -> main (z akceptacją zmiany summary-live-test), deploy na ROBOCZĄ (zmiana gra/src), rejestr, push, sprzątanie.
UWAGI-DLA-ORKIESTRATORA: kandydaci na osobne tematy: (a) komunikat dla gracza przy Zakończ turę po porażce, (b) pomiar Escape/menu bez porażki, (c) asercje M1/M2 menu po powrocie na mapę. Pomiar na poziomie maksymalnym nie wykonany (patrz 3).
DEPLOY/PUSH: NIE WYKONANO
