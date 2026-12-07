# FAKTY 3 — R-WEB-QUESTIONS-FAKTY-COMPILE-QUEUE-Q1 · 80% lądu: czas generowania mapy

**Status gotowości: GOTOWE DO TURNIEJU**

## Co się dzieje dziś
- Ustawienie 80% lądu dało w pomiarze 77,06% lądu.
- Czas generowania tej mapy: ok. 11 minut bez przeglądarki (ok. 645 s) i ok. 36 minut w przeglądarce (raport audytu; zgłoszenie podawało ponad 900 s). Rzędy wielkości są zgodne, dokładne liczby różnią się między źródłami.
- Liczba przebiegów, na których oparto te czasy: NIE USTALONO (raporty nie potwierdzają, czy był jeden czy więcej).

## Czego NIE zmierzono
- Czas dla innych rozmiarów mapy i innych ziaren: NIE ZMIERZONO.
- Czas startu gry z tym ustawieniem na zwykłym komputerze gracza: NIE ZMIERZONO.
- Wpływ na rozgrywkę po wygenerowaniu mapy: NIE ZMIERZONO.

## Warianty (skutek dla gracza)
- A. Zostaje obecne działanie: mapa z 80% lądu, a start w przeglądarce może trwać ok. 36 minut. Skutek: mapa zgodna z opisem, ale bardzo długi start.
- B. Ustawienie obniża docelowy udział lądu, żeby start był krótszy. Skutek: mapa ma mniej lądu, niż opisano, a start jest krótszy.
- C. Generator zostaje jak jest, ale zostaje przyspieszony bez zmiany mapy (osobny temat techniczny). Skutek: ta sama mapa dla tego samego ziarna i krótszy start; o ile krótszy: NIE ZMIERZONO.

## Co obejmuje decyzja
Jak długi start gracz akceptuje za ustawienie 80% lądu i czy ustawienie ma prawo wydłużać start.

## Pomiar, którego brakuje
Czas generowania 80% lądu dla dwóch rozmiarów mapy, w przeglądarce, na trzech ziarnach.

Źródła: runs/R-WEB-SETTINGS-ADMINISTRATORS-WIZARD-Q1 i runs/R-WEB-NEWGAME-WIZARD-REMAINING-SETTINGS-MEASURE-Q1 (raport Final Control, commit 14404b15f); rejestr: wpis K-LAND80-CZAS. Rozbieżność czasów z dispatchu i raportu: zapisana powyżej.

AKTUALIZACJA 2026-12-07 (orkiestrator): w FALI 969 generator map jest szybszy ok. 2 razy na pangei Standardowy (ta sama mapa). Czasy powyżej pochodzą sprzed tej FALI; czas 80% lądu po FALI 969: NIE ZMIERZONO.
