STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-SAVELOAD-SEED1-WORLD-NONDETERMINISM-DIAG-Q1
GOAL: ustalić źródło rozjazdu świata (miasta AI, jednostki AI) przy ziarnie 1 po założeniu stolicy; naprawa albo poprawiony runner.
ZMIANY/COMMIT: kandydat c0451aa22 (baza dc4149b70). Sprawdzono: git merge-base --is-ancestor dc4149b70 c0451aa22 = TAK (kod wyjścia 0). git diff --stat dc4149b70..c0451aa22 = 2 pliki, 111 wstawień, 0 usunięć: tylko runs/<ID>/10-operator-claude.md i 30-obrona-claude.md. Zero zmian w gra/src, gra/data, gra/tools. Mieści się w allowliście (runs/<ID>/**). Brak w repo diag-runnera gra/tools/saveload-matrix-q2-*.cjs.
TESTY: tsc / logic 213 / tech-tree 20 / research 33 NIE uruchamiano: kandydat nie zmienia żadnego pliku kodu ani danych, więc wynik bramek jest identyczny z bazą i niczego nie weryfikuje. Własnego pomiaru rozjazdu nie powtarzano (brak runnera w repo). Uwzględniono niezależny pomiar Evaluatora (1 rozjazd na 11 przebiegów; md5 A=22bbecf8, B=4ae440f3; 39 miast, 27 jednostek): rozjazd jest realny i powtarzalny, ale jego źródło nie jest ustalone.
OCENA ZARZUTÓW:
1. NAPRAW. Runner diagnostyczny, licznik Math.random, mutacja generateUUID i dane 19 przebiegów nie są w repo (raport sam to przyznaje, obrona PRZYJMUJE). Dispatch żądał commitu pracy; ustaleń nie da się zweryfikować z repo.
2. NAPRAW. Kryterium binarne niespełnione: brak pliku:linii, brak naprawy, brak poprawionego runnera, brak dowodu eliminacji hipotezy czasowej (mutacja C3_CHUNK_TIME_BUDGET_MS niewykonana). Obrona PRZYJMUJE.
3. NAPRAW. Przegląd źródeł niedeterminizmu niepełny: budżet czasowy (scene.ts:1459 = 14 ms) jest trywialny do odczytu, a interleaving yieldów (scene.ts:1361, 2699, 2852, 2998; await buildScene w main.ts:2388) niezbadany. Część o generator.ts:869 (Date.now, gałąź zwarta dla seed=1) obrona wykazała poprawnie: ODDAL w tym punkcie, ale reszta zarzutu stoi.
4. ODDAL (uwaga). Wniosek „skutek dla gracza TAK, ok. 37%” wycofany przez obronę do NIEPOTWIERDZONY; to wystarczy. Otwarte pozostaje, czy to błąd gry czy artefakt headless/swiftshader.
5. ODDAL (uwaga drobna). Kolejność przebiegów d/e/m niewerifikowalna; wniosek o obaleniu hipotezy „tylko pierwszy przebieg” (cold1-3 = A, rozjazd w przebiegach 2-4) opiera się na tabeli spoza repo.
WERDYKT: BLOCK (nie PASS): zarzuty 1-3 niezałatwione, a Operator i obrona są zgodni, że kryterium binarne nie jest spełnione. To nie FAIL jakości, bo zakres był diagnostyczny i uczciwie oznaczono NIE_ZMIERZONO; temat wymaga kolejnej rundy z odtworzonym runnerem.
BLOKADY: (a) źródło rozjazdu nieustalone; (b) narzędzia i dane pomiarowe niezacommitowane; (c) hipoteza budżetu czasowego sceny nieeliminowana; (d) brak potwierdzenia poza headless.
RUNDY: 2/5 użyte (Operator r1, obrona r1); zalecana runda 3 (ten sam ID).
NASTĘPNY KROK: runda 3 Operatora tego samego ID: (1) zacommitować runner gra/tools/saveload-matrix-q2-*.cjs oraz surowe wyniki do runs/<ID>/; (2) mutacja C3_CHUNK_TIME_BUDGET_MS (np. bardzo duży budżet = brak yieldów czasowych) i 4xA/4xB na poziomie maksymalnym; (3) rejestr kolejności budowy (miasta AI, civTypeId) A vs B w jednym procesie, wskazać plik:linię; (4) po ustaleniu źródła poprawka minimalna z testem czerwony->zielony albo poprawa runnera; (5) bramki tsc, logic 213, tech-tree 20, research 33.
UWAGI-DLA-ORKIESTRATORA: wnioski Operatora o SAVEMAT K1 i AISAVEDIV K3 (możliwy ten sam mechanizm, grupować po wariancie A/B) są wiarygodne tylko warunkowo, dopóki pomiar nie wejdzie do repo.
DEPLOY/PUSH: NIE WYKONANO
