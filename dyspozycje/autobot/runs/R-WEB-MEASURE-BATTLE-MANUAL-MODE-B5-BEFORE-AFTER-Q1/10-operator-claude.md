STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar na kopiach poza repo; zero zmian w gra/ i w testach repo)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: zmierzyć, jak zmiana bitwy ręcznej między bazą 1a571aee1 a kandydatem ed46bfefe zmienia przebieg bitwy ręcznej przy tym samym skrypcie rozkazów gracza: liczba tur, rozkazy, wynik, straty, zachowanie komputera.
ZMIANY/COMMIT: commit z harnessem i opisem K1: 701830c0f (dyspozycje/.../K1-harness.md, pomiary/bm-entry.ts, bm-entry.html, bm-measure.cjs, bm-run.sh, bm-sweep.sh, bm-analyze.cjs). Surowe wyniki: dowody/cand-shim0.json, dowody/base-shim1.json, dowody/base-shim0.json, tabela dowody/k4-tabela.md. Ten raport jest commitowany osobno. Zmian w gra/ brak.
TESTY: tsc i bramki repo NIE URUCHOMIONO (brak zmian kodu gry; pomiar tylko w kopiach poza repo). Pomiar: 52 przebiegi bitew w Chromium headless, 0 błędów strony (pageerror), 0 przebiegów z timedOut. Kopie: /home/user/vb-bmq1-base/gra (git archive 1a571aee1) i /home/user/vb-bmq1-cand/gra (kopia drzewa ed46bfefe, npm ci --ignore-scripts). Kopie do usunięcia po raporcie.

## Co zostało zmierzone (K1 harness, pełny opis w K1-harness.md)
- Bitwa: preset `maly`, Rownina, ziarna 1–6 (cand i baza shim=1), ziarna 1–2 (baza shim=0).
- Składy: A) piechota lustro Hastati 6 vs Hastati 6; B) mieszana Hastati 6 + Łucznik 4 vs Hastati 6 + Łucznik 4.
- Rozkazy gracza (strona atk, tryb ręczny): `move` = marsz 6 kolumn do przodu raz; `attack` = atak na najbliższego żywego wroga, ponowny wybór po zabiciu celu.
- Limit: 30 tur (`capped` = bitwa nieskończona w limicie). Zegar: speedMul 8 (mnożnik harnessu, nie suwak gry).
- Wariant strony komputera: shim=1 na bazie (aktywacja def jak AUTO w _activateUnit, ten sam wzorzec co repro); shim=0 na kandydacie (produkcyjna ścieżka) i na bazie dla ziaren 1–2 jako kontrola.

## Tabela K4 (średnie na 6 ziaren; wynik z dowody/k4-tabela.md)
| scenariusz | rozkazy | wersja | wygrana obrony / ataku / limit | tury | rozkazy gracza | ciosy gracza | ciosy komputera | żywi gracz | żywi komputer |
|---|---|---|---|---|---|---|---|---|---|
| lustro | move | kandydat | 5 / 0 / 1 | 26.8 | 6 | 37–72 (śr. 50.8) | 137 | 1.2 | 6 |
| lustro | attack | kandydat | 5 / 0 / 1 | 26.8 | 6 | 50.8 | 137 | 1.2 | 6 |
| mieszana | move | kandydat | 6 / 0 / 0 | 24.3 | 10 | 42.3 | 172 | 1.2 | 10 |
| mieszana | attack | kandydat | 6 / 0 / 0 | 22.2 | 10 | 64.3 | 163 | 1.0 | 10 |
| lustro | move | baza shim=1 | 0 / 0 / 6 | 31 (limit) | 6 | 48.2 | 56.8 | 5.0 | 5.2 |
| lustro | attack | baza shim=1 | 0 / 3 / 3 | 28.3 | 12.2 | 104.3 | 51.0 | 5.3 | 3.0 |
| mieszana | move | baza shim=1 | 0 / 0 / 6 | 31 (limit) | 10 | 47.7 | 103.5 | 6.8 | 8.8 |
| mieszana | attack | baza shim=1 | 0 / 1 / 5 | 30.5 | 14.8 | 104.0 | 99.0 | 7.3 | 7.0 |
| lustro | move/attack | baza shim=0 (ziarna 1–2) | 0 / 0 / 2 (move); 1 / 0 / 1 (attack) | 31 / 28.5 | 6 / 13.5 | 45.5 / 141 | 53 / 56.5 | 5.0 / 5.5 | 5.5 / 2.0 |
| mieszana | move/attack | baza shim=0 (ziarna 1–2) | 0 / 0 / 2 (oba) | 31 | 10 | 47 / 91 | 102.5 / 97 | 6.5 / 7.5 | 9 / 7 |

Uwaga do kolumny „tury”: dla bazy większość przebiegów zatrzymał limit 30 tur, więc średnie są dolną granicą.

## Wniosek (w języku gry)
1. Bitwa ręczna z tymi rozkazami jest na kandydacie wyraźnie krótsza: 16–27 tur (średnio 22–27) zamiast w większości przypadków dobijania do limitu. Na bazie 20 z 24 przebiegów nie rozstrzygnęło się do 30. Gracz nie traci przy tym czasu na „zawieszone” tury. Dotyczy to jednak tylko tego skryptu rozkazów.
2. Na kandydacie komputer (obrona) wygrywa 22 z 24 bitew, a gracz zostaje z około 1 z 6 (lub 1 z 10) jednostek. Na bazie komputer nie wygrał żadnej z 24 bitew, a gracz zostawał z 5–7 jednostkami. Komputer zadaje na kandydacie 100–206 ciosów w bitwie (baza 40–110). Oznacza to, że komputer gra znacznie ostrzej, a bitwa ręczna przestała być wyrównana. Porównanie z bitwą AUTO nie zostało wykonane (NIE ZMIERZONO).
3. Ze względu na zmianę wyników w stronę obrony nie da się rozstrzygnąć, czy komputer gra uczciwie. Obrona wygrywa 22 z 24 bitew (oba składy), co jest zgodne z wcześniejszym ustaleniem DEFADV (obrońca wygrywa 9 z 10 w lustrzanych bitwach). To nie dowodzi błędu, ale wymaga decyzji właściciela lub pomiaru AUTO.
4. Rozkaz `move` i `attack` dają na kandydacie identyczne wyniki w lustrze dla wszystkich 6 ziaren (liczby tur, ciosów, strat). Na bazie różnią się wyraźnie. NIE ZMIERZONO, dlaczego. Możliwe wyjaśnienia: po zmianach kandydata marsz z rozkazem `move` kończy się zawsze zwarciem z najbliższym wrogiem, tak że oba rozkazy redukują się do tego samego ruchu. To wymaga osobnej sondy.

## Zastrzeżenia (ważne przy czytaniu wniosku)
- Różnica bazy i kandydata NIE jest wyłącznie efektem B5. Kandydat ed46bfefe zawiera całą falę bitewną (B2–B4, B2b, zasadzkę B6/Q98 i pozostałe zmiany między 1a571aee1 a ed46bfefe). Ten pomiar mierzy całą falę, a nie samo B5. Wyodrębnienie B5 wymagałoby kopii „baza + tylko B5”; nie wykonano (NIE ZMIERZONO).
- shim=1 vs shim=0 na bazie: wyniki dla ziaren 1–2 są prawie identyczne (np. lustro, ziarno 1, move: 43 vs 43 ciosów obrony; ziarno 2, attack: identyczny wynik). Hipoteza „bez obejścia bitwa bazowa stoi” w tym pomiarze się NIE potwierdziła. Obejście nie zmienia wyniku, więc różnica baza–kandydat nie wynika z obejścia.
- Liczniki ciosów: pierwsza wersja harnessu liczyła tylko _doMeleeAttack/_doRangedAttack i pokazywała 0 ciosów gracza. Poprawiono na _doAttack z licznikiem zagnieżdżonym (ciosy gracza 35–152 w poprawionym przebiegu). Stare wyniki z pierwszej wersji (sweep przerwany, pliki w /home/user/vb-bmq1-out/old/) nie są używane.
- Zegar: speedMul 8. Poziom maksymalny suwaka prędkości w grze (indeks 9) NIE ZMIERZONO, czy daje te same wyniki. Trudność AI (premia ×1,05 z poprzedniej rundy) nie jest ustawiana w bitwie testowej: NIE ZMIERZONO.
- Rozkazy są proste (marsz i atak na najbliższego). Nie testowano jednostek hybrydowych, machin ani murów; nie testowano scenariuszy oblężniczych.
- Łucznicy (skład B) strzelają tylko przez instrumentację _doRangedAttack; po poprawce liczymy ciosy wszystkich typów przez _doAttack, ale pole `ranged` jest wiarygodne tylko dla bezpośredniego _doRangedAttack (`via` w logu).
- Ruch gracza: nie sprawdzono automatycznie, że gracz nie rusza się poza rozkazami. Kroki gracza wynikają z rozkazów `move`/`attack` (w logu `atkMoves`), ale nie dowiedziono, że komputer nie wykonuje ruchów za gracza (NIE ZMIERZONO w sensie ścisłym; w logu widać tylko kroki po stronie def, bez przypisania do źródła).

## BLOKADY
- Brak pomiaru bitwy AUTO na tym samym ziarnie i składzie (potrzebny do oceny uczciwości).
- Brak kopii „baza + tylko B5” (potrzebna do wyodrębnienia efektu B5).
- Brak wyjaśnienia identyczności move/attack na kandydacie.
- Brak pomiaru poziomu trudności AI i suwaka prędkości w grze.

## RUNDY
1/5 (ta runda). Operator HAIKU zgodnie z dispatchem.

## NASTĘPNY KROK
Orkiestrator decyduje: (a) osobny pomiar AUTO na tych samych 6 ziarnach i składach (ten sam harness, tryb bez rozkazów gracza); (b) kopia „baza + tylko B5” do wyodrębnienia efektu B5; (c) sonda identyczności move/attack na kandydacie. Pytanie do właściciela (wg ZASAD ABC, do przygotowania przez orkiestratora): czy komputer w ręcznej bitwie ma być tak samo silny jak w AUTO (obecny wynik: 22 z 24 wygranych obrony w lustrze).

## DEPLOY/PUSH
NIE WYKONANO. Brak push na main, brak deployu. Commity wyłącznie w gałęzi roboczej tego worktree (pliki tylko w allowliście dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1/).
