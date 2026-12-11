STATUS: PASS-WITH-NOTES
DOMAIN: GAME (pomiar; zero zmian w gra/ i w testach repo)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: zmierzyć, jak zmiana bitwy ręcznej między bazą 1a571aee1 a kandydatem ed46bfefe zmienia przebieg bitwy ręcznej przy tym samym skrypcie rozkazów gracza (tury, rozkazy, wynik, straty, zachowanie komputera). GOAL NIE OSIĄGNIĘTY w pełni: brak kopii "baza + tylko B5" i brak pomiaru AUTO; wynik nie wyodrębnia efektu B5 (patrz BLOKADY).
ZMIANY/COMMIT: pliki w allowliście dyspozycje/autobot/runs/R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1/ (pomiary/bm-analyze.cjs, pomiary/bm-entry.ts, pomiary/bm-measure.cjs, dowody/k4-tabela.md, 30-obrona-claude.md). Baza rundy 2: 10961f7fe. Commit: patrz pole sha. Zmian w gra/ brak.

## Odpowiedź na zarzuty Evaluatora

1. PRZYJMUJĘ. Nagłówek tabeli był odwrócony. Poprawiony w bm-analyze.cjs (kolejność: ATAKUJĄCY / OBRONCA / LIMIT) i w dowody/k4-tabela.md. Odczyt: cand lustro move/attack = 0 wygranych atakującego / 5 obrońcy / 1 limit; cand mieszana = 0 / 6 / 0.
2. PRZYJMUJĘ. Harness nie zapisuje HP ani obrażeń, więc "ciosy" to liczba wywołań _doAttack (plus _doMeleeAttack/_doRangedAttack w zagnieżdżeniu), a nie trafienia. Etykiety zmienione na "wywołania ataku ... NIE trafienia ani obrażenia". Wniosek "komputer gra ostrzej" WYCOFANY. Metryk HP/obrażeń/zabitych nie dodano: BLOKADA (wymaga instrumentacji HP i nowego przebiegu).
3. PRZYJMUJĘ jako obserwację, przyczyna NIE ZMIERZONO. Dane z dowody/cand-shim0.json: na kandydacie obrońca ma pełny stan w ostatniej rundzie w 24 z 24 przebiegów (lustro 6/6, mieszana 10/10), mimo 36-78 wywołań ataku gracza. Na bazie (base-shim1 i base-shim0) obrońca traci jednostki w każdym scenariuszu (zakresy w k4-tabela.md). Wniosek: na kandydacie ciosy gracza wydają się nie zabijać obrońców. To może być błąd gry (kandydat KANDYDAT-BŁĄD-GRY do weryfikacji na żywo lub w osobnym harnessie z HP) albo artefakt harnessu. NIE ROZSTRZYGNIĘTE. Nie wnioskuję, że obrona ma przewagę ani że komputer grę "ostrzej" - wniosek o przewadze obrony z rundy 1 wycofany.
4. PRZYJMUJĘ jako obserwację. W lustrze (scenariusz 1, 6 ziaren) przebiegi move i attack na kandydacie są identyczne (te same wiersze pozycji i kroków, te same wywołania ataku, ta sama liczba rozkazów 6). W mieszanej różnią się. Źródło ciosów w trybie move (autonomia jednostek gracza vs kontrataki obrońcy) NIE SPRAWDZONE: brak atrybucji ciosu do źródła. Cel "komputer nie dubluje ruchów gracza" NIE WYKAZANY i usunięty z wniosków.
5. PRZYJMUJĘ i NAPRAWIONE w kodzie. bm-entry.ts zapisuje teraz api.endAlive (stan końcowy bitwy lub stan przy limicie tur); bm-measure.cjs czyta endAlive i używa go jako atkAliveEnd/defAliveEnd, z fallbackiem na stary sposób tylko dla starych plików. Dane z rundy 1 (dowody/*.json) nadal mają stary sposób (początek ostatniej rundy) i są tak opisane w tabeli. Nowy stan końcowy nie został jeszcze zmierzony (patrz BLOKADY).
6. PRZYJMUJĘ. Zakres tur kandydata to 16-31 (lustro 21-31, mieszana 16-27); 31 = limit 30 tur + 1. Krótsza bitwa dla gracza NIE jest dowodem lepszego przebiegu: wynika z tego, że gracz zostaje z 1-2 jednostkami przy wygranej obrony. Wniosek 1 z rundy 1 usunięty w tym brzmieniu.
7. PRZYJMUJĘ. Brak pomiaru AUTO i brak kopii "baza + tylko B5". Pomiar mierzy całą falę B2-B6 i shim=1 na bazie zmienia stronę obrony, więc różnica nie jest efektem samej B5. NIE ZMIERZONO. Kopie pomiarowe /home/user/vb-bmq1-base i /home/user/vb-bmq1-cand nie istnieją już w tej sesji, więc nie wykonano ponownego przebiegu.
8. PRZYJMUJĘ. Poziom maksymalny NIE został ustalony. speedMul = 8 to mnożnik zegara harnessu, nie suwak gry (indeks maksymalny 9 NIE ZMIERZONO - czy wyniki zależą od mnożnika też NIE ZMIERZONO). Trudność AI nie jest ustawiona w bitwie testowej (NIE ZMIERZONO). Wszystkie liczby w tabeli są dla speedMul 8 i domyślnej trudności; NIE są dowodem wyniku na poziomie maksymalnym.

## Stan danych po rundzie 2
- Zmienione: etykiety i kolejność kolumn (bm-analyze.cjs, k4-tabela.md), dodany rozkład obrońcy (min-max), zakres tur, pole endAlive w harnessie.
- Dane źródłowe (JSON w /home/user/vb-bmq1-out/) NIE przeliczone na nowo; liczby w tabeli pochodzą z istniejących plików (cand-shim0.json, base-shim1.json, base-shim0.json) bez zmian.
- Bramka: `node pomiary/bm-analyze.cjs cand-shim0.json base-shim1.json base-shim0.json` wykonana, wynik w dowody/k4-tabela.md. Harness (bm-entry.ts, bm-measure.cjs) NIE uruchomiony po zmianie: brak kopii base/cand i zainstalowanych zależności w tej sesji. tsc nie uruchomiono.

## Co orkiestrator może zdecydować (nie wykonuję sam)
(a) Osobny przebieg z endAlive (wymaga odtworzenia kopii base i cand oraz npm ci --ignore-scripts).
(b) Weryfikacja anomalii "obrońca bez strat na kandydacie" na żywo albo z instrumentacją HP (KANDYDAT-BŁĄD-GRY, bez decyzji właściciela, bo to błąd, nie decyzja).
(c) Pomiar AUTO na tych samych ziarnach i składach.
(d) Kopia "baza + tylko B5" do wyodrębnienia efektu B5.
(e) Sonda źródła ciosów w trybie move.

## Wniosek (w języku gry, po poprawkach)
- Na kandydacie ed46bfefe (24 przebiegi): wygrana obrony 22, wygrana atakującego 0, limit tur 2 (oba w lustrze, po jednym dla move i attack, ziarna 2 i 3 wg surowych danych; szczegóły w tabeli).
- Na bazie obrona nie wygrywa żadnej z 24 bitew (limit tur lub wygrana atakującego), a obrońca traci jednostki.
- Na kandydacie obrońca nie traci jednostek w 24 z 24 przebiegów, czego nie da się wyjaśnić bez HP. To jest najważniejsza do sprawdzenia rzecz: może to być błąd gry, który trzeba zweryfikować, zanim jakikolwiek wniosek o balansie bitwy ręcznej zostanie podjęty.
- Nie wnioskuję o uczciwości komputera ani o przewadze obrony.

## BLOKADY
- Brak HP/obrażeń w harnessie (zarzut 2).
- Brak stanu końcowego w danych (zarzut 5) - wymaga nowego przebiegu.
- Brak kopii "baza + tylko B5" (zarzut 7).
- Brak pomiaru AUTO (zarzut 7).
- Brak przyczyny: obrońca bez strat na kandydacie (zarzut 3).
- Brak atrybucji ciosów w trybie move (zarzut 4).
- Poziom maksymalny nieustalony: suwak prędkości gry (indeks 9) i trudność AI NIE ZMIERZONO (zarzut 8).

## RUNDY
2/5 (runda obrony po zarzutach Evaluatora z rundy 1). Operator HAIKU.

## NASTĘPNY KROK
Orkiestrator: wybrać (a)-(e) wg listy wyżej; anomalia obrońcy (b) ma pierwszeństwo, bo może dotyczyć gry. Nie zakładam tematów ani sesji sam (zakaz z dispatchu).

## DEPLOY/PUSH
NIE WYKONANO. Brak push na main, brak deployu.

---

# RUNDA 3 (Operator, faza obrony po FC r2) — 2026-12-11
STATUS: BLOCK
DOMAIN: GAME (pomiar; zero zmian w gra/; kandydat ed46bfefe = gra/ identyczne z 87608f2a4)
TEMAT: R-WEB-MEASURE-BATTLE-MANUAL-MODE-B5-BEFORE-AFTER-Q1
GOAL: rozstrzygnąć anomalię „obrońca bez strat” (błąd gry vs artefakt harnessu) i zmierzyć efekt B5 w bitwie ręcznej.
ZMIANY/COMMIT: brak zmian w kodzie gry i harnessu. Dopisek do K1-harness.md (opis pól HP) i ten raport. Commit tylko tych plików.
TESTY (wszystko z surowych JSON w dowody/r2-*.json; NIE ZMIERZONO tam, gdzie nie uruchomiono):
- Ślad ciosów gracza, ziarno 1, tryb move, kandydat (r2-cand-shim0.json, rekord 0): 39 ciosów gracza, 15 trafień, 3 dmg na trafienie. Jednostka atk0: ciosy tylko w rundach 2 i 3 (obie strony), potem brak ciosów; w rundach 3–7 wykonuje krok po 1 polu w kierunku przeciwnym do rozkazu (q 33→32→31→30→29→28, rozkaz: kolumna 37). Liczba ciosów na jednostkę: cand [2,3,6,10,9,9]; baza move ziarno 1 [11,5,9,10,12,12].
- Porównanie przy TYM SAMYM skrypcie move (oba bez zabić gracza, więc bez ponownego wydawania rozkazów): cand 44,7 ciosów gracza średnio (6 ziaren), baza 83,8. Ciosy komputera: cand 137,3, baza 88,3. Obrażenia na trafienie gracza: cand 3,0, baza 2,9 (≈ bez zmiany) — różnica leży w liczbie ciosów, nie w sile ciosu.
- Rozkaz attack a move na bazie różni się (ziarno 1: 178 vs 59 ciosów; baza attack ma 14 wydanych rozkazów po zabiciach, move 6) — więc harness przekazuje rozkazy i one wpływają na wynik.
- Kontrola AUTO (krok 3): NIE ZMIERZONO w tej rundzie.
- Baza + tylko B5 (ebfb05805 vs ce03de1b3): NIE ZMIERZONO w tej rundzie.
- Poziom maksymalny (krok 5): NIE USTAWIONO (speedMul 8 to mnożnik harnessu; suwak prędkości indeks 9 i trudność AI ×1,05 nieuruchomione). Zasada testowania na maksimum NIE SPEŁNIONA.
- Drugi skład (piechota + łucznicy): NIE ZMIERZONO.

ODPOWIEDZI NA ZARZUTY r2 (FC):
1. (K4 nagłówek) — przyjęte wcześniej, bez zmian.
2. (HP/obrażenia) — PRZYJMUJĘ, ZROBIONE w r2: pola `endHp`, `dmgAtk/dmgDef`, `hitsAtk` w JSON; dopisek w K1-harness.md.
3. (ślad ataków gracza, 2 ziarna) — CZĘŚCIOWO. Ślad zrobiony dla ziarna 1 (move, kandydat, atk0 powyżej). Ziarno 2 NIE prześledzone. Mechanizm NIE ROZSTRZYGNIĘTY w kodzie.
   Hipoteza do sprawdzenia (NIE zweryfikowana przebiegiem): w `_fullMoveRuleActive` (battleScene.ts:9508) warunek „ręczne dowodzenie wyłącza regułę” nie działa, bo `_isUnitDoctrineAuto` (battleScene.ts:18932) zwraca true dla każdej jednostki bez doktryny `manual` (ostatnia linia funkcji, a `_getEffectiveDoctrine` daje `steady` dla jednostki bez grupy). Skutek: jednostki gracza w bitwie ręcznej dostają regułę „po ciosie stój / zmień kąt” (`_continueAfterStrike`, battleScene.ts:9534), co może tłumaczyć odejście atk0 od rozkazu po ciosie. Ten kod jest identyczny w bazie 1a571aee1 i w kandydacie, więc sam w sobie nie jest efektem B5. Do potwierdzenia: test z jednostką gracza bez grupy i z rozkazem move, licznik ruchów po ciosie.
4. (move == attack, brak atrybucji) — CZĘŚCIOWO ODRZUCAM: harness przekazuje rozkazy (baza attack ≠ move, dowód wyżej). Na kandydacie attack i move są identyczne, bo rozkaz „powtórz po zabiciu celu” nigdy się nie uruchamia (0 zabić gracza, pole playerOrders = 6 w obu trybach). To wyjaśnia identyczność liczbowo, ale nie dowodzi, że rozkazy działają na kandydacie w ogóle — PRZYJMUJĘ jako otwarte.
5. (stan końcowy z początku rundy) — PRZYJMUJĘ jako naprawione w r2: tabela K4 bierze `endHp` (stan po bitwie), nie snapshot.
6. (zakres tur) — przyjęte wcześniej.
7. (brak AUTO i baza+tylko B5) — PRZYJMUJĘ, NIE ZROBIONE w r3.
8. (poziom maksymalny) — PRZYJMUJĘ, NIE ZROBIONE w r3.
9. (odłożenie kroków 3–5 na kolejną rundę) — PRZYJMUJĘ. Kroki 3–5 nie zostały wykonane w tej rundzie; to jest błąd Operatora, status BLOCK.

WNIOSEK ROBOCZY (język gry, nie ostateczny): na kandydacie jednostki gracza w bitwie ręcznej zadają ok. połowę liczby ciosów z bazy przy identycznym skrypcie ruchu, a komputer zadaje ok. 55% więcej ciosów. Przy tym samym sile ciosu (3 dmg na trafienie) gracz nie zabija obrońcy. Czy to błąd gry (B5 albo reguła po ciosie działająca na jednostki gracza), czy artefakt, zależy od: (a) potwierdzenia hipotezy _isUnitDoctrineAuto na ziarnie 2 i jednostce bez grupy, (b) kontroli AUTO i izolacji B5. Obecnie: BŁĄD GRY NIE ROZSTRZYGNIĘTY, hipoteza kandydat-błąd-gry z mechanizmem w battleScene.ts:18932/9508.

BLOKADY:
- Kontrola AUTO, izolacja B5, drugi skład, poziom maksymalny (indeks 9 + AI ×1,05), ziarno 2 śladu, potwierdzenie hipotezy — NIE WYKONANO w r3.
- Pomiary wymagają przebiegów Chromium (MAKS. 1 naraz, ~25 min na zestaw). Nie uruchomiono ich w tej rundzie.

RUNDY: 3/5 (Operator HAIKU). FC r2: FAIL.
NASTĘPNY KROK: runda 4 z tym samym ID: (a) test hipotezy _isUnitDoctrineAuto (jednostka gracza, bez grupy, rozkaz move, licznik ruchów po ciosie, ziarna 1–2); (b) kontrola AUTO na obu wersjach; (c) baza + tylko B5 (ebfb05805 vs ce03de1b3); (d) poziom maksymalny (suwak prędkości 9, trudność AI maksymalna) z opisem w K1; (e) drugi skład piechota+łucznicy, 6 ziaren.
DEPLOY/PUSH: NIE WYKONANO

UWAGI-DLA-ORKIESTRATORA:
- Hipoteza z battleScene.ts:18932 dotyczy kodu wspólnego dla bazy i kandydata. Jeśli się potwierdzi, to błąd gry istniejący przed B5 (osobny temat R-WEB-*), a nie tylko skutek B5. Decyzja o temacie należy do orkiestratora.
- Pamięć dysku: root 11 GB wolnego przy 74% zajęcia (df -h /). Kopie vb-manr2-* nie są już potrzebne do odtworzenia danych r2 (JSON w repo).
