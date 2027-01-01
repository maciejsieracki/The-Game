STATUS: DECISION_REQUIRED
DOMAIN: GAME
TEMAT: R-CLAUDE-R3D-D2-TEST-NOWA-GRA-PAMIEC-20261231 (D2-90, runda 1/10)
GOAL: Plik src-tauri/frontend-v2/src/main.newgame-error.test.mjs przechodzi w całości przy domyślnym limicie sterty, bez zmiany zakresu sprawdzeń.

ZMIANY/COMMIT: brak zmian kodu. Dodane tylko dokumenty w dyspozycje/autobot/runs/R-CLAUDE-R3D-D2-TEST-NOWA-GRA-PAMIEC-20261231/: pomiar.md, 10-operator-r1.md. SHA: patrz commit na gałęzi claude-wip/d2-test-pamiec. Worktree tematu nie zostało usunięte. Lokalny symlink node_modules (ignorowany przez .gitignore) wskazuje na /tmp/claude-0/s/463370339795/scratchpad/fe/node_modules.

TESTY (PRZED, bez zmian w kodzie):
- Domyślny limit sterty tego kontenera (8240 MB): 21/21 ok, 14,6 s.
- --max-old-space-size=2048: 21/21 ok (kryterium 1 spełnione w tym kontenerze już przed zmianą).
- 1024, 512, 384 MB: 21/21 ok.
- 256 MB: FATAL heap OOM po 13 testach. 160 MB: FATAL po 7 testach.
- Szczyt heapUsed (próbkowanie 50 ms, domyślny limit): 587 MB; RSS 709 MB.
- Żywy stos po GC rośnie ok. 14 MB na test: 77 MB po teście 1, 256 MB po teście 13, 352 MB po teście 21.
- Nie odtworzono przerwania przy 2 GB z dispatchu (18 z 21).
- Bramki (tsc, npm run check, harnessy i18n, bramki-przed-push, cargo): NIE uruchamiano, bo diff zawiera wyłącznie dokumenty. Bramki kodu nie mają czego sprawdzać.

PRZYCZYNA (zmierzona):
1. bootMain (src/viewRefresh.fixture.mjs:28) przy każdym wywołaniu buduje świeży bundle (main.js + 8 chunków, ok. 2,5 MB źródła) i importuje go przez nowy URL. Moduły ESM zostają w mapie modułów do końca procesu. W pliku jest ok. 22 rozruchy, a każdy trzyma ok. 13 MB.
2. Okna jsdom nie są zwalniane przez close(): 20 zamkniętych okien dało ok. +22 MB. Fixture nie zamyka okna.
3. Hooki test.after wywołane w ciele testu działają per test, więc nie są przyczyną.
4. Eksperyment z W.close() w sprzątaniu testu nie zmienił wyniku przy 256 MB. Cofnięto, drzewo czyste.

DLACZEGO NIE NAPRAWIONO W ZAKRESIE:
- Podniesienie limitu sterty: zakazane przez dispatch.
- Zmiana fixture (zamykanie okien, ponowne użycie bundle): src/viewRefresh.fixture.mjs jest poza allowlistą (allowlista: src/**/*.test.mjs i tools/test-*). Ponowne użycie bundle nie jest możliwe bez utraty świeżego stanu modułów.
- Podział pliku na 2-3 pliki *.test.mjs: dispatch dopuszcza to jako jedyną drogę, ale wymaga zduplikowania ok. 100 linii pomocników. Każda linia nowego pliku to nowy kod, więc reguła kod-EN wymaga i18n-allow przy każdym polskim literale. To duża zmiana.

DECYZJA WŁAŚCICIELA (wymagana):
(a) Zgoda na podział pliku main.newgame-error.test.mjs na 2-3 pliki w src/ (pomocniki w osobnym pliku pomocniczym albo zduplikowane), z pomiarem każdego pliku przy limicie 256 MB i liczbą testów/asercji 21/54 przed i po. Wymaga też wpisów i18n-allow lub kod-en-dopuszczenia.tsv.
(b) Zgoda na zmianę src/viewRefresh.fixture.mjs poza allowlistą (zamykanie okna jsdom i zwalnianie rozruchu). Sama zmiana okna nie wystarcza (punkt 4 przyczyny), więc (b) bez (a) może nie rozwiązać problemu.
(c) Zamknięcie tematu jako niewykonalny w obecnym zakresie, z dopiskiem o pomiarze.

NASTĘPNY KROK: decyzja właściciela (a/b/c). Do czasu decyzji nie ma poprawki kodu do Evaluatora.

RUNDY: 1/10. Limit 10 nie został osiągnięty. Pytanie wymaga decyzji, więc runda nie jest zużyta na naprawę.

DEPLOY/PUSH: NIE WYKONANO
