STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-SAVE-LOAD-MATRIX-Q1 (runda 4/5, Operator SONNET po 2 nieudanych rundach HAIKU i FC FAIL r3)
GOAL: Reszta macierzy zapis/wczytanie PO poprawce na MAKSIMUM (rivals 9, civTypes 14, barbarzyńcy Trudny, Wysoki x4, kultura trudny, dyplomacja trudna), A==A' >=10 tur x2, klik UI >=6 tur + dirty3, render po wczytaniu.
ZMIANY/COMMIT: baza origin/main 1dbd21efc (is-ancestor: TAK), gra/src BEZ ZMIAN, gra/data bez zmian. Zmienione: gra/tools/save-load-continuity-live.cjs (opcja --resume 1: wznawialny bieg A z dowodem zgodności nakładki; --shot-a/--render porównanie sceny A vs B; --probe-camera), gra/tools/save-load-continuity-ui-live.cjs (effPP/normPP jak w runnerze, --reseed, --checkpoint, --vw/--vh, rngAfterLoad), nowe gra/tools/save-load-continuity-aa-compare.cjs; dokument dyspozycje/analizy/ZAPIS-WCZYTANIE-MACIERZ-2026-11-27.md (nowa sekcja 00 = stan wiążący, reszta = archiwum); dane dyspozycje/autobot/runs/R-WEB-SAVE-LOAD-MATRIX-Q1/dane/r4-* (JSON, .txt, PNG). SHA commita: w polu sha wyniku.
TESTY (liczby z surowego wyjścia):
- Macierz PO poprawce (rivals=9, B==A, 6 tur po wczytaniu z pauzy): aionly/4242/t10 6/6; aionly/7/t10 6/6; bunt/4242/t3 6/6; bunt/4242/t10 6/6; bunt/7/t3 6/6; bunt/7/t10 6/6; max/4242/t10 6/6 (z renderem). Razem z wcześniejszymi (max 4242/7 t3/t10, aionly t3, bunt/7/t7 106/106) komplet 12/12 komórek {max,bunt,aionly}x{4242,7}x{t3,t10}; 0 błędów strony w biegach r4; zero B!=A.
- A==A' (dwa niezależne ciągłe biegi, zapis t3): max/4242 12/12 tur bajt w bajt, max/7 10/10 tur bajt w bajt (sha256 per tura w dane/r4-AA-*.txt).
- Klik UI: max/4242/t3 (1 tura brudna) 6/6 po kliku, 0 błędów strony; dirty=3: 4/4; max/7/t3 czysty klik tylko 3/3 (limit 590 s przy obciążonej maszynie; wczytanie z odbudową mapy 140–170 s) + 3 tury po wczytaniu migawki z checkpointu = 3+3, NIE 6 z rzędu po jednym kliku.
- dirty3: hipoteza artefaktu Math.random ODRZUCONA dowodem: po wczytaniu strumień RNG inny niż przy zapisie (126830996 vs 1505914484), a 4/4 tur B==A bez ponownego zasiewu; przyczyną dawnego FAIL były zegary absorpcji (FALA 937).
- Render max/4242/t10: liczniki stan=siatki (miasta 142/142, jednostki 194/194, wioski 81/81, ulepszenia 59/59), hexCount 20160, 0 błędów strony/konsoli. ZNALEZISKO: po wczytaniu kamera dist 22 -> 316 (cameraTarget), mapa na zrzucie maleńka w czarnej pustce (A: duży widok); trójkąty A 1 324 934 vs B 372 246; ta sama zmiana po kliku UI.
- Bramki (gra/src bez zmian, node_modules po npm ci --ignore-scripts): tsc --noEmit 0 błędów; logic 213/213; ai-test 297 passed 0 failed; early-grace-15 33 passed 0 failed.
BLOKADY / NIE ZMIERZONO (jawnie):
- Klik UI na seed 7: brak 6 tur z rzędu po jednym kliku (3/3 czysty klik + 3 z checkpointu); dirty=3 tylko 4 tury po kliku.
- Liczba obiektów miast/jednostek W SCENIE 3D: brak haka; zmierzono tylko liczniki siatek wiosek/obozów/ulepszeń, triangle/calls renderera i zrzut.
- Przyczyna zmiany kamery po wczytaniu NIE ustalona (brak focusAt w loadGameFromSlot/restoreGameFromSave; nie sprawdzono ścieżki z menu głównego ani GPU, tylko SwiftShader).
- Referencje A dla aionly/7/t10 i bunt/7/t10 są ciągłe do t15/t14 + wznowione z dowodem zgodności nakładki (5/5, 4/4), nie ciągłe do t16.
- A==A' porównuje znormalizowane zrzuty jednostek+miast, nie hash całego stanu gry.
RUNDY: 4/5
NASTĘPNY KROK: Evaluator/Final Control; decyzja orkiestratora: temat zamknąć z PASS-WITH-NOTES albo zlecić osobny temat naprawczy kamery po wczytaniu (patrz UWAGI).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
1. KANDYDAT BŁĘDU GRY (wygląd): po wczytaniu z menu pauzy (hak i klik) kamera mapy jest bardzo oddalona (dist 316 zamiast 22), widok nie jest centrowany na mieście gracza. Dowody: dane/r4-B-cam-probe.json, r4-cam-przed-wczytaniem.png / r4-cam-po-wczytaniu.png, r4-render-*. Proponowany temat naprawczy R-WEB-LOAD-CAMERA (priorytet 1 wg zasady 10: błąd gry): sprawdzić, kto zmienia dist po loadGameFromSlot (rebuild=false), i dodać focusCameraOnOwnerCapital/przywrócenie widoku z zapisu; wymaga zmiany gra/src (FALA) — poza allowlistą tej rundy. Weryfikacja na GPU poza zakresem (headless SwiftShader).
2. Wydajność maszyny: biegi UI z odbudową mapy (140–170 s) + wczytanie nie mieszczą się w 590 s przy 4 równoległych tematach; pełne 6 tur z rzędu po kliku dla seed 7 wymaga cichej maszyny albo większego limitu.
3. Poprawka FALI 937 potwierdzona na wszystkich zmierzonych komórkach; znane z audytu (SAVEAUDIT) niezapisywane mapy AI są osobnym tematem (SAVESTATEFIX, FALA 938).
