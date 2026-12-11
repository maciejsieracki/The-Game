# R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1 — Operator, runda 2/5

STATUS: BLOCK
DOMAIN: GAME
TEMAT: R-WEB-BATTLE-SIEGE-ARCHERS-ADVANCE-WHEN-INFANTRY-FROZEN-FIX-Q1
GOAL: na bazie dd13eaf2c (kandydat r1 z poprawka bramki lucznikow) pelna bitwa presetu r3 (siege=1, atkhp=1, defhp=0.04, mode=skip, poziom maksymalny) ma dawac wygrana atakujacego tylko przy wybiciu obroncow, inaczej remis po 150 rundach.
ZMIANY/COMMIT: brak zmian kodu gry w tej rundzie (poprawka r1 w battleScene.ts zachowana bez zmian). Dodany tylko raport i pliki wynikow JSON w runs/<ID>/pomiary-r2/.

## Wynik pomiaru pelnej bitwy (krok 1, wykonany)
Harness: pomiary r3 (src z galezi dispatchow, entry r3-siege-entry.ts), Chromium headless, kopie gra/ poza repo (/home/user/vb-sfix2-base = d12fdc95e, /home/user/vb-sfix2-cand = dd13eaf2c). Preset: mode=skip&siege=1&atkhp=1&defhp=0.04&trfrom=99999. Surowe JSON: pomiary-r2/{BASE,CAND}-seed{1..5}.json.

| ziarno | baza d12fdc95e | kandydat dd13eaf2c |
|---|---|---|
| 1 | remis, 150 rund; atk na mapie 28, def 27 | remis, 150 rund; atk 23, def 25 |
| 2 | remis, 150 rund | wygrana atakujacego, 33 rundy; def na mapie 0 |
| 3 | remis, 150 rund | wygrana atakujacego, 27 rund; def na mapie 0 |
| 4 | remis, 150 rund | wygrana atakujacego, 30 rund; def na mapie 0 |
| 5 | remis, 150 rund | wygrana atakujacego, 27 rund; def na mapie 0 |

Zgodne z oczekiwaniem z dispatchu (ziarna 3 i 5: wygrana po ok. 27 rundach; ziarno 1: remis 150). Kandydat dd13eaf2c NIE wymaga zmiany poprawki.

Ograniczenia pomiaru (NIE ZMIERZONO):
- Podzial martwi/rozbici: eksport daje `loserDead` = 28 (pole laczne martwy lub rozbity) i `defOnMap` = 0; rozbicie od smierci nie zostalo rozdzielone.
- Strzaly lucznikow atakujacego: tracer wylaczony (trfrom=99999), liczba strzalow w tabeli NIE ZMIERZONA.

## Test (krok 2, czesciowo)
- gra/tools/battle-siege-archers-advance-when-infantry-frozen-test.cjs na dd13eaf2c: PASS (8 zapytan; PELNA siege-full ziarna 1–5: remis 150 rund, defAlive 1, atkAlive 6).
- Uruchomienie tego testu na kopii bazy d12fdc95e NIE DZIALA (brakuje modulu w kopii bazy, bo plik testu z r1 nie istnieje w bazie): czerwony na bazie NIE POTWIERDZONY w tej rundzie. Pomiar pelnej bitwy na bazie (tabela wyzej) pokazuje remis 150 rund na wszystkich ziarnach, czyli zachowanie czerwone w sensie dispatchu.
- Nowe asercje (wygrana tylko przy 0 zywych obroncow, przypadek czesciowego zamrozenia) NIE dopisane.

## Niewykonane w tej rundzie (BLOKADY)
- Krok 2: rozszerzenie testu o asercje pelnej bitwy presetu r3 i przypadek czesciowego zamrozenia.
- Krok 3: brak zmian poprawki (nie byla potrzebna).
- Krok 4 (K4 z machinami preset oblezenie_machiny, baza vs kandydat): NIE WYKONANO.
- Krok 5 (regresje battle-siege-machines-walls, battle-cavalry-melee-exception, battle-engagement-lock, battle-autobatch-engaged-target-priority, battle-siege-nearby-units-join na obu wersjach; tsc --noEmit; logic/tech-tree/research/unit-replace/combat/units-battle-rules-data testy; vite build poza repo): NIE WYKONANO.
- Mutacja (kopia pliku): NIE WYKONANO.

Uwaga o roznicy wzgledem P1 (patch-P1.diff z r3): kandydat r1 (a) zwraca `true` gdy brak sojusznikow niezaleznie od strony i od `siegeWallCol`, a P1 tylko dla oblezenia i strony atakujacej; (b) nie ma straznika `siegeWallCol >= 0` przy filtrze zamrozonej piechoty. Pomiar pelnej bitwy presetu r3 nie wykazal roznicy wynikow miedzy nimi dla ziaren 1–5 (P1 nie byl uruchamiany w tej rundzie). Regresja poza oblezeniem (bitwa bez murow, gdy zostali sami lucznicy) nie zostala sprawdzona — ryzyko do zamkniecia w kroku 5.

## Dane
- Kopie robocze /home/user/vb-sfix2-base i /home/user/vb-sfix2-cand (poza repo) do usuniecia po raporcie.

NASTEPNY KROK: runda 3 — (a) dopisac do testu asercje pelnej bitwy (ziarna 3,5 wygrana atakujacego z 0 zywych obroncow; ziarno 1 remis 150) i przypadek czesciowego zamrozenia; (b) mutacja kopii pliku; (c) regresje z kroku 5 na obu wersjach; (d) rozdzielenie martwych i rozbitych z realnego stanu jednostek; (e) K4 z machinami.
RUNDY: 2/5
DEPLOY/PUSH: NIE WYKONANO
