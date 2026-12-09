# R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1 — Final Control (Sonnet)

STATUS: FAIL
DOMAIN: GAME (pomiar/diagnoza; zero zmian w gra/)
TEMAT: R-WEB-BATTLE-SCENE-1V1-FIRST-STRIKE-ROUND1-TRACE-Q1
GOAL: ustalić mechanizm przewagi obrońcy w scenie 1 na 1 i czy jest zamierzony.
ZMIANY/COMMIT: kandydat d0016dcce763bb45b8b7945bb624dcd44133dfa1 (baza d16e1d04497b39412922bf79c0cab8e95b3fd1da). `git merge-base --is-ancestor` baza -> kandydat: OK. `git diff --stat`: 7 plików, +330, wszystkie pod dyspozycje/autobot/runs/<ID>/ (10-operator, 30-obrona, pomiary/*); gra/ bez zmian, allowlista zachowana. Ten raport jest jedynym plikiem commita FC.
TESTY: tsc i 5 bramek referencyjnych NIE URUCHAMIANO osobno: diff względem bazy nie dotyka gra/, więc wynik bramek = wynik bazy (NIE ZMIERZONO). Ręczna weryfikacja kodu na kandydacie: battleScene.ts:8764-8770 (_advanceStep; komentarz „Przed pierwszym zderzeniem wręcz: stop -- cios pada w następnej turze”; _strikeOnArrival wołane po _canAttackFrom) oraz 9326-9338 (_fullMoveRuleActive wymaga _meleeLatched; bez zatrzasku _strikeOnArrival zwraca false). Cytaty obrony zgodne z kodem.
BLOKADY: kryterium 2 dispatchu („KONTROLE: które z nich usuwa przewagę obrońcy”) NIESPEŁNIONE po obu etapach: K1 niezweryfikowana (setLog/ctrlInit = null), K2-K5 NIE ZMIERZONO, brak kontroli 4 kratek. Mechanizm pozostaje hipotezą z kodu i śladu, nie wynikiem eksperymentu.
RUNDY: 1/5 (Operator + obrona); FC po rundzie 1.

## Ocena zarzutów Evaluatora i odpowiedzi obrony

| Nr | Zarzut | Obrona | Ocena FC |
|---|---|---|---|
| 1 | Zły cytat 6185, pominięty komentarz zamierzenia 8765-8769 | PRZYJĘTE | NAPRAW (FAIL). Korekta obrony zgodna z kodem, ale komentarz w kodzie to jawny zapis intencji projektowej (nie decyzji właściciela). Klasyfikacja powinna brzmieć „ZAMIERZONE W KODZIE (komentarz), brak potwierdzenia właściciela”, a nie samo NIEUSTALONE. Do poprawy w 10-operator. |
| 2 | K1-K5 niewykonane, nagłówek „USTALONY” | PRZYJĘTE (nagłówek zmieniony tylko w 30-obrona) | NAPRAW (FAIL). 10-operator nadal ma „USTALONY”; ważniejsze: brakuje kontroli wymaganej wprost przez dispatch, choć Evaluator wskazuje tanią kontrolę z wymuszonym zatrzaskiem. |
| 3 | K1 bez dowodu w danych | PRZYJĘTE | NAPRAW (FAIL, część zarzutu 2): kontrolę trzeba powtórzyć z działającym wymuszeniem i poprawnym logiem. |
| 4 | startHp błędne | PRZYJĘTE | ODDAL (uwaga): pole nieużywane w tabelach, oznaczone w obronie. |
| 5 | Wniosek szerszy niż dane | PRZYJĘTE | ODDAL (uwaga): zakres zawężony w 30-obrona do 1v1, 5 kratek, MP 4, n=1. |
| 6 | Efektywne N=8 | PRZYJĘTE | ODDAL (uwaga): tabela §4 w 10-operator nadal opisuje orientacje jak dwie próby; skorygowane tylko w obronie. |

## Werdykt

FAIL. Ślad rundy 1 (12/12, obrońca uderza pierwszy) i zgodność z kodem są wiarygodne, a korekty obrony poprawne, ale GOAL i kryterium 2 wymagają rozdzielenia przyczyny kontrolami, a ich nie ma.

## Zakres rundy 2 (ten sam ID)
1. Działająca kontrola wymuszonego zatrzasku/kolejności (K1) z poprawnym logiem settera w danych.
2. Kontrola 4 kratek oraz co najmniej symetria / wyłączone morale-pościg (K2, K4) albo pisemne uzasadnienie niewykonalności.
3. Składy 3v3: unikalne ziarna dla obu orientacji albo uczciwe N=8 w obu tabelach; poprawiony nagłówek 10-operator.
4. Klasyfikacja zamierzenia z cytatem komentarza battleScene.ts:8764-8765; decyzji właściciela brak.

## UWAGI-DLA-ORKIESTRATORA
- Pytanie ABC do właściciela dopiero po kontroli 4 kratek (język skutku dla gry, nie mechanizmu).

NASTĘPNY KROK: runda 2 Operatora (ten sam ID) wg zakresu wyżej.
DEPLOY/PUSH: NIE WYKONANO
