STATUS: DECISION_REQUIRED (werdykt FC: PASS-WITH-NOTES — kod i test jezior zaakceptowane; integracja czeka na decyzje właściciela)
DOMAIN: GAME
TEMAT: R-WEB-MAP-INLAND-LAKES-ADD-AT-END-PRODUCTION-Q1
GOAL: jeziora śródlądowe na końcu generowania mapy, kod produkcyjny, bez regresji.
ZMIANY/COMMIT: kandydat 2191b65e616b9061bd9d7eb13631135fb89398bf; baza 1a571aee1 jest jego przodkiem (merge-base --is-ancestor OK). Diff vs baza: gra/src/map/lakes-end.ts (nowy, 178), gra/src/map/generator.ts (+13/-1, tylko hook + import hexKey), gra/tools/map-lakes-end-test.cjs (nowy), runs/<ID>/** — wszystko w allowliście; brak innych plików gra/.

TESTY (własne uruchomienie FC, surowe wyniki):
- tsc --noEmit: rc 0, 0 błędów.
- map-lakes-end-test: 25 PASS / 0 FAIL.
- Mutacje na kopii (przywrócone, git status czysty): M1 (LAKES_END_MIN_SEA_DIST 2→1) 23/2 FAIL; M2 (usunięty nearRiver) 22/3 FAIL; M3 (usunięty warunek nakladka) 23/2 FAIL. Wszystkie wykryte (zarzuty 1–3 naprawione).
- logic 213/213; tech-tree 20/0; research 33/0; unit-replace OK; combat 6/6; freshwater-access 37/0; river-sea-buffer 9/0; river-mouth-gap-enforce 4/0.
- map-gen-regression: rc 0, 0 twardych naruszeń, 2 ostrzeżenia wydajności (przebieg ~40 min).
- map-gen-dry-patch-perf: WYNIK OK (CPU 1,05 <= 1,6; determinizm 3 przebiegi).
- vite build --outDir poza repo: rc 0 (katalog usunięty).
- map-gen-hash-identity: FAIL (17) — 3 OK (m.in. kontynenty-Maly s42, ziemia-Maly), 17 FAIL: wzorce map nie pasują, bo jeziora zmieniają mapę. Oczekiwane, test nie osłabiony; wymaga decyzji o odświeżeniu wzorców.
- world-density-test: 30 pass / 1 fail (rzeki sum low=1492 med=1740 high=1757) — identyczne wartości jak na bazie wg obrony (przedistniejące); FC nie powtarzał na bazie (NIE ZMIERZONO osobno).

OCENA ZARZUTÓW EVALUATORA (bez etykiet ról):
1 (bufor rzek), 2 (bufor morza), 3 (las/złoża), 4 (rzeki bez zmian): NAPRAWIONE — mutacje M2/M1/M3 teraz padają; test porównuje stałe rzek z bazy (BASE_RIVER) i sweep po ziarnach.
5 (dostęp do wody w grze): ODDANE — niewykonane pomiary w grze (statki, łodzie, AI, widoczność) = NIE ZMIERZONO; konsekwencje opisane w obronie, rozstrzyga właściciel (wariant A jezioro=Morze: statki wpływają, jezioro uruchamia reguły nadmorskie/rajdy/port; wariant B PlytkieMorze: łodzie rybackie działają, wymaga przeglądu reguł płytkiej wody).
6 (niewykonane bramki): NAPRAWIONE — wykonane w tej rundzie FC (patrz wyżej); world-density czerwony przedistniejący.
7 (czas / tożsamość rzek): CZĘŚCIOWO — tożsamość rzek (hash pozycji + liczby) wymuszona testem i 12/12 pomiarem obrony; czas: dry-patch-perf OK (1,05x), czysty pomiar czasu na maszynie bez obciążenia NIE ZMIERZONO.
8 (hash-identity): ODDANE do właściciela (odświeżenie wzorców).

BLOKADY (decyzje właściciela, nie techniczne):
(1) jezioro dla statków i portów: wariant A (Morze, stan obecny) vs B (PlytkieMorze);
(2) odświeżyć wzorce map-gen-hash-identity (17 FAIL) czy nie — bez tego bramka referencyjna jest czerwona po integracji.
Do ustalenia przez orkiestratora w pytaniu ABC (język gry, turniej C-018).

RUNDY: FC po rundzie 1/5 (Operator + obrona); kod nie wymaga dalszej rundy Operatora poza wykonaniem wybranego wariantu.
NASTĘPNY KROK: pytanie ABC (statki/porty na jeziorze; wzorce hash) -> po odpowiedzi ewentualny wariant B + odświeżenie wzorców -> integracja orkiestratora.
DEPLOY/PUSH: NIE WYKONANO
