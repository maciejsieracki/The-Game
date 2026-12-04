# Final Control r3 — R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1

STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian w gra/src i gra/data)
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1
GOAL: matryca T40 (>=4 komórki x 2 kontrole + zapis), werdykt resetNeighborTenureSession, patch diagnostyczny, dowody, zero zmian w kodzie gry.

ZMIANY/COMMIT: kandydat 1f0a66886; `git merge-base --is-ancestor 24f7be8da 1f0a66886` = TAK. `git diff --stat 24f7be8da..1f0a66886` = 13 plików: wyłącznie runs/<ID>/ (raporty, patch, evidence, cmp-tenure.cjs) + gra/tools/saveload-matrix-q2-runner.cjs (+17/-5). gra/src i gra/data: 0 zmian. Allowlista zachowana. Raport FC: ten plik (report_sha w odpowiedzi).

TESTY (własne, na 1f0a66886, gra/ po npm ci):
- npx tsc --noEmit: 0 błędów (brak wyjścia).
- logic-test 213/213; tech-tree-test 20/0; research-test 33/33; unit-replace-test 21/21; combat-test 6/6.
- Testy tematu: powtórzyłem cmp-tenure.cjs na surowych evidence r3 (egipt s4242, T25-T31): control vs control2 = ROWNE 7/7; control vs save = różnica WYŁĄCZNIE licznik-sasiedztwa 7/7; control vs save-mutTenure = ROWNE 7/7. Zgodne z raportem obrony (pozostałe pola: miasta, civTypeId, jednostki, skarb, żywność, relacje, traktaty, trasy, meta par RÓWNE).
- Poziom ustawień: przebiegi domyślne runnera (TOPUP=300), flaga twardej dyplomacji ON; nie weryfikowałem niezależnie, że to poziom maksymalny.

OCENA ZARZUTÓW (bez etykiet ról):
1. T40 NIE ZMIERZONO — NAPRAW. Dodatek jawnie nakazywał przebieg w tle (nohup + odpytywanie logu w osobnych Bash <=590 s); pojedynczy przebieg T40 (~650 s) mieści się tak w całości. Obrona nazywa to sprzecznością z zakazem run_in_background, ale zakaz dotyczy parametru narzędzia, a nie `nohup ... &` w powłoce wymaganego dodatkiem. Kryterium binarne (tabela T40 >=4 komórki) niespełnione. Ponieważ ta sama niejednoznaczność wystąpi u kolejnego Operatora, orkiestrator musi ją rozstrzygnąć jawnie (patrz NASTĘPNY KROK).
2. Wojny/traktaty/trasy — ODDAL częściowo: hak i werdykty per pole (relacje, traktaty, trasy, meta par) RÓWNE 7/7 odtworzone; kolejka budowy cudów/budynków AI: brak haka -> NAPRAW albo jawny NIE ZMIERZONO z powodem po próbie.
3. Jedna komórka x 2 kontrole — NAPRAW: wymagane >=4 komórki; z r1 pozostaje 5 komórek T25 RÓWNE dla pól miasta/jednostki/skarb/żywność, ale nie dla pól dodanych w r3.
4. Zrzut licznika w kontroli — ODDAL (naprawione; w evidence pole tenure obecne).
5. Werdykt resetNeighborTenureSession — ODDAL w nowym sformułowaniu: ROZJAZD licznika POTWIERDZONY pomiarem (zapis -> 0), wpływ na zmierzone pola w T25-T31 NIE WYKAZANO, przyczyna NIEUSTALONA, wpływ T40+ NIE ZMIERZONO. Uczciwe, ale niedomknięte (karaBazowa nie zrzucana, horyzont 6 tur).
6. civTypeId w komparatorze — ODDAL (naprawione, sprawdzone w kodzie).
7. Runner — ODDAL częściowo (partial co turę + SIGTERM bez checkpointu błędu); sprawdzone w diffie.

WERDYKT: FAIL. Praca jest rzetelna i zmierzona uczciwie, ale kryterium binarne (tabela T40 z >=4 komórek, 2 kontrole + zapis) nie jest spełnione, a przyczyna jest wykonawcza (przebieg ~10,8 min w tle), nie merytoryczna. Jako zamknięcie tematu nie nadaje się do integracji; narzędzia (runner, komparator, patch, evidence) są poprawne i można je zachować.

BLOKADY: T40; kolejka budowy AI; komórki s1337/rzymianie/grecy dla pól r3; przyczyna braku wpływu licznika (karaBazowa).
RUNDY: 3/5 zużyte w tym ID (r4 możliwa; po FAIL wraca do Operatora).
NASTĘPNY KROK: orkiestrator dopisuje w dodatku r4 jednoznaczną zgodę: przebiegi T40 przez `nohup bash -c '...' > log 2>&1 &` z odpytywaniem logu w osobnych Bash <=590 s (to nie jest run_in_background narzędzia); najpierw 1 komórka T40 (2 kontrole + zapis), commit po każdej; opcjonalnie zrzut karaBazowa i hak kolejki budowy. Alternatywa: ECHO właściciela o zamknięciu z NIE ZMIERZONO T40 (decyzja zakresu, nie moja).
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA: stan licznika sąsiedztwa AI nie jest zapisywany w SaveGame (zeruje się przy wczytaniu); naprawa (zapis w meta) to zmiana gry i wymaga decyzji wg ZASAD ABC, jeśli T40 pokaże skutek.
