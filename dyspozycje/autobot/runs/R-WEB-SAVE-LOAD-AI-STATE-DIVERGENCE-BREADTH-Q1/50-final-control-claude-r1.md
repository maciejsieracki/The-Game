# R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1 — Final Control (runda 3/5)

STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-SAVE-LOAD-AI-STATE-DIVERGENCE-BREADTH-Q1
GOAL: sprawdzić rozjazd zapis/wczytanie AI na innych ziarnach/cywilizacjach i wskazać niezapisywane stany AI (resetNeighborTenureSession).
ZMIANY/COMMIT: kandydat 24f7be8daa77a0b5ee4ba0b9acc207acb2446235; baza 91be0e0ea jest przodkiem (merge-base --is-ancestor: OK); diff = 4 pliki, wszystkie w runs/<ID>/ (10-operator, 30-obrona, evidence/cmp.cjs, evidence/matrix-t25-raw.tar.gz); `git diff --stat 91be0e0ea 24f7be8da -- gra` = pusty. Allowlista OK.
TESTY (własne): rozpakowano archiwum evidence (16 pozycji) i uruchomiono evidence/cmp.cjs: 5 komórek (egipt s4242/s1337/s777, rzymianie s4242, grecy s4242), wszystkie: kontrola1=kontrola2, kontrola1=zapis, civTypeId równe, post-zapis=kontrola T25, saved=true, błędy 0. Potwierdzono grepem: __aiDivSettings/__aiStateDiagTest występują tylko w gra/tools/saveload-matrix-q2-runner.cjs (brak definicji w gra/src); resetNeighborTenureSession wywoływane w main.ts:2862 i :10618. tsc i bramki referencyjne nie uruchamiane: zero zmian kodu (diff gra/ pusty), więc nie wnoszą dowodu o kandydacie.

OCENA ZARZUTÓW (bez etykiet ról):
1. T40 niezmierzone: zasadny; obrona przyjęła, nie naprawiła. Kryterium dispatchu wymaga T25 i T40; limit 590 s dało się obejść (checkpoint/podział przebiegu, osobne wywołania). NAPRAW.
2. resetNeighborTenureSession bez werdyktu i mutacji: zasadny; to jawny element GOAL i kryterium binarnego. Okno T25..T31 go nie rozstrzyga. NAPRAW.
3. Szerokość i civTypeId: civTypeId domknięty (zweryfikowane przeze mnie); 5 komórek spełnia minimum >=4 dla T25. ODDAL (uwaga).
4. Pola AI nie porównywane: zasadny co do zawężenia werdyktu; obrona poprawnie zawęziła. Razem z 5 uniemożliwia odpowiedź na GOAL (stan AI). NAPRAW (łącznie z 2).
5. Brak hooków diagnostycznych i patcha w runs: zasadny, potwierdzone; dispatch dopuszczał patch w runs. NAPRAW.
6. Evidence: naprawione (czyste 16 pozycji, cmp.cjs bez zaszytej ścieżki). Zamknięty.

WERDYKT: FAIL. Wynik pozytywny (T25: 5 komórek RÓWNE w miastach/jednostkach/skarbie/żywności/civTypeId) jest wiarygodny i odtworzony, ale kryterium binarne niespełnione: brak T40, brak werdyktu resetNeighborTenureSession, brak mutacji, brak badania pól stanu AI. Obrona sama zakończyła BLOCK.
BLOKADY: T40; mutacja resetNeighborTenureSession (patch diagnostyczny w runs z hookami); pola stanu AI; (informacyjnie) buildingCostPace/wzrostLudnosciPace jako maksimum UI niepotwierdzone.
RUNDY: 3/5 (r1 Evaluator FAIL, r2 obrona BLOCK, r3 FC FAIL).
NASTĘPNY KROK (to samo ID, runda 4): patch .patch w runs z hookami dla kopii; checkpoint sejwu w T32 i T40 w >=4 komórkach z dwiema kontrolami (osobne wywołania <=590 s); mutacja resetNeighborTenureSession (zapis/odtworzenie licznika w kopii); dump pól AI (dyplomacja/wojny/handel/religia/badania/liczniki) kontrola vs zapis.
UWAGI-DLA-ORKIESTRATORA: runner ma martwe flagi MATRIX_AIDIAG/SETTINGS/TRACE/ZERO/MUTATE_*; pytań do właściciela brak.
DEPLOY/PUSH: NIE WYKONANO
