STATUS: FAIL
DOMAIN: GAME (pomiar; zero zmian w gra/)
TEMAT: R-WEB-MEASURE-BATTLE-AMBUSH-C-SHAPE-BEFORE-AFTER-Q1
GOAL: zmierzyc wplyw rozstawienia C zastawiajacego na bitwe z zasadzki (baza 1a571aee1 vs kandydat ed46bfefe), >=8 ziaren, >=2 sklady, AUTO, maksimum.
ZMIANY-COMMIT: oceniany e556bac40 (baza raportu ed46bfefe). git diff --name-only ed46bfefe..e556bac40 = 7 plikow, wszystkie pod runs/<ID>/ (allowlista OK, gra/ nietknieta, brak oslabionych testow; tsc i bramki referencyjne nie dotycza - brak zmian kodu).
TESTY: przeliczono surowy cand-ambush.json: 15 z 32 zapytan kandydata (A: seed1-4 x def/none = 8; B: seed1-3 x def/none = 6; B seed4 def = 1); base-ambush.json NIE ISTNIEJE; K4 nie istnieje; 0 pageErrors.
BLOKADY: patrz zarzuty.
RUNDY: ocena r1/5.
NASTEPNY KROK: r2 Operatora - zarzuty 1-6.
DEPLOY-PUSH: NIE WYKONANO

ZARZUTY
1. (10-operator-claude.md, WYNIKI/BLOKADY) Brak pomiaru bazy: base-ambush.json nie istnieje; nie ma ani jednej bitwy "przed". Cel (porownanie przed/po) niespelniony; tabela K4 i WNIOSEK = NIE ZMIERZONO.
2. (cand-ambush.json) Kandydat niepelny: 15/32 zapytan (brak B seed4 none oraz seedow 5-8 w obu skladach); wymagane >=8 ziaren nie spelnione dla zadnego skladu (A: 4 ziarna, B: 3-4).
3. (10-operator-claude.md BLOKADY "2-2,5 h, 2-3 min na bitwe") Uzasadnienie sprzeczne z wlasnymi danymi: wallMs w cand-ambush.json = 3,5-7,9 s na bitwe (ms 1,5-5 s). 64 bitwy = ok. 6-8 min, miesci sie w jednej rundzie. Dispatch zabranial odkladania zakresu na osobna runde; zlamano to na falszywej przeslance.
4. (para baza/kandydat nieizolowana) 1a571aee1 nie jest przodkiem ed46bfefe (merge-base 886a4736a); git diff 1a571aee1 ed46bfefe -- gra/src = 11 plikow, +511/-67, w tym battleScene.ts +474 (integracja B5/B6, nie tylko C-shape). Raport nie ujawnia, ze roznice w bitwie moga wynikac z innych zmian niz C; brak zastrzezenia we WNIOSKU i brak pomiaru kontrolnego amb=none po stronie bazy.
5. (C-shape niezweryfikowany) Operator sam zapisuje NIE ZWERYFIKOWANO geometrycznie; start[] zapisano, lecz nie porownano z ambushCShapeAllowed / battle-ambush-c-shape-deploy-test; brak dowodu, ze AI-zastawiajacy (atk, amb=def) faktycznie rozstawil sie w C. Brak odleglosci startowej (minGap) w agregacji, choc dispatch ja wymagal.
6. (brak artefaktow) Dispatch wymagal K1-harness.md, surowego JSON na przebieg, tabeli K4 i WNIOSKU w jezyku gry; jest tylko raport BLOCK i czesciowy JSON kandydata. Nie opisano tez, ze amb=none w harnessie to bitwa bez fazy deploy (nie standardowa).
Uwaga (nie zarzut): speedIdx 9 i trudnosc 1,05 symetrycznie - zgodne z dispatchem. Wstepny sygnal kandydata (A, 4 ziarna): zasadzka def: atk zywych 13/8/12/12, def 0 w 4/4; bez zasadzki def wygrywa 3 z 4 - SUGEROWANE, NIE WNIOSEK (brak bazy).

POZYTYWY: harness koncepcyjnie poprawny (deploy:true + ambush, _endDeployPhase, AUTO, deterministyczny rng), raport uczciwie oznacza BLOCK i NIE ZMIERZONO, allowlista zachowana, brak spawn/pushy.
