STATUS: PASS-WITH-NOTES
DOMAIN: GAME
TEMAT: R-WEB-MAP-WORLD-DETAIL-TIME-AND-COAST-RIVER-TESTS-Q1
GOAL: Zmierzyć czas generowania map i sprawdzić zasady wybrzeża/rzek/ujść dla szerokości pasa „Szczegółowość świata” niska i wysoka względem średniej (i bazy origin/main), przy ustawieniach maksymalnych. Warunek wdrożenia WORLDDETAIL z FC r3.

ZMIANY/COMMIT: Kod gry NIE zmieniony (gra/src bez zmian; naprawa nie była potrzebna, bo żaden invariant nie padł). Nowy test: gra/tools/world-detail-coast-river-test.cjs. Surowe wyniki: dyspozycje/autobot/runs/R-WEB-MAP-WORLD-DETAIL-TIME-AND-COAST-RIVER-TESTS-Q1/{kont,pang,main-kont,main-pang}.jsonl (jedna linia JSON na przypadek). Baza kodu: d2f4df3692a3e11905f6e4586649aca28f311d0c. Baza porównawcza: origin/main cc09f7c58 (kopia gra/ z git archive, poza repo, w /tmp/wf_ecc512b2/main).

USTAWIENIA MAKSYMALNE (ZASADA TESTOWANIA): wszystkie gęstości (zasoby, rzeki, pustynia, las, rzeźba) = 'Dużo'; rozmiar 'Standardowy' (168x120); landFraction 0.30 (domyślne, nie maksimum w kreatorze); typy: kontynenty i pangea. Poziomy szczegółowości: undefined (= baza bez pola), low, medium, high. Maksimum rozmiaru/lądu nie mierzone (poza zakresem dispatchu).

POMIAR CZASU (generujSwiat, CPU = user+system; wall w nawiasie). Obciążenie maszyny loadavg 6–8 na 4 rdzeniach w czasie pomiaru.
- Kontynenty, 6 ziaren (42, 7, 123, 4242, 99, 2026), mediana:
  - baza (undefined): CPU 40,9 s (wall 42,1 s)
  - niska: CPU 38,4 s (wall 40,4 s)
  - średnia: CPU 38,6 s (wall 41,1 s)
  - wysoka: CPU 39,9 s (wall 39,9 s)
- Pangea, 2 ziarna (42, 7), mediana:
  - baza (undefined): CPU 29,6 s (wall 29,3 s)
  - niska: CPU 28,7 s (wall 29,0 s)
  - średnia: CPU 28,2 s (wall 28,1 s)
  - wysoka: CPU 27,8 s (wall 27,5 s)
- Baza origin/main cc09f7c58 (bez pola worldDetail): kontynenty CPU 42,8 s (wall 42,6 s), pangea CPU 29,5 s (wall 28,3 s).
- Werdykt czasu: niska i wysoka NIE wydłużają generowania; wszystkie różnice mieszczą się w szumie (poniżej 15% względem średniej, flaga nie zapalona; niska jest nawet krótsza). Uwaga: pojedyncze przypadki różnią się do ok. ±10% (np. ziarno 7 kont. niska 37,9 s vs średnia 38,9 s; ziarno 42 pangea wysoka 31,6 s vs średnia 30,7 s), więc to szum, nie efekt.

TOŻSAMOŚĆ MAPY ŚREDNIEJ (hash md5 po JSON bez mapGenTimings):
- Kontynenty 6/6 IDENTYCZNE: baza undefined = średnia na wszystkich ziarnach; kandydat undefined = origin/main cc09f7c58 na 6/6 (19a0104c, 8870f5d7, bb185555, 0a7564af, 1decc513, b919d075).
- Pangea 2/2 IDENTYCZNE: kandydat undefined = origin/main (5f2fd9f1, f59684e9).
- Wniosek: średnia szerokość nie zmienia mapy względem bazy.

INVARIANTY (test world-detail-coast-river-test.cjs, 6 ziaren kontynenty + 2 ziarna pangea, każdy poziom; WSZYSTKIE PASS):
- Ląd nie styka się z morzem (landTouchingSea): 0 we wszystkich 32 przypadkach kandydata (low/medium/high/undefined), 0 też w main.
- Zero krawędzi rzeki na czystym morzu (oceanRiver): 0 wszędzie.
- Główne nurty respektują bufor morza (badMain): 0 wszędzie.
- Ujścia main w odstępach (mouth gap, worstGap ≤ maxGap=7 dla 168x120): 0 złych mas wszędzie; worst gap ≤ 7 wszędzie.
- Liczba main-rzek nie zależy od szczegółowości (np. ziarno 42: 4/4/4/4; ziarno 7: 3/3/3/3); szczegółowość nie zmienia układu rzek, tylko pas płytkiej wody.
- Płytka woda: low < medium < high we WSZYSTKICH ziarnach (kont: 42: 8196<9561<10746; 7: 7943<9495<10815; 123: 8568<10042<11343; 4242: 6272<7756<9190; 99: 8376<9853<11231; 2026: 7513<9036<10395; pangea: 42: 319<616<933; 7: 318<626<948).
- Istniejący test world-detail-test.cjs (ziarno 42, maly): PASS 7/7 (mapowanie 1/2/2/3, medium == brak pola, determinizm low/high, low<medium<high kont i pangea, ląd nie styka morza 0/0/0).

ZNANE CZERWONE (NIE_ZMIERZONO w tej rundzie, nie uruchamiałem ponownie): river-sea-buffer-test (6/3), river-mouth-gap-enforce-test, pangea bboxFill, world-density-test — wg dispatchu i raportów wcześniejszych są przedistniejące na bazie; ich skrypty nie przyjmują parametru worldDetail, więc nie są dowodem dla low/high. Ich zakres pokrywa nowy test (oceanRiver, badMain, badGaps) dla poziomu średniego i przypadków low/high.

TESTY (tabela rc/pass/fail dla niska/wysoka vs średnia i baza):
- world-detail-test.cjs: rc=0, 7 PASS / 0 FAIL (ziarno 42, maly).
- world-detail-coast-river-test.cjs, kontynenty: niska 6/6 przypadków 0 naruszeń; średnia 6/6; wysoka 6/6; baza 6/6. Naruszeń 0.
- world-detail-coast-river-test.cjs, pangea: niska 2/2; średnia 2/2; wysoka 2/2; baza 2/2. Naruszeń 0.
- Nowe czerwone względem bazy: brak.

BLOKADY: brak. Nie integrowano, nie deployowano, nie pushowano na main.

RUNDY: 1/5

NASTĘPNY KROK: Orkiestrator decyduje o FC/integracji WORLDDETAIL; warunek z FC r3 (pomiar czasu i testy wybrzeża/rzek dla 1 i 3 pasa) jest spełniony w zakresie tej rundy. Rekomendacja: dopuścić do Final Control z notatką o ograniczeniach poniżej.

RYZYKA / OGRANICZENIA:
1. Próba obejmuje 6 ziaren kontynentów i 2 ziarna pangea (dispatch: ≥6 i ≥2). Nie testowano innych rozmiarów map (poza 'Standardowy') ani landFraction innego niż 0,30.
2. Pomiar CPU przy loadavg 6–8 na 4 rdzeniach: czasy są wiarygodne jako CPU, nie jako wall (wall ~ CPU, bo harness działa sekwencyjnie).
3. Harness generuje z domyślnym trybem rzek 'main+medium' (log riverGenPhase); tryb 'all' nie był mierzony.
4. Poziom maksymalny: zastosowano wszystkie gęstości 'Dużo'. Poziom maksymalny landFraction/rozmiaru w kreatorze nie był mierzony (poza zakresem).
5. Istniejące czerwone testy rzek/ujść nie zostały ponownie uruchomione w tej rundzie (NIE_ZMIERZONO na wersji z worldDetail); ich wynik na bazie wg wcześniejszych raportów.
6. Wysoka szerokość zwiększa płytką wodę o ok. +12–20% (np. 9561→10746 ziarno 42 kont.); to zamierzony skutek, nie regresja.

UWAGI-DLA-ORKIESTRATORA: brak poza zakresem. Testy zapisują surowe wyniki w katalogu runu (pliki jsonl). Dodatkowe spawn/task nie były tworzone.

DEPLOY/PUSH: NIE WYKONANO
