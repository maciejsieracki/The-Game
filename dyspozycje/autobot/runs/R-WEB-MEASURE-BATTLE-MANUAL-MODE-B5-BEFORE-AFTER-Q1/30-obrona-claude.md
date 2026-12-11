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
