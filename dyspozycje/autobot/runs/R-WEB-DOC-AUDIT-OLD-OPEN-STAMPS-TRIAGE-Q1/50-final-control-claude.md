STATUS: FAIL
DOMAIN: INFORMATIONAL
TEMAT: R-WEB-DOC-AUDIT-OLD-OPEN-STAMPS-TRIAGE-Q1
GOAL: triaz starych pozycji STATUS: OTWARTE (sierpien-wrzesien 2026) z werdyktem Z/G/P/O/N i dowodem; werdykt Final Control dla kandydata 4cb64cd08.
ZMIANY/COMMIT: kandydat 4cb64cd08 (baza 7b6d0abd0 jest przodkiem: potwierdzone). git diff --stat 7b6d0abd0..4cb64cd08: 4 pliki, +147 (PYTANIA-OTWARTE.md +5; runs/<ID>/10-operator-claude.md, 30-obrona-claude.md, TRIAGE.md). gra/ bez zmian. Allowlista zachowana (runs/<ID>/** + jeden dopisek na koncu PYTANIA-OTWARTE.md).

OCENA ZARZUTOW (bez etykiet rol)
1-4 (G -> Z): odparte slusznie w TRIAGE.md rew. 2: cztery pozycje sa Z z dowodami; 0caaec93f jest przodkiem 7b6d0abd0 (zmierzone), gra/src/render/scene.ts:2215 wola disposeMergedDecor dla styledOverlays (zmierzone).
   ALE: dopisek w dyspozycje/PYTANIA-OTWARTE.md (koniec pliku, sekcja TRIAZ 2026-12-09) w kandydacie NADAL wymienia te cztery pozycje jako "Kandydaci bledow gry (G)". Zarzut 4 wprost mowil, ze lista G i dopisek sa uniewaznione; obrona zostawila dopisek bez zmian ("orkiestrator koryguje"), choc dopisek miesci sie w allowliscie. Skutek: dokument w repo sprzeczny z TRIAGE.md i prowadzacy do 4 zbednych tematow R-WEB-*. NAPRAW (FAIL).
5 (SHA 6453fccb5): odparte. git cat-file: 6453fccb5 nie istnieje, 6fccb5688 = commit. TRIAGE.md poprawiony.
6 (pokrycie): czesciowo. Wszystkie 7 wskazanych pozycji jest teraz w TRIAGE.md (grep: 1-2 trafienia kazda; 60 wierszy tabeli). Ale grep kontroli par. 0c na kandydacie = 74 naglowki, a TRIAGE.md sam przyznaje (Uwagi), ze nie sprawdzono wszystkich pojedynczo. Dispatch wymagal KAZDEJ pozycji z sierpnia-wrzesnia. Pozycje niesprawdzone nie sa wymienione z numerem linii, wiec nie wiadomo, ktorych brakuje. NAPRAW: albo domknac pokrycie, albo dopisac w TRIAGE.md jawna liste niesprawdzonych linii PYTANIA-OTWARTE.md (nr linii + ID) ze statusem N.
7 (nie zgaduj z nazwy): odparte czesciowo i uczciwie (P-KONIEC-TURY, P-BITWA-PODSUMOWANIE -> N). Czesc Z opiera sie na samym commicie o pasujacej nazwie, bez testu; TRIAGE.md deklaruje NIE_ZMIERZONO w przegladarce. Uwaga, nie powod do FAIL.
8 (87/73/74): odparte. Na kandydacie grep daje 74 (zmierzone); 87 z dispatchu niewyjasnione, odnotowane jawnie.

TESTY: gra/ bez zmian wzgledem bazy, wiec bramki (tsc, 5 referencyjnych, testy tematu) NIE URUCHOMIONE: brak gra/node_modules w worktree, temat dokumentacyjny. NIE_ZMIERZONO. Zmierzone: merge-base --is-ancestor (OK), diff --stat, grep OTWARTE = 74, git cat-file dla SHA, grep disposeMergedDecor, wiersze tabeli = 60, wiersze G w TRIAGE.md = 0.
BLOKADY: brak techniczny. Powody FAIL: (a) sprzeczny dopisek w PYTANIA-OTWARTE.md (lista G = 4 zamkniete pozycje); (b) pokrycie 74 naglowkow niedomkniete i niewykazane z numerami linii.
RUNDY: 2/5 zuzytych (operator r1, obrona r1); FC werdykt FAIL; nastepna runda wraca do Operatora z tym samym ID.
NASTEPNY KROK (Operator, ten sam ID, bez zmian gra/): 1) poprawic dopisek TRIAZ w PYTANIA-OTWARTE.md: usunac liste G, wpisac "brak kandydatow G po rew. 2; cztery dawne G = Z", zachowac liste P; 2) dopisac w TRIAGE.md sekcje "Niesprawdzone naglowki" (nr linii + ID z grep par. 0c bez wiersza w tabeli) albo domknac je werdyktami; 3) opcjonalnie wyjasnic 87 vs 74. Potem Evaluator i Final Control.
UWAGI-DLA-ORKIESTRATORA: nie zakladac tematow R-WEB-* z 4 dawnych kandydatow G (sa Z); stemple nakladac dopiero po poprawce dopisku. Pytania P z TRIAGE.md (CUDA, AI-PANSTWA-REKRUTACJA, WYRAB-PRZY-RZECE, KAMIEN-PALEOLIT, PARYTET x2, SUROWCE-12, PLATFORMA-DESKTOP) pozostaja wazne.
DEPLOY/PUSH: NIE WYKONANO
